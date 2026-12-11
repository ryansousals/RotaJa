import { z } from 'zod';
import { banco, transacao } from '../base/banco.js';
import { Falha, operador } from '../base/regras.js';
import { ator } from '../base/permissoes.js';

const id = z.string().uuid();
const moeda = z.string().regex(/^\d{1,9}(\.\d{1,2})?$/);

export function registrarBairros(aplicacao) {
  aplicacao.get('/bairros', async (_req, resposta) => {
    const a = ator(resposta);
    const emp =
      a.tp_usr === 'REMETENTE'
        ? await banco.emp_empresas.findUnique({
            where: {
              id_usr: a.id_usr,
            },
          })
        : null;
    const bairros = await banco.bai_bairros.findMany({
      where: {
        dt_exc: null,
        ...(operador(a.tp_usr)
          ? {}
          : {
              st_atv: true,
            }),
      },
      orderBy: {
        nom_bai: 'asc',
      },
      include: {
        tarifas: {
          where: {
            id_emp: emp?.id_emp ?? '00000000-0000-0000-0000-000000000000',
          },
        },
      },
    });
    resposta.json(
      bairros.map(({ tarifas, ...b }) => ({
        ...b,
        vlr_tx_ret: b.vlr_tx_ent,
        ...(tarifas[0]
          ? {
              vlr_tx_ent: tarifas[0].vlr_tx_ent,
              vlr_tx_ret: tarifas[0].vlr_tx_ent,
            }
          : {}),
      })),
    );
  });
  aplicacao.post('/bairros', async (requisicao, resposta) => {
    if (ator(resposta).tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador define tarifas');
    const moeda = z.string().regex(/^\d{1,9}(\.\d{1,2})?$/);
    const dados = z
      .object({
        nom_bai: z.string().min(2),
        cid_bai: z.string().min(2),
        uf_bai: z.string().length(2),
        vlr_tx_ent: moeda,
        vlr_ganho_ent: moeda,
        vlr_tx_ret: moeda,
        vlr_ganho_ret: moeda,
        st_sob_consulta: z.boolean().default(false),
      })
      .parse(requisicao.body);
    resposta.status(201).json(
      await banco.bai_bairros.create({
        data: dados,
      }),
    );
  });
  aplicacao.delete('/bairros/:id', async (requisicao, resposta) => {
    if (ator(resposta).tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador pode excluir bairros');
    const id_bai = id.parse(requisicao.params.id);
    await transacao(async (tx) => {
      const bairro = await tx.bai_bairros.findUniqueOrThrow({
        where: {
          id_bai,
        },
      });
      if (!bairro.dt_exc)
        await tx.bai_bairros.update({
          where: {
            id_bai,
          },
          data: {
            st_atv: false,
            dt_exc: new Date(),
          },
        });
    });
    resposta.sendStatus(204);
  });
  aplicacao.patch('/bairros/:id', async (requisicao, resposta) => {
    if (ator(resposta).tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador altera bairros e tarifas');
    resposta.json(
      await banco.bai_bairros.update({
        where: {
          id_bai: id.parse(requisicao.params.id),
          dt_exc: null,
        },
        data: z
          .object({
            nom_bai: z.string().min(2).optional(),
            vlr_tx_ent: moeda.optional(),
            vlr_ganho_ent: moeda.optional(),
            vlr_tx_ret: moeda.optional(),
            vlr_ganho_ret: moeda.optional(),
            st_sob_consulta: z.boolean().optional(),
            st_atv: z.boolean().optional(),
          })
          .strict()
          .parse(requisicao.body),
      }),
    );
  });
}
