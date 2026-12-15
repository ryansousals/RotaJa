import { hash } from 'bcryptjs';
import { z } from 'zod';
import { banco, transacao } from '../base/banco.js';
import { Falha, percentual } from '../base/regras.js';
import { ator, exigirOperador, exigir } from '../base/permissoes.js';

const id = z.string().uuid();
const usuario = z.object({
  nom_usr: z.string().trim().min(3).max(150),
  eml_usr: z
    .string()
    .trim()
    .email()
    .transform((v) => v.toLowerCase()),
  senha: z.string().min(5).max(100),
});

export function registrarEntregadores(aplicacao, { io }) {
  aplicacao.post('/entregadores', async (requisicao, resposta) => {
    exigirOperador(ator(resposta));
    const d = z
      .object({
        id_usr: z.string().uuid(),
        doc_cpf: z.string().regex(/^\d{11}$/),
        pla_moto: z.string().min(7).max(8),
        tel_ent: z.string().regex(/^\+?\d{10,15}$/),
        pct_com: percentual.optional(),
      })
      .parse(requisicao.body);
    const u = await banco.usr_usuarios.findUnique({
      where: {
        id_usr: d.id_usr,
      },
    });
    if (u?.tp_usr !== 'ENTREGADOR') throw new Falha(422, 'Usuário deve ter perfil entregador');
    resposta.status(201).json(
      await banco.ent_entregadores.create({
        data: d,
      }),
    );
  });
  aplicacao.get('/entregadores', async (requisicao, resposta) => {
    exigirOperador(ator(resposta));
    resposta.json(
      await banco.ent_entregadores.findMany({
        where: {
          dt_exc: null,
          ...(requisicao.query.caixa_aberto === 'true'
            ? {
                st_atv: true,
                usuario: {
                  st_atv: true,
                },
                aberturas: {
                  some: {
                    id_cx: null,
                    dt_ab: {
                      lte: new Date(),
                    },
                  },
                },
              }
            : {}),
        },
        include: {
          usuario: {
            select: {
              nom_usr: true,
              eml_usr: true,
              st_atv: true,
            },
          },
        },
        orderBy: {
          usuario: {
            nom_usr: 'asc',
          },
        },
      }),
    );
  });
  aplicacao.post('/cadastros/entregador', async (requisicao, resposta) => {
    exigir(resposta);
    const d = usuario
      .extend({
        doc_cpf: z.string().regex(/^\d{11}$/),
        pla_moto: z.string().min(7).max(8),
        tel_ent: z.string().regex(/^\+?\d{10,15}$/),
        pct_com: percentual.optional(),
      })
      .strict()
      .parse(requisicao.body);
    const { nom_usr, eml_usr, senha, ...entregador } = d;
    const sen_hash = await hash(senha, 12);
    resposta.status(201).json(
      await transacao(async (tx) => {
        const u = await tx.usr_usuarios.create({
          data: {
            nom_usr,
            eml_usr,
            sen_hash,
            tp_usr: 'ENTREGADOR',
          },
        });
        return tx.ent_entregadores.create({
          data: {
            ...entregador,
            id_usr: u.id_usr,
          },
        });
      }),
    );
  });
  aplicacao.patch('/entregadores/:id', async (requisicao, resposta) => {
    const a = exigir(resposta);
    const dados = z
      .object({
        st_atv: z.boolean(),
        pla_moto: z.string().min(7).max(8).optional(),
        tel_ent: z
          .string()
          .regex(/^\+?\d{10,15}$/)
          .optional(),
        pct_com: percentual.nullable().optional(),
      })
      .parse(requisicao.body);
    if (dados.pct_com !== undefined && a.tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador altera a comissão');
    resposta.json(
      await banco.ent_entregadores.update({
        where: {
          id_ent: id.parse(requisicao.params.id),
          dt_exc: null,
        },
        data: dados,
      }),
    );
  });
  aplicacao.delete('/entregadores/:id', async (requisicao, resposta) => {
    if (resposta.locals.ator.tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador pode excluir entregadores');
    const id_ent = z.string().uuid().parse(requisicao.params.id);
    const ent = await transacao(async (tx) => {
      const e = await tx.ent_entregadores.findUniqueOrThrow({
        where: {
          id_ent,
        },
      });
      if (
        await tx.ab_aberturas_caixa.count({
          where: {
            id_ent,
            id_cx: null,
          },
        })
      )
        throw new Falha(409, 'Não é possível excluir: o entregador possui caixa aberto');
      if (
        await tx.cx_caixa_entregador.count({
          where: {
            id_ent,
            st_cx: {
              not: 'QUITADO',
            },
          },
        })
      )
        throw new Falha(409, 'Não é possível excluir: existem fechamentos financeiros pendentes');
      if (
        await tx.ped_pedidos.count({
          where: {
            id_ent,
            OR: [
              {
                st_ped: {
                  notIn: ['CONCLUIDO', 'CANCELADO'],
                },
              },
              {
                st_ped: 'CONCLUIDO',
                id_cx: null,
              },
            ],
          },
        })
      )
        throw new Falha(
          409,
          'Não é possível excluir: existem entregas em andamento ou valores ainda não acertados',
        );
      await tx.ent_entregadores.update({
        where: {
          id_ent,
        },
        data: {
          st_atv: false,
          dt_exc: e.dt_exc ?? new Date(),
        },
      });
      await tx.usr_usuarios.update({
        where: {
          id_usr: e.id_usr,
        },
        data: {
          st_atv: false,
        },
      });
      return e;
    });
    io.to('usr:' + ent.id_usr).emit('acesso:bloqueado', {
      mensagem: 'Cadastro de entregador excluído pela administração.',
    });
    io.in('usr:' + ent.id_usr).disconnectSockets(true);
    resposta.sendStatus(204);
  });
}
