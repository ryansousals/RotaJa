import { st_pedido } from '@prisma/client';
import { z } from 'zod';
import { comissao, Falha, operador, proximos } from '../base/regras.js';
import { transacao } from '../base/banco.js';
export async function mudarStatus(ator, entrada) {
  const d = z
    .object({
      id_ped: z.string().uuid(),
      versao: z.number().int().nonnegative(),
      st_ped: z.nativeEnum(st_pedido),
      tp_rec: z.enum(['DINHEIRO', 'CARTAO_LOJA']).optional(),
    })
    .parse(entrada);
  return transacao(async (tx) => {
    const p = await tx.ped_pedidos.findUniqueOrThrow({
      where: {
        id_ped: d.id_ped,
      },
      include: {
        entregador: true,
        empresa: true,
      },
    });
    if (
      !operador(ator.tp_usr) &&
      (ator.tp_usr !== 'ENTREGADOR' || p.entregador?.id_usr !== ator.id_usr)
    )
      throw new Falha(403, 'Pedido não atribuído ao usuário');
    if (!proximos[p.st_ped].includes(d.st_ped))
      throw new Falha(409, 'Transição de status inválida');
    if (d.st_ped === 'ATRIBUIDO') throw new Falha(422, 'Use o despacho para atribuir entregador');
    if (!p.st_ret && d.st_ped === 'EM_RETORNO') throw new Falha(422, 'Pedido sem retorno');
    const concluido = d.st_ped === 'CONCLUIDO';
    // Sem forma informada, vale a escolhida na criação do pedido.
    d.tp_rec ??= p.st_pag === 'A_RECEBER' ? (p.tp_pag_prev ?? undefined) : undefined;
    if (concluido && p.st_pag === 'A_RECEBER' && !d.tp_rec)
      throw new Falha(422, 'Informe a forma de recebimento');
    const dinheiro = d.tp_rec === 'DINHEIRO' && p.st_pag === 'A_RECEBER' ? p.vlr_cobrar : 0;
    const alterado = await tx.ped_pedidos.updateMany({
      where: {
        id_ped: p.id_ped,
        versao: d.versao,
      },
      data: {
        st_ped: d.st_ped,
        versao: {
          increment: 1,
        },
        ...(concluido
          ? {
              dt_conc: new Date(),
              tp_rec: d.tp_rec,
              vlr_rec_din: dinheiro,
              vlr_com_emp: comissao(dinheiro, p.empresa?.pct_com ?? 0),
              vlr_rec_loja:
                d.tp_rec && d.tp_rec !== 'DINHEIRO' && p.st_pag === 'A_RECEBER' ? p.vlr_cobrar : 0,
            }
          : {}),
      },
    });
    if (!alterado.count) throw new Falha(409, 'Versão desatualizada');
    await tx.log_historico_pedidos.create({
      data: {
        id_ped: p.id_ped,
        id_usr: ator.id_usr,
        acao: 'STATUS',
        dados_ant: {
          st_ped: p.st_ped,
        },
        dados_nov: {
          st_ped: d.st_ped,
          tp_rec: d.tp_rec ?? null,
        },
      },
    });
    return tx.ped_pedidos.findUniqueOrThrow({
      where: {
        id_ped: p.id_ped,
      },
    });
  });
}
