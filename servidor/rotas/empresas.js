import { z } from 'zod';
import { Falha } from '../dominio/regras.js';
import { banco } from '../servicos.js';
import { ator, exigirOperador } from '../seguranca/permissoes.js';
export function registrarEmpresas(aplicacao) {
  const empresaSchema = z
    .object({
      id_usr: z.string().uuid(),
      tp_pes: z.enum(['FISICA', 'JURIDICA']),
      raz_soc: z.string().min(3),
      nom_fan: z.string().min(2),
      doc_emp: z.string().regex(/^(\d{11}|\d{14})$/),
      log_emp: z.string().min(3),
      num_emp: z.string().min(1),
      cmp_emp: z.string().optional(),
      bai_emp: z.string().min(2),
      cid_emp: z.string().min(2),
      uf_emp: z.string().length(2),
      tel_emp: z.string().regex(/^\+?\d{10,15}$/),
    })
    .strict();
  aplicacao.post('/empresas', async (requisicao, resposta) => {
    exigirOperador(ator(resposta));
    const d = empresaSchema.parse(requisicao.body);
    if (d.doc_emp.length !== (d.tp_pes === 'FISICA' ? 11 : 14))
      throw new Falha(422, 'Documento incompatível com tipo de pessoa');
    const u = await banco.usr_usuarios.findUnique({
      where: {
        id_usr: d.id_usr,
      },
    });
    if (u?.tp_usr !== 'REMETENTE') throw new Falha(422, 'Selecione um usuário remetente');
    resposta.status(201).json(
      await banco.emp_empresas.create({
        data: d,
      }),
    );
  });
  aplicacao.get('/empresas', async (_req, resposta) => {
    exigirOperador(ator(resposta));
    resposta.json(
      await banco.emp_empresas.findMany({
        where: {
          dt_exc: null,
        },
        take: 100,
        orderBy: {
          nom_fan: 'asc',
        },
      }),
    );
  });
  aplicacao.patch('/empresas/:id', async (requisicao, resposta) => {
    exigirOperador(ator(resposta));
    const dados = empresaSchema
      .omit({
        id_usr: true,
      })
      .partial()
      .extend({
        st_atv: z.boolean().optional(),
      })
      .parse(requisicao.body);
    resposta.json(
      await banco.emp_empresas.update({
        where: {
          id_emp: z.string().uuid().parse(requisicao.params.id),
          dt_exc: null,
        },
        data: dados,
      }),
    );
  });
}
