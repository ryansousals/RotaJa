import { Prisma, st_pedido } from '@prisma/client';
import { z } from 'zod';
import { banco } from '../base/banco.js';
import { Falha, operador } from '../base/regras.js';
const D = (v = 0) => new Prisma.Decimal(v);
const soma = (itens, fn) => itens.reduce((a, p) => a.plus(fn(p)), D());
export function registrarRelatorios(aplicacao) {
  aplicacao.get('/relatorios', async (requisicao, resposta) => {
    const a = resposta.locals.ator;
    const f = z
      .object({
        tipo: z.enum(['chamadas', 'entregadores', 'empresas']),
        inicio: z.iso.datetime({
          offset: true,
        }),
        fim: z.iso.datetime({
          offset: true,
        }),
        id_emp: z.string().uuid().optional(),
        id_ent: z.string().uuid().optional(),
        status: z.nativeEnum(st_pedido).optional(),
        repasse: z.enum(['TODOS', 'FAZER', 'NAO_FAZER']).default('TODOS'),
        busca: z.string().max(150).default(''),
      })
      .parse(requisicao.query);
    const inicio = new Date(f.inicio),
      fim = new Date(f.fim);
    if (inicio >= fim || +fim - +inicio > 366 * 86400000)
      throw new Falha(422, 'Selecione um intervalo de até 366 dias');
    if (
      (a.tp_usr === 'REMETENTE' && f.tipo === 'entregadores') ||
      (a.tp_usr === 'ENTREGADOR' && f.tipo === 'empresas')
    )
      throw new Falha(403, 'Relatório não permitido');
    const escopo =
      a.tp_usr === 'REMETENTE'
        ? {
            id_usr: a.id_usr,
          }
        : a.tp_usr === 'ENTREGADOR'
          ? {
              entregador: {
                id_usr: a.id_usr,
              },
            }
          : operador(a.tp_usr)
            ? {}
            : {
                id_usr: a.id_usr,
              };
    const where = {
      AND: [
        escopo,
        {
          id_emp: f.id_emp,
          id_ent: f.id_ent,
          st_ped: f.tipo === 'chamadas' ? f.status : 'CONCLUIDO',
          ...(f.tipo === 'chamadas'
            ? {
                dt_cad: {
                  gte: inicio,
                  lt: fim,
                },
              }
            : {
                dt_conc: {
                  gte: inicio,
                  lt: fim,
                },
              }),
          ...(f.busca
            ? {
                entregador: {
                  usuario: {
                    nom_usr: {
                      contains: f.busca,
                      mode: 'insensitive',
                    },
                  },
                },
              }
            : {}),
          ...(f.repasse === 'TODOS'
            ? {}
            : f.tipo === 'empresas'
              ? {
                  OR:
                    f.repasse === 'FAZER'
                      ? [
                          {
                            id_rep: null,
                          },
                          {
                            repasse: {
                              st_rep: 'PENDENTE',
                            },
                          },
                        ]
                      : [
                          {
                            repasse: {
                              st_rep: 'QUITADO',
                            },
                          },
                        ],
                }
              : {
                  OR:
                    f.repasse === 'FAZER'
                      ? [
                          {
                            id_cx: null,
                          },
                          {
                            caixa: {
                              st_cx: {
                                not: 'QUITADO',
                              },
                            },
                          },
                        ]
                      : [
                          {
                            caixa: {
                              st_cx: 'QUITADO',
                            },
                          },
                        ],
                }),
        },
      ],
    };
    const ps = await banco.ped_pedidos.findMany({
      where,
      include: {
        empresa: {
          select: {
            nom_fan: true,
          },
        },
        entregador: {
          select: {
            pct_com: true,
            usuario: {
              select: {
                nom_usr: true,
              },
            },
          },
        },
      },
      orderBy: {
        dt_cad: 'asc',
      },
      take: 10001,
    });
    if (ps.length > 10000)
      throw new Falha(
        422,
        'Mais de 10.000 chamadas: reduza o período para exportar o relatório completo',
      );
    const concluidas = ps.filter((p) => p.st_ped === 'CONCLUIDO');
    const taxa = soma(concluidas, (p) => p.vlr_tx),
      ganho = soma(concluidas, (p) => p.vlr_ganho_ent),
      dinheiro = soma(concluidas, (p) => p.vlr_rec_din),
      comissaoEmpresas = soma(concluidas, (p) => p.vlr_com_emp);
    let colunas = [];
    let linhas = [];
    if (f.tipo === 'chamadas') {
      colunas = [
        ['data', 'Data e hora', 'data'],
        ['num_ped', 'Nº Pedido'],
        ['num_chamada', 'Nº Chamada'],
        ['status', 'Status'],
        ['empresa', 'Empresa'],
        ['cliente', 'Cliente'],
        ['entregador', 'Entregador'],
        ['modal', 'Tipo de entrega'],
        ['pagamento', 'Forma de pagamento'],
        ['recebido', 'Valor recebido', 'moeda'],
        ['comissao', 'Comissão da empresa', 'moeda'],
        ['servico', 'Taxa de serviço', 'moeda'],
        ['taxa', 'Taxa de entrega', 'moeda'],
        ['saldo', 'Saldo da loja', 'moeda'],
      ].map(([chave, titulo, tipo]) => ({
        chave,
        titulo,
        tipo,
      }));
      linhas = ps.map((p) => ({
        data: p.dt_cad,
        num_ped: p.num_ped,
        num_chamada: p.num_ped,
        status: p.st_ped,
        empresa: p.empresa?.nom_fan ?? 'Cliente',
        cliente: p.nom_dest,
        entregador: p.entregador?.usuario.nom_usr ?? 'Não atribuído',
        modal: 'Moto',
        pagamento: p.st_pag === 'PAGO' ? 'Pago na loja' : (p.tp_rec ?? p.tp_pag_prev),
        recebido: p.vlr_rec_din.plus(p.vlr_rec_loja),
        comissao: p.vlr_com_emp,
        servico: '0.00',
        taxa: p.vlr_tx,
        saldo: p.st_ped === 'CONCLUIDO' ? p.vlr_rec_din.minus(p.vlr_tx).minus(p.vlr_com_emp) : null,
      }));
    } else {
      const grupos = new Map();
      for (const p of ps) {
        const k = f.tipo === 'empresas' ? p.id_emp : p.id_ent;
        if (k) grupos.set(k, [...(grupos.get(k) ?? []), p]);
      }
      if (f.tipo === 'empresas') {
        colunas = [
          ['nome', 'Empresa'],
          ['chamadas', 'Nº Chamadas'],
          ['recebido', 'Dinheiro em custódia', 'moeda'],
          ['direto', 'Recebido direto na loja', 'moeda'],
          ['taxa', 'Taxas de entrega', 'moeda'],
          ['comissao', 'Comissão', 'moeda'],
          ['repasse', 'Saldo do repasse', 'moeda'],
        ].map(([chave, titulo, tipo]) => ({
          chave,
          titulo,
          tipo,
        }));
        linhas = [...grupos].map(([id, g]) => ({
          id,
          nome: g[0].empresa?.nom_fan,
          chamadas: g.length,
          recebido: soma(g, (p) => p.vlr_rec_din),
          direto: soma(g, (p) => p.vlr_rec_loja),
          taxa: soma(g, (p) => p.vlr_tx),
          comissao: soma(g, (p) => p.vlr_com_emp),
          repasse: soma(g, (p) => p.vlr_rec_din.minus(p.vlr_tx).minus(p.vlr_com_emp)),
        }));
      } else {
        colunas = [
          ['nome', 'Entregador'],
          ['chamadas', 'Nº Chamadas'],
          ['dev_ch', 'Chamadas devolvidas'],
          ['taxa', 'Taxa entrega chamadas', 'moeda'],
          ['comissao', 'Comissão chamadas', 'moeda'],
          ['ganho', 'Repasse chamadas', 'moeda'],
          ['vales', 'Vales', 'moeda'],
          ['repasse', 'Repasse total', 'moeda'],
          ['percentual', 'Comissão entrega (%)', 'porcentagem'],
        ].map(([chave, titulo, tipo]) => ({
          chave,
          titulo,
          tipo,
        }));
        // Vales são do turno, não de uma empresa: com filtro de empresa ficam indisponíveis.
        const vales = f.id_emp
          ? null
          : new Map(
              (
                await banco.vales.groupBy({
                  by: ['id_ent'],
                  where: {
                    id_ent: { in: [...grupos.keys()] },
                    dt_val: { gte: inicio, lt: fim },
                    ...(f.repasse === 'NAO_FAZER'
                      ? { abertura: { caixa: { st_cx: 'QUITADO' } } }
                      : f.repasse === 'FAZER'
                        ? {
                            abertura: {
                              OR: [{ id_cx: null }, { caixa: { st_cx: { not: 'QUITADO' } } }],
                            },
                          }
                        : {}),
                  },
                  _sum: { vlr_val: true },
                })
              ).map((v) => [v.id_ent, v._sum.vlr_val]),
            );
        linhas = [...grupos].map(([id, g]) => {
          const t = soma(g, (p) => p.vlr_tx),
            v = soma(g, (p) => p.vlr_ganho_ent),
            pct = g[0].entregador?.pct_com;
          return {
            id,
            nome: g[0].entregador?.usuario.nom_usr,
            chamadas: g.length,
            dev_ch: null,
            taxa: t,
            comissao: t.minus(v),
            ganho: v,
            vales: vales && (vales.get(id) ?? D()),
            repasse: v,
            // Porcentagem do cadastro; sem ela, a proporção entre comissão e taxas do período.
            percentual: pct ?? (t.isZero() ? null : t.minus(v).div(t).mul(100).toFixed(2)),
          };
        });
      }
    }
    resposta.json({
      tipo: f.tipo,
      inicio,
      fim,
      empresa:
        a.tp_usr === 'REMETENTE'
          ? (
              await banco.emp_empresas.findUnique({
                where: {
                  id_usr: a.id_usr,
                },
              })
            )?.nom_fan
          : f.id_emp
            ? (
                await banco.emp_empresas.findUnique({
                  where: {
                    id_emp: f.id_emp,
                  },
                })
              )?.nom_fan
            : 'Todas as empresas',
      colunas,
      linhas,
      resumo: {
        chamadas: concluidas.length,
        taxa,
        ganho,
        comissao: taxa.minus(ganho),
        repasse_empresa: dinheiro.minus(taxa).minus(comissaoEmpresas),
      },
      nota: 'Chamadas usam o número único do pedido. Vales são abatidos no fechamento de caixa e aparecem aqui para consulta. — significa não disponível. Repasse do entregador = taxas de entrega − comissão. Repasse da empresa = dinheiro recebido − taxas de entrega − comissão. Taxa de serviço não é cobrada. PIX, cartão e online são recebidos diretamente pela loja; somente dinheiro entra na custódia da central. Fazer Repasse = não quitado; Não Fazer Repasse = já quitado. Chamadas filtram criação; repasses filtram conclusão.',
    });
  });
}
