import { z } from 'zod';
import { Falha } from '../dominio/regras.js';
import { banco } from '../servicos.js';
import { ator, exigirOperador } from '../seguranca/permissoes.js';
export function registrarEntregadores(aplicacao) {
  aplicacao.post('/entregadores', async (requisicao, resposta) => {
    exigirOperador(ator(resposta));
    const d = z
      .object({
        id_usr: z.string().uuid(),
        doc_cpf: z.string().regex(/^\d{11}$/),
        pla_moto: z.string().min(7).max(8),
        tel_ent: z.string().regex(/^\+?\d{10,15}$/),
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
}
