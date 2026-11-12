import { z } from 'zod';
import { Falha, operador } from '../dominio/regras.js';
import { transacao } from '../banco/transacao.js';
export async function despachar(ator, entrada) {
  if (!operador(ator.tp_usr)) throw new Falha(403, 'Acesso restrito à operação');
  const d = z
    .object({
      id_ped: z.string().uuid(),
      id_ent: z.string().uuid(),
      versao: z.number().int().nonnegative(),
    })
    .parse(entrada);
  return transacao(async (tx) => {
    const p = await tx.ped_pedidos.findUniqueOrThrow({
      where: {
        id_ped: d.id_ped,
      },
    });
    const ent = await tx.ent_entregadores.findUnique({
      where: {
        id_ent: d.id_ent,
      },
      include: {
        usuario: true,
      },
    });
    if (!ent?.st_atv || ent.dt_exc || !ent.usuario.st_atv)
      throw new Falha(422, 'Entregador inativo');
    if (
      !(await tx.ab_aberturas_caixa.findFirst({
        where: {
          id_ent: d.id_ent,
          id_cx: null,
          dt_ab: {
            lte: new Date(),
          },
        },
      }))
    )
      throw new Falha(409, 'Abra o caixa do entregador antes de atribuir entregas');
    if (!['PRONTO', 'ATRIBUIDO'].includes(p.st_ped))
      throw new Falha(409, 'Pedido já aceito ou encerrado');
    const alterado = await tx.ped_pedidos.updateMany({
      where: {
        id_ped: d.id_ped,
        versao: d.versao,
      },
      data: {
        id_ent: d.id_ent,
        st_ped: 'ATRIBUIDO',
        versao: {
          increment: 1,
        },
      },
    });
    if (!alterado.count)
      throw new Falha(409, 'Pedido alterado por outro operador; atualize a tela');
    await tx.log_historico_pedidos.create({
      data: {
        id_ped: p.id_ped,
        id_usr: ator.id_usr,
        acao: 'DESPACHO',
        dados_ant: {
          id_ent: p.id_ent,
        },
        dados_nov: {
          id_ent: d.id_ent,
        },
      },
    });
    return {
      pedido: await tx.ped_pedidos.findUniqueOrThrow({
        where: {
          id_ped: p.id_ped,
        },
      }),
      id_usr_ent: ent.id_usr,
      id_ent_ant: p.id_ent,
    };
  });
}
