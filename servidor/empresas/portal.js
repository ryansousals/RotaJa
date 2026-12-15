import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { banco } from '../base/banco.js';
import { Falha } from '../base/regras.js';
export function registrarPortal(aplicacao) {
  aplicacao.get('/portal/resumo', async (requisicao, respostaHttp) => {
    const ator = respostaHttp.locals.ator;
    if (ator.tp_usr !== 'REMETENTE') throw new Falha(403, 'Área exclusiva da empresa');
    const d = z
      .object({
        inicio: z.string().datetime({
          offset: true,
        }),
        fim: z.string().datetime({
          offset: true,
        }),
      })
      .strict()
      .parse(requisicao.query);
    const inicio = new Date(d.inicio),
      fim = new Date(d.fim);
    if (inicio >= fim || fim.getTime() - inicio.getTime() > 366 * 86400000)
      throw new Falha(422, 'Selecione um período de até 366 dias');
    const resposta = await banco.$transaction(
      async (tx) => {
        const empresa = await tx.emp_empresas.findUnique({
          where: {
            id_usr: ator.id_usr,
          },
        });
        if (!empresa?.st_atv) throw new Falha(403, 'Empresa não cadastrada ou inativa');
        const escopo = {
          id_emp: empresa.id_emp,
        };
        const periodo = {
          gte: inicio,
          lt: fim,
        };
        const grupos = await tx.ped_pedidos.groupBy({
          by: ['st_ped'],
          where: {
            ...escopo,
            dt_cad: periodo,
          },
          _count: true,
        });
        const concluidos = await tx.ped_pedidos.aggregate({
          where: {
            ...escopo,
            st_ped: 'CONCLUIDO',
            dt_conc: periodo,
          },
          _count: true,
          _sum: {
            vlr_tx: true,
            vlr_rec_din: true,
            vlr_rec_loja: true,
            vlr_com_emp: true,
          },
        });
        const semFechamento = await tx.ped_pedidos.aggregate({
          where: {
            ...escopo,
            st_ped: 'CONCLUIDO',
            id_rep: null,
          },
          _sum: {
            vlr_rec_din: true,
            vlr_tx: true,
            vlr_com_emp: true,
          },
        });
        const pendentes = await tx.rep_repasses_lojas.aggregate({
          where: {
            ...escopo,
            st_rep: 'PENDENTE',
          },
          _sum: {
            vlr_rep: true,
          },
        });
        const recebidos = await tx.rep_repasses_lojas.aggregate({
          where: {
            ...escopo,
            st_rep: 'QUITADO',
            dt_pag: periodo,
            vlr_rep: {
              gt: 0,
            },
          },
          _sum: {
            vlr_rep: true,
          },
        });
        const total = await tx.ped_pedidos.count({
          where: escopo,
        });
        const ativas = await tx.ped_pedidos.count({
          where: {
            ...escopo,
            st_ped: {
              notIn: ['CONCLUIDO', 'CANCELADO'],
            },
          },
        });
        const recentes = await tx.ped_pedidos.findMany({
          where: {
            ...escopo,
            dt_cad: periodo,
          },
          orderBy: {
            dt_cad: 'desc',
          },
          take: 8,
          select: {
            id_ped: true,
            num_ped: true,
            nom_dest: true,
            st_ped: true,
            dt_cad: true,
            vlr_tx: true,
            bairro: {
              select: {
                nom_bai: true,
              },
            },
          },
        });
        const valor = (v) => v ?? new Prisma.Decimal(0);
        const aberto = valor(semFechamento._sum.vlr_rec_din)
          .minus(valor(semFechamento._sum.vlr_tx))
          .minus(valor(semFechamento._sum.vlr_com_emp));
        const emFechamento = valor(pendentes._sum.vlr_rep);
        const saldo = aberto.plus(emFechamento);
        return {
          empresa: {
            nom_fan: empresa.nom_fan,
          },
          total_chamadas: total,
          chamadas_ativas: ativas,
          chamadas_periodo: grupos.reduce((s, g) => s + g._count, 0),
          estados: Object.fromEntries(grupos.map((g) => [g.st_ped, g._count])),
          concluidas_periodo: concluidos._count,
          taxas_periodo: valor(concluidos._sum.vlr_tx),
          comissao_periodo: valor(concluidos._sum.vlr_com_emp),
          dinheiro_periodo: valor(concluidos._sum.vlr_rec_din),
          direto_loja_periodo: valor(concluidos._sum.vlr_rec_loja),
          recebido_periodo: valor(recebidos._sum.vlr_rep),
          saldo_atual: saldo,
          a_receber: Prisma.Decimal.max(saldo, 0),
          a_pagar: Prisma.Decimal.max(saldo.negated(), 0),
          sem_fechamento: aberto,
          em_fechamento: emFechamento,
          recentes,
        };
      },
      {
        isolationLevel: 'RepeatableRead',
      },
    );
    respostaHttp.json(resposta);
  });
}
