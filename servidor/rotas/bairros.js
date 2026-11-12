import { z } from 'zod';
import { Falha, operador } from '../dominio/regras.js';
import { banco } from '../servicos.js';
import { ator } from '../seguranca/permissoes.js';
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
}
