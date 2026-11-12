import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { Falha } from '../dominio/regras.js';
import { banco, transacao } from '../servicos.js';
import { ator, exigirOperador } from '../seguranca/permissoes.js';
export function registrarRepasses(aplicacao) {
  aplicacao.post('/repasses', async (requisicao, resposta) => {
    exigirOperador(ator(resposta));
    const d = z
      .object({
        id_emp: z.string().uuid(),
        dt_ini: z.string().datetime({
          offset: true,
        }),
        dt_fim: z.string().datetime({
          offset: true,
        }),
      })
      .parse(requisicao.body);
    const inicio = new Date(d.dt_ini),
      fim = new Date(d.dt_fim);
    if (inicio >= fim || fim > new Date()) throw new Falha(422, 'Período inválido');
    resposta.status(201).json(
      await transacao(async (tx) => {
        const existente = await tx.rep_repasses_lojas.findUnique({
          where: {
            id_emp_dt_ini_dt_fim: {
              id_emp: d.id_emp,
              dt_ini: inicio,
              dt_fim: fim,
            },
          },
        });
        if (existente) return existente;
        const pedidos = await tx.ped_pedidos.findMany({
          where: {
            id_emp: d.id_emp,
            st_ped: 'CONCLUIDO',
            dt_conc: {
              gte: inicio,
              lt: fim,
            },
          },
        });
        if (pedidos.some((p) => p.id_rep))
          throw new Falha(409, 'Período sobrepõe repasse já gerado');
        // Convenção: o ADM retém o frete. PIX/CARTAO pagos direto à loja já estão liquidados.
        const valor = pedidos.reduce(
          (s, p) => s.plus(p.vlr_rec_din).minus(p.vlr_tx),
          new Prisma.Decimal(0),
        );
        const repasse = await tx.rep_repasses_lojas.create({
          data: {
            id_emp: d.id_emp,
            dt_ini: inicio,
            dt_fim: fim,
            vlr_rep: valor,
          },
        });
        await tx.ped_pedidos.updateMany({
          where: {
            id_ped: {
              in: pedidos.map((p) => p.id_ped),
            },
          },
          data: {
            id_rep: repasse.id_rep,
          },
        });
        return repasse;
      }),
    );
  });
  aplicacao.post('/repasses/:id/quitar', async (requisicao, resposta) => {
    exigirOperador(ator(resposta));
    const d = z
      .object({
        ref_comprovante: z.string().min(5).max(200),
      })
      .parse(requisicao.body);
    const r = await banco.rep_repasses_lojas.updateMany({
      where: {
        id_rep: z.string().uuid().parse(requisicao.params.id),
        st_rep: 'PENDENTE',
      },
      data: {
        ...d,
        st_rep: 'QUITADO',
        dt_pag: new Date(),
      },
    });
    if (!r.count) throw new Falha(409, 'Repasse já quitado ou ausente');
    resposta.sendStatus(204);
  });
}
