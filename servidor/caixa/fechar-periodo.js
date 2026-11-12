import { exigirDiaAberto } from './movimentos.js';
import { z } from 'zod';
import { calcularCaixa, Falha, operador } from '../dominio/regras.js';
import { transacao } from '../banco/transacao.js';
export async function fecharCaixa(ator, entrada) {
  const d = z
    .object({
      id_ent: z.string().uuid(),
      dt_ini: z.string().datetime({
        offset: true,
      }),
      dt_fim: z.string().datetime({
        offset: true,
      }),
    })
    .parse(entrada);
  const inicio = new Date(d.dt_ini),
    fim = new Date(d.dt_fim);
  if (inicio >= fim || fim > new Date())
    throw new Falha(422, 'Período inválido ou ainda em andamento');
  return transacao(async (tx) => {
    const ent = await tx.ent_entregadores.findUniqueOrThrow({
      where: {
        id_ent: d.id_ent,
      },
    });
    if (!operador(ator.tp_usr) && ent.id_usr !== ator.id_usr)
      throw new Falha(403, 'Caixa de outro entregador');
    if (
      await tx.ab_aberturas_caixa.findFirst({
        where: {
          id_ent: d.id_ent,
          id_cx: null,
          dt_ab: {
            lt: fim,
          },
        },
      })
    )
      throw new Falha(409, 'Use Caixa diário para fechar a abertura em andamento');
    const existente = await tx.cx_caixa_entregador.findUnique({
      where: {
        id_ent_dt_ini_dt_fim: {
          id_ent: d.id_ent,
          dt_ini: inicio,
          dt_fim: fim,
        },
      },
    });
    if (existente) return existente;
    await exigirDiaAberto(tx, new Date(+fim - 1));
    const pedidos = await tx.ped_pedidos.findMany({
      where: {
        id_ent: d.id_ent,
        st_ped: 'CONCLUIDO',
        dt_conc: {
          gte: inicio,
          lt: fim,
        },
      },
    });
    if (pedidos.some((p) => p.id_cx)) throw new Falha(409, 'Período sobrepõe caixa existente');
    const caixa = await tx.cx_caixa_entregador.create({
      data: {
        id_ent: d.id_ent,
        dt_ini: inicio,
        dt_fim: fim,
        dt_ref: inicio,
        ...calcularCaixa(pedidos),
        st_cx: 'AGUARDANDO_VALIDACAO',
      },
    });
    await tx.ped_pedidos.updateMany({
      where: {
        id_ped: {
          in: pedidos.map((p) => p.id_ped),
        },
        id_cx: null,
      },
      data: {
        id_cx: caixa.id_cx,
      },
    });
    return caixa;
  });
}
