import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { banco, transacao } from '../base/banco.js';
import { comissao, Falha, operador } from '../base/regras.js';
import { ator, exigirOperador } from '../base/permissoes.js';
import { criarPedido } from './criar.js';
import { mudarStatus } from './status.js';

const id = z.string().uuid();

export function registrarPedidos(aplicacao, { redis, publicar }) {
  aplicacao.post('/pedidos', async (requisicao, resposta) => {
    const p = await criarPedido(ator(resposta), requisicao.body);
    publicar(p);
    resposta.status(201).json(p);
  });
  aplicacao.post('/operacao/pedidos', (_req, _res) => {
    throw new Falha(403, 'Somente lojas podem abrir chamadas');
  });
  async function escopo(a) {
    if (operador(a.tp_usr)) return {};
    if (a.tp_usr === 'REMETENTE')
      return {
        id_usr: a.id_usr,
      };
    return {
      entregador: {
        id_usr: a.id_usr,
      },
    };
  }
  aplicacao.get('/pedidos', async (requisicao, resposta) => {
    const pagina = z.coerce
      .number()
      .int()
      .min(1)
      .max(100000)
      .default(1)
      .parse(requisicao.query.pagina);
    const where = await escopo(ator(resposta));
    const filtro = z
      .object({
        busca: z.string().max(120).optional(),
        status: z
          .enum([
            'PRONTO',
            'ATRIBUIDO',
            'ACEITO',
            'EM_COLETA',
            'NO_LOCAL',
            'EM_ENTREGA',
            'EM_RETORNO',
            'CONCLUIDO',
            'CANCELADO',
            'ATIVOS',
          ])
          .optional(),
      })
      .parse(requisicao.query);
    if (filtro.status)
      where.st_ped =
        filtro.status === 'ATIVOS'
          ? {
              notIn: ['CONCLUIDO', 'CANCELADO'],
            }
          : filtro.status;
    if (filtro.busca)
      where.OR = [
        {
          nom_dest: {
            contains: filtro.busca,
            mode: 'insensitive',
          },
        },
        {
          empresa: {
            nom_fan: {
              contains: filtro.busca,
              mode: 'insensitive',
            },
          },
        },
        ...(/^\d{1,9}$/.test(filtro.busca)
          ? [
              {
                num_ped: Number(filtro.busca),
              },
            ]
          : []),
      ];
    const [total, itens] = await banco.$transaction([
      banco.ped_pedidos.count({
        where,
      }),
      banco.ped_pedidos.findMany({
        where,
        take: 20,
        skip: (pagina - 1) * 20,
        orderBy: {
          dt_cad: 'desc',
        },
        include: {
          bairro: true,
          empresa: {
            select: {
              nom_fan: true,
            },
          },
          entregador: {
            select: {
              id_ent: true,
              usuario: {
                select: {
                  nom_usr: true,
                },
              },
            },
          },
        },
      }),
    ]);
    resposta.json({
      pagina,
      total,
      paginas: Math.max(1, Math.ceil(total / 20)),
      itens,
    });
  });
  aplicacao.get('/pedidos/:id', async (requisicao, resposta) => {
    const p = await banco.ped_pedidos.findFirst({
      where: {
        ...(await escopo(ator(resposta))),
        id_ped: z.string().uuid().parse(requisicao.params.id),
      },
      include: {
        bairro: true,
        empresa: {
          select: {
            nom_fan: true,
          },
        },
        entregador: {
          select: {
            id_ent: true,
            usuario: {
              select: {
                nom_usr: true,
              },
            },
          },
        },
      },
    });
    if (!p) throw new Falha(404, 'Pedido não encontrado');
    resposta.json(p);
  });
  aplicacao.get('/pedidos/:id/historico', async (requisicao, resposta) => {
    exigirOperador(ator(resposta));
    resposta.json(
      await banco.log_historico_pedidos.findMany({
        where: {
          id_ped: z.string().uuid().parse(requisicao.params.id),
        },
        orderBy: {
          dt_cad: 'asc',
        },
      }),
    );
  });
  aplicacao.post('/pedidos/status', async (requisicao, resposta) => {
    const p = await mudarStatus(ator(resposta), requisicao.body);
    publicar(p);
    resposta.json(p);
  });
  aplicacao.patch('/pedidos/:id', async (requisicao, resposta) => {
    exigirOperador(ator(resposta));
    const d = z
      .object({
        versao: z.number().int().nonnegative(),
        motivo: z.string().min(10).max(500),
        nom_dest: z.string().min(1).optional(),
        log_dest: z.string().min(1).optional(),
        num_dest: z.string().min(1).optional(),
        cmp_dest: z.string().optional(),
        ref_dest: z.string().optional(),
        tel_dest: z
          .string()
          .regex(/^\+?\d{10,15}$/)
          .optional(),
        vlr_cobrar: z
          .string()
          .regex(/^\d{1,9}(\.\d{1,2})?$/)
          .optional(),
        vlr_tx: z
          .string()
          .regex(/^\d{1,9}(\.\d{1,2})?$/)
          .optional(),
        vlr_ganho_ent: z
          .string()
          .regex(/^\d{1,9}(\.\d{1,2})?$/)
          .optional(),
        id_bai: z.string().uuid().optional(),
      })
      .strict()
      .parse(requisicao.body);
    if (
      ator(resposta).tp_usr !== 'ADMINISTRADOR' &&
      (d.vlr_tx !== undefined || d.vlr_ganho_ent !== undefined || d.vlr_cobrar !== undefined)
    )
      throw new Falha(403, 'Somente o administrador altera valores');
    const p = await transacao(async (tx) => {
      const id_ped = z.string().uuid().parse(requisicao.params.id);
      const antes = await tx.ped_pedidos.findUniqueOrThrow({
        where: {
          id_ped,
        },
      });
      if (antes.id_cx || antes.id_rep || ['CONCLUIDO', 'CANCELADO'].includes(antes.st_ped))
        throw new Falha(
          409,
          'Pedido encerrado exige lançamento de ajuste financeiro; não reescreva o histórico',
        );
      if (
        d.id_bai &&
        !(await tx.bai_bairros.findFirst({
          where: {
            id_bai: d.id_bai,
            st_atv: true,
            dt_exc: null,
          },
        }))
      )
        throw new Falha(422, 'Bairro não permitido');
      const { versao, motivo, ...campos } = d;
      if (antes.st_pag === 'PAGO' && d.vlr_cobrar !== undefined)
        throw new Falha(422, 'Pedido pago não recebe cobrança');
      const vlr_cobrar = new Prisma.Decimal(d.vlr_cobrar ?? antes.vlr_cobrar);
      const taxa = new Prisma.Decimal(d.vlr_tx ?? antes.vlr_tx);
      if (antes.st_pag === 'A_RECEBER' && vlr_cobrar.lessThan(taxa))
        throw new Falha(422, 'O total deve incluir a taxa');
      // Taxa nova sem ganho novo: refaz o ganho pela comissão do entregador.
      if (
        antes.id_ent &&
        !taxa.equals(antes.vlr_tx) &&
        antes.vlr_ganho_ent.equals(d.vlr_ganho_ent ?? antes.vlr_ganho_ent)
      ) {
        const { pct_com } = await tx.ent_entregadores.findUniqueOrThrow({
          where: {
            id_ent: antes.id_ent,
          },
        });
        if (pct_com !== null) campos.vlr_ganho_ent = taxa.minus(comissao(taxa, pct_com));
      }
      const vlr_prod = antes.st_pag === 'A_RECEBER' ? vlr_cobrar.minus(taxa) : antes.vlr_prod;
      const r = await tx.ped_pedidos.updateMany({
        where: {
          id_ped,
          versao,
        },
        data: {
          ...campos,
          vlr_cobrar,
          vlr_prod,
          versao: {
            increment: 1,
          },
        },
      });
      if (!r.count) throw new Falha(409, 'Versão desatualizada');
      const depois = await tx.ped_pedidos.findUniqueOrThrow({
        where: {
          id_ped,
        },
      });
      await tx.log_historico_pedidos.create({
        data: {
          id_ped,
          id_usr: ator(resposta).id_usr,
          acao: 'EDICAO_ADMINISTRATIVA',
          dados_ant: JSON.parse(JSON.stringify(antes)),
          dados_nov: {
            motivo,
            pedido: JSON.parse(JSON.stringify(depois)),
          },
        },
      });
      return depois;
    });
    publicar(p);
    resposta.json(p);
  });
  aplicacao.get('/painel', async (_req, resposta) => {
    const a = ator(resposta);
    const escopo = operador(a.tp_usr)
      ? {}
      : a.tp_usr === 'REMETENTE'
        ? {
            id_usr: a.id_usr,
          }
        : {
            entregador: {
              id_usr: a.id_usr,
            },
          };
    const grupos = await banco.ped_pedidos.groupBy({
      by: ['st_ped'],
      where: escopo,
      _count: true,
    });
    resposta.json({
      estados: Object.fromEntries(grupos.map((g) => [g.st_ped, g._count])),
      total: grupos.reduce((s, g) => s + g._count, 0),
    });
  });
  aplicacao.get('/pedidos/:id/gps', async (requisicao, resposta) => {
    const a = ator(resposta),
      id_ped = id.parse(requisicao.params.id);
    const p = await banco.ped_pedidos.findFirst({
      where: {
        id_ped,
        ...(operador(a.tp_usr)
          ? {}
          : a.tp_usr === 'REMETENTE'
            ? {
                id_usr: a.id_usr,
              }
            : {
                entregador: {
                  id_usr: a.id_usr,
                },
              }),
      },
    });
    if (!p) throw new Falha(404, 'Pedido não encontrado');
    const posicao = ['CONCLUIDO', 'CANCELADO', 'PRONTO', 'ATRIBUIDO'].includes(p.st_ped)
      ? null
      : await redis.get(`gps:${id_ped}`);
    resposta.json(posicao ? JSON.parse(posicao) : null);
  });
}
