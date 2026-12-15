import { hash } from 'bcryptjs';
import { z } from 'zod';
import { banco, transacao } from '../base/banco.js';
import { Falha, percentual } from '../base/regras.js';
import { ator, exigirOperador, exigir } from '../base/permissoes.js';

const id = z.string().uuid();
const moeda = z.string().regex(/^\d{1,9}(\.\d{1,2})?$/);
const usuario = z.object({
  nom_usr: z.string().trim().min(3).max(150),
  eml_usr: z
    .string()
    .trim()
    .email()
    .transform((v) => v.toLowerCase()),
  senha: z.string().min(5).max(100),
});

export function registrarEmpresas(aplicacao, { io }) {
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
      pct_com: percentual.optional(),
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
    if (dados.pct_com !== undefined && ator(resposta).tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador altera a comissão');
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
  aplicacao.get('/empresas/:id/tarifas', async (requisicao, resposta) => {
    exigir(resposta);
    const id_emp = id.parse(requisicao.params.id);
    await banco.emp_empresas.findUniqueOrThrow({
      where: {
        id_emp,
      },
    });
    const bairros = await banco.bai_bairros.findMany({
      where: {
        dt_exc: null,
      },
      orderBy: {
        nom_bai: 'asc',
      },
      include: {
        tarifas: {
          where: {
            id_emp,
          },
        },
      },
    });
    resposta.json(
      bairros.map(({ tarifas, ...b }) => ({
        ...b,
        vlr_tx_ret: b.vlr_tx_ent,
        personalizada: !!tarifas[0],
        ...(tarifas[0]
          ? {
              vlr_tx_ent: tarifas[0].vlr_tx_ent,
              vlr_tx_ret: tarifas[0].vlr_tx_ent,
            }
          : {}),
      })),
    );
  });
  aplicacao.put('/empresas/:id/tarifas/:bairro', async (requisicao, resposta) => {
    if (ator(resposta).tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador define tarifas');
    const id_emp = id.parse(requisicao.params.id),
      id_bai = id.parse(requisicao.params.bairro);
    const dados = z
      .object({
        vlr_tx_ent: moeda,
        vlr_tx_ret: moeda,
      })
      .strict()
      .parse(requisicao.body);
    await banco.bai_bairros.findUniqueOrThrow({
      where: {
        id_bai,
        dt_exc: null,
      },
    });
    resposta.json(
      await banco.tx_taxas_empresas.upsert({
        where: {
          id_emp_id_bai: {
            id_emp,
            id_bai,
          },
        },
        create: {
          id_emp,
          id_bai,
          ...dados,
        },
        update: dados,
      }),
    );
  });
  aplicacao.post('/cadastros/empresa', async (requisicao, resposta) => {
    exigir(resposta);
    const d = usuario
      .extend({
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
        pct_com: percentual.optional(),
      })
      .strict()
      .parse(requisicao.body);
    if (d.doc_emp.length !== (d.tp_pes === 'FISICA' ? 11 : 14))
      throw new Falha(422, 'Documento incompatível com tipo de pessoa');
    const { nom_usr, eml_usr, senha, ...empresa } = d;
    const sen_hash = await hash(senha, 12);
    resposta.status(201).json(
      await transacao(async (tx) => {
        const u = await tx.usr_usuarios.create({
          data: {
            nom_usr,
            eml_usr,
            sen_hash,
            tp_usr: 'REMETENTE',
          },
        });
        return tx.emp_empresas.create({
          data: {
            ...empresa,
            id_usr: u.id_usr,
          },
        });
      }),
    );
  });
  aplicacao.get('/sistema/empresas', async (_req, resposta) => {
    if (resposta.locals.ator.tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador controla o sistema');
    resposta.json(
      await banco.cfg_sistema.findUniqueOrThrow({
        where: {
          id_cfg: 1,
        },
      }),
    );
  });
  aplicacao.patch('/sistema/empresas', async (requisicao, resposta) => {
    const a = resposta.locals.ator;
    if (a.tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador controla o sistema');
    const d = z
      .object({
        st_emp_lig: z.boolean(),
        versao: z.number().int().nonnegative(),
      })
      .strict()
      .parse(requisicao.body);
    const cfg = await transacao(async (tx) => {
      const r = await tx.cfg_sistema.updateMany({
        where: {
          id_cfg: 1,
          versao: d.versao,
        },
        data: {
          st_emp_lig: d.st_emp_lig,
          versao: {
            increment: 1,
          },
          id_usr_alt: a.id_usr,
        },
      });
      if (!r.count)
        throw new Falha(
          409,
          'O controle foi alterado por outro administrador. Atualize e tente novamente.',
        );
      return tx.cfg_sistema.findUniqueOrThrow({
        where: {
          id_cfg: 1,
        },
      });
    });
    if (!cfg.st_emp_lig) {
      io.to('empresas').emit('acesso:bloqueado', {
        mensagem: 'O sistema das empresas foi desligado pela administração.',
      });
      io.in('empresas').disconnectSockets(true);
    }
    resposta.json(cfg);
  });
  aplicacao.delete('/empresas/:id', async (requisicao, resposta) => {
    if (resposta.locals.ator.tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador pode excluir empresas');
    const id_emp = z.string().uuid().parse(requisicao.params.id);
    const empresa = await transacao(async (tx) => {
      const e = await tx.emp_empresas.findUniqueOrThrow({
        where: {
          id_emp,
        },
      });
      if (!e.dt_exc)
        await tx.emp_empresas.update({
          where: {
            id_emp,
          },
          data: {
            st_atv: false,
            dt_exc: new Date(),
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
    io.to(`usr:${empresa.id_usr}`).emit('acesso:bloqueado', {
      mensagem: 'Esta empresa foi excluída da operação. Contate a administração.',
    });
    io.in(`usr:${empresa.id_usr}`).disconnectSockets(true);
    resposta.sendStatus(204);
  });
}
