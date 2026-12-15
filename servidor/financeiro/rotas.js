import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { banco, transacao } from '../base/banco.js';
import { calcularCaixa, Falha } from '../base/regras.js';
import { ator, exigirOperador } from '../base/permissoes.js';
import { fecharCaixa } from './fechamento.js';

export function registrarFinanceiro(aplicacao) {
  aplicacao.get('/financeiro', async (requisicao, resposta) => {
    const a = ator(resposta);
    const ent =
      a.tp_usr === 'ENTREGADOR'
        ? await banco.ent_entregadores.findUnique({
            where: {
              id_usr: a.id_usr,
            },
          })
        : null;
    const emp =
      a.tp_usr === 'REMETENTE'
        ? await banco.emp_empresas.findUnique({
            where: {
              id_usr: a.id_usr,
            },
          })
        : null;
    if ((a.tp_usr === 'ENTREGADOR' && !ent) || (a.tp_usr === 'REMETENTE' && !emp))
      throw new Falha(403, 'Perfil não cadastrado');
    const d = z
      .object({
        inicio: z.string().datetime({
          offset: true,
        }),
        fim: z.string().datetime({
          offset: true,
        }),
      })
      .parse(requisicao.query);
    const inicio = new Date(d.inicio),
      fim = new Date(d.fim);
    if (inicio >= fim || fim.getTime() - inicio.getTime() > 366 * 86400000)
      throw new Falha(422, 'Selecione um período de até 366 dias');
    const pedidos = await banco.ped_pedidos.findMany({
      where: {
        st_ped: 'CONCLUIDO',
        dt_conc: {
          gte: inicio,
          lt: fim,
        },
        ...(ent
          ? {
              id_ent: ent.id_ent,
            }
          : emp
            ? {
                id_emp: emp.id_emp,
              }
            : {}),
      },
      select: {
        vlr_ganho_ent: true,
        vlr_rec_din: true,
      },
    });
    const caixas =
      a.tp_usr === 'REMETENTE'
        ? []
        : await banco.cx_caixa_entregador.findMany({
            where: {
              ...(ent
                ? {
                    id_ent: ent.id_ent,
                  }
                : {}),
              dt_ini: {
                lt: fim,
              },
              dt_fim: {
                gt: inicio,
              },
            },
            include: {
              entregador: {
                select: {
                  usuario: {
                    select: {
                      nom_usr: true,
                    },
                  },
                },
              },
            },
            orderBy: {
              dt_ini: 'desc',
            },
            take: 100,
          });
    const repasses =
      a.tp_usr === 'ENTREGADOR'
        ? []
        : await banco.rep_repasses_lojas.findMany({
            where: {
              ...(emp
                ? {
                    id_emp: emp.id_emp,
                  }
                : {}),
              dt_ini: {
                lt: fim,
              },
              dt_fim: {
                gt: inicio,
              },
            },
            include: {
              empresa: {
                select: {
                  nom_fan: true,
                },
              },
            },
            orderBy: {
              dt_ini: 'desc',
            },
            take: 100,
          });
    resposta.json({
      resumo: calcularCaixa(pedidos),
      caixas,
      repasses,
    });
  });
  aplicacao.post('/caixas/fechar', async (requisicao, resposta) => {
    resposta.json(await fecharCaixa(ator(resposta), requisicao.body));
  });
  aplicacao.post('/caixas/:id/quitar', async (requisicao, resposta) => {
    exigirOperador(ator(resposta));
    const d = z
      .object({
        ref_comprovante: z.string().trim().max(200).optional(),
      })
      .parse(requisicao.body);
    const r = await banco.cx_caixa_entregador.updateMany({
      where: {
        id_cx: z.string().uuid().parse(requisicao.params.id),
        st_cx: 'AGUARDANDO_VALIDACAO',
      },
      data: {
        ...d,
        st_cx: 'QUITADO',
        id_usr_val: ator(resposta).id_usr,
        dt_val: new Date(),
      },
    });
    if (!r.count) throw new Falha(409, 'Caixa não está aguardando validação');
    resposta.sendStatus(204);
  });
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
        // Convenção: o ADM retém o frete e a comissão da empresa. PIX/CARTAO pagos direto à loja já estão liquidados.
        const valor = pedidos.reduce(
          (s, p) => s.plus(p.vlr_rec_din).minus(p.vlr_tx).minus(p.vlr_com_emp),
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
        ref_comprovante: z.string().trim().max(200).optional(),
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
