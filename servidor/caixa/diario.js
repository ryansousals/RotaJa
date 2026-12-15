import {
  acumularMovimentos,
  disponibilidade,
  exigirDiaAberto,
  somarPedidos,
} from './movimentos.js';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { banco, transacao } from '../base/banco.js';
import { calcularCaixa, Falha, operador } from '../base/regras.js';
import { conferirCaixa } from './conferencia.js';
import { lancarDiferenca, listarVales, somarVales } from './vales.js';
const moeda = z.string().regex(/^\d{1,9}(\.\d{1,2})?$/);
const valores = z
  .object({
    dinheiro: moeda,
    cartao: moeda,
    vale: moeda,
  })
  .strict();
const ator = (resposta) => resposta.locals.ator;
export async function acessoCaixa(tx, a, id_ent) {
  const e = await tx.ent_entregadores.findUniqueOrThrow({
    where: {
      id_ent,
    },
  });
  if (!operador(a.tp_usr) && (a.tp_usr !== 'ENTREGADOR' || e.id_usr !== a.id_usr))
    throw new Falha(403, 'Caixa não permitido');
  return e;
}
export async function previaCaixa(tx, id_ab, a, fim) {
  const ab = await tx.ab_aberturas_caixa.findUniqueOrThrow({
    where: {
      id_ab,
    },
    include: {
      entregador: {
        include: {
          usuario: {
            select: {
              nom_usr: true,
            },
          },
        },
      },
    },
  });
  await acessoCaixa(tx, a, ab.id_ent);
  if (ab.id_cx) throw new Falha(409, 'Abertura já fechada');
  if (fim <= ab.dt_ab || fim > new Date()) throw new Falha(422, 'Período de fechamento inválido');
  const pedidos = await tx.ped_pedidos.findMany({
    where: {
      id_ent: ab.id_ent,
      st_ped: 'CONCLUIDO',
      dt_conc: {
        gte: ab.dt_ab,
        lt: fim,
      },
    },
  });
  if (pedidos.some((p) => p.id_cx))
    throw new Falha(409, 'Existem entregas já fechadas neste período');
  const sistema = somarPedidos(pedidos);
  const movimentos = await tx.mov_movimentos_caixa.findMany({
    where: {
      id_ab,
      dt_mov: {
        lt: fim,
      },
    },
    orderBy: {
      dt_mov: 'asc',
    },
  });
  const mov = acumularMovimentos(movimentos),
    resumo = calcularCaixa(pedidos),
    vales = await listarVales(tx, id_ab),
    totalVales = somarVales(vales);
  // Entrega no dia = dinheiro recebido + troco − parciais − vales. O ganho é pago no repasse.
  resumo.vlr_saldo_rep_adm = resumo.vlr_tot_rec_din
    .plus(ab.vlr_ab)
    .plus(mov.troco)
    .minus(mov.parcial.dinheiro)
    .minus(totalVales);
  return {
    ab,
    pedidos,
    sistema,
    resumo,
    dt_fim: fim.toISOString(),
    movimentos,
    vales,
    total_vales: totalVales.toFixed(2),
    ...mov,
  };
}
export function registrarCaixaDiario(aplicacao) {
  aplicacao.get('/caixa-diario', async (requisicao, resposta) => {
    const a = ator(resposta);
    if (!operador(a.tp_usr) && a.tp_usr !== 'ENTREGADOR') throw new Falha(403, 'Acesso restrito');
    const f = z
      .object({
        inicio: z.iso.datetime({
          offset: true,
        }),
        fim: z.iso.datetime({
          offset: true,
        }),
      })
      .parse(requisicao.query);
    const inicio = new Date(f.inicio),
      fim = new Date(f.fim);
    if (inicio >= fim || +fim - +inicio > 366 * 86400000) throw new Falha(422, 'Período inválido');
    const scope = operador(a.tp_usr)
      ? {}
      : {
          entregador: {
            id_usr: a.id_usr,
          },
        };
    const [aberturas, caixas] = await banco.$transaction([
      banco.ab_aberturas_caixa.findMany({
        where: {
          ...scope,
          id_cx: null,
        },
        include: {
          entregador: {
            include: {
              usuario: {
                select: {
                  nom_usr: true,
                },
              },
            },
          },
        },
        orderBy: {
          dt_ab: 'desc',
        },
      }),
      banco.cx_caixa_entregador.findMany({
        where: {
          ...scope,
          dt_ini: {
            lt: fim,
          },
          dt_fim: {
            gte: inicio,
          },
        },
        include: {
          entregador: {
            include: {
              usuario: {
                select: {
                  nom_usr: true,
                },
              },
            },
          },
        },
        orderBy: {
          dt_fim: 'desc',
        },
        take: 501,
      }),
    ]);
    if (caixas.length > 500) throw new Falha(422, 'Reduza o período: mais de 500 fechamentos');
    resposta.json({
      aberturas,
      caixas,
    });
  });
  aplicacao.post('/caixa-diario/abrir', async (requisicao, resposta) => {
    const a = ator(resposta);
    const f = z
      .object({
        id_ent: z.string().uuid(),
        dt_ab: z.iso.datetime({
          offset: true,
        }),
        vlr_ab: moeda,
        obs_ab: z.string().max(2000).default(''),
        num_bag: z.string().trim().max(20).default(''),
        num_maq: z.string().trim().max(20).default(''),
      })
      .strict()
      .parse(requisicao.body);
    if (new Date(f.dt_ab) > new Date()) throw new Falha(422, 'Abertura não pode estar no futuro');
    resposta.status(201).json(
      await transacao(async (tx) => {
        await exigirDiaAberto(tx, new Date(f.dt_ab));
        const ent = await acessoCaixa(tx, a, f.id_ent);
        if (!ent.st_atv) throw new Falha(422, 'Entregador inativo');
        if (
          await tx.ab_aberturas_caixa.findFirst({
            where: {
              id_ent: f.id_ent,
              id_cx: null,
            },
          })
        )
          throw new Falha(409, 'Entregador já tem caixa aberto');
        if (
          await tx.cx_caixa_entregador.findFirst({
            where: {
              id_ent: f.id_ent,
              dt_fim: {
                gt: new Date(f.dt_ab),
              },
            },
          })
        )
          throw new Falha(409, 'Abertura deve ser posterior ao último fechamento');
        return tx.ab_aberturas_caixa.create({
          data: {
            ...f,
            id_usr: a.id_usr,
          },
        });
      }),
    );
  });
  aplicacao.get('/caixa-diario/:id/previa', async (requisicao, resposta) => {
    const d = await banco.$transaction(
      (tx) =>
        previaCaixa(tx, z.string().uuid().parse(requisicao.params.id), ator(resposta), new Date()),
      {
        isolationLevel: 'RepeatableRead',
      },
    );
    resposta.json({
      ab: d.ab,
      sistema: d.sistema,
      resumo: d.resumo,
      dt_fim: d.dt_fim,
      troco: d.troco,
      parcial: d.parcial,
      total_parcial: d.total_parcial,
      movimentos: d.movimentos,
      vales: d.vales,
      total_vales: d.total_vales,
    });
  });
  aplicacao.post('/caixa-diario/:id/fechar', async (requisicao, resposta) => {
    const a = ator(resposta);
    const id_ab = z.string().uuid().parse(requisicao.params.id);
    const f = z
      .object({
        dt_fim: z.iso.datetime({
          offset: true,
        }),
        informado: valores,
        parcial: moeda,
        observacoes: z.string().max(4000),
      })
      .strict()
      .parse(requisicao.body);
    resposta.json(
      await transacao(async (tx) => {
        const ab = await tx.ab_aberturas_caixa.findUniqueOrThrow({
          where: {
            id_ab,
          },
        });
        await acessoCaixa(tx, a, ab.id_ent);
        if (ab.id_cx)
          return tx.cx_caixa_entregador.findUniqueOrThrow({
            where: {
              id_cx: ab.id_cx,
            },
          });
        if (!(await disponibilidade(tx, ab.id_ent)).disponivel)
          throw new Falha(409, 'Entregador indisponível para fechamento');
        await exigirDiaAberto(tx, new Date(Date.parse(f.dt_fim) - 1));
        if (
          await tx.mov_movimentos_caixa.findFirst({
            where: {
              id_ab,
              dt_mov: {
                gte: new Date(f.dt_fim),
              },
            },
          })
        )
          throw new Falha(409, 'Novos lançamentos: atualize a conferência');
        const d = await previaCaixa(tx, id_ab, a, new Date(f.dt_fim));
        if (!new Prisma.Decimal(f.parcial).equals(d.total_parcial))
          throw new Falha(409, 'Parciais alterados: atualize a conferência');
        if (!new Prisma.Decimal(f.informado.vale).equals(d.total_vales))
          throw new Falha(
            409,
            'Os vales deste caixa não conferem. Atualize a página (F5) e abra o fechamento de novo',
          );
        const aberturaEfetiva = d.ab.vlr_ab.plus(d.troco).toFixed(2);
        const totais = conferirCaixa(d.sistema, f.informado, aberturaEfetiva, f.parcial);
        if (!new Prisma.Decimal(totais.diferenca).isZero() && !f.observacoes.trim())
          throw new Falha(422, 'Informe observações para a diferença de caixa');
        const cx = await tx.cx_caixa_entregador.create({
          data: {
            id_ent: d.ab.id_ent,
            dt_ref: d.ab.dt_ab,
            dt_ini: d.ab.dt_ab,
            dt_fim: new Date(f.dt_fim),
            ...d.resumo,
            vlr_fundo_cx: d.ab.vlr_ab,
            vlr_troco_cx: d.troco,
            vlr_parcial_din: d.parcial.dinheiro,
            vlr_vales: d.total_vales,
            st_cx: 'AGUARDANDO_VALIDACAO',
            conferencia: {
              ...f,
              sistema: d.sistema,
              abertura: aberturaEfetiva,
              fundo_inicial: d.ab.vlr_ab.toFixed(2),
              troco: d.troco,
              parciais: d.parcial,
              vales: d.vales.map(({ id_val, vlr_val, obs_val, dt_val }) => ({
                id_val,
                vlr_val: vlr_val.toFixed(2),
                obs_val,
                dt_val: dt_val.toISOString(),
              })),
              ...totais,
              id_usr: a.id_usr,
              dt_reg: new Date().toISOString(),
            },
          },
        });
        await tx.ped_pedidos.updateMany({
          where: {
            id_ped: {
              in: d.pedidos.map((p) => p.id_ped),
            },
            id_cx: null,
          },
          data: {
            id_cx: cx.id_cx,
          },
        });
        await tx.ab_aberturas_caixa.update({
          where: {
            id_ab,
          },
          data: {
            id_cx: cx.id_cx,
          },
        });
        await lancarDiferenca(tx, { id_ent: ab.id_ent, id_ab, id_usr: a.id_usr }, totais.diferenca);
        return cx;
      }),
    );
  });
}
