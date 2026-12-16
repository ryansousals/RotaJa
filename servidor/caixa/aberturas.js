import { z } from 'zod';
import { banco, transacao } from '../base/banco.js';
import { exigir } from '../base/permissoes.js';
import { Falha, operador } from '../base/regras.js';
import { periodoDia } from './movimentos.js';

const id = z.string().uuid();
const texto = (limite) => z.string().trim().max(limite).default('');
const edicao = z
  .object({
    vlr_ab: z.string().regex(/^\d{1,9}(\.\d{1,2})?$/),
    num_bag: texto(20),
    num_maq: texto(20),
    obs_ab: texto(2000),
  })
  .strict();
const nome = { select: { nom_usr: true } };

export function registrarAberturas(aplicacao) {
  // Histórico: todas as aberturas iniciadas no período, abertas ou fechadas.
  aplicacao.get('/caixa-registro/aberturas', async (requisicao, resposta) => {
    const a = resposta.locals.ator;
    if (!operador(a.tp_usr) && a.tp_usr !== 'ENTREGADOR') throw new Falha(403, 'Acesso restrito');
    const f = z
      .object({ inicio: z.string(), fim: z.string(), id_ent: id.optional() })
      .parse(requisicao.query);
    resposta.json(
      await banco.ab_aberturas_caixa.findMany({
        where: {
          id_ent: f.id_ent,
          ...(operador(a.tp_usr) ? {} : { entregador: { id_usr: a.id_usr } }),
          dt_ab: { gte: periodoDia(f.inicio).inicio, lt: periodoDia(f.fim).fim },
        },
        include: { entregador: { select: { usuario: nome } }, autor: nome },
        orderBy: { dt_ab: 'desc' },
      }),
    );
  });
  aplicacao.put('/caixa-registro/aberturas/:id', async (requisicao, resposta) => {
    exigir(resposta);
    const id_ab = id.parse(requisicao.params.id);
    const d = edicao.parse(requisicao.body);
    await transacao(async (tx) => {
      const ab = await tx.ab_aberturas_caixa.findUniqueOrThrow({ where: { id_ab } });
      if (ab.id_cx) throw new Falha(409, 'Caixa já fechado: a abertura não pode mais ser alterada');
      await tx.ab_aberturas_caixa.update({ where: { id_ab }, data: d });
    });
    resposta.sendStatus(204);
  });
}
