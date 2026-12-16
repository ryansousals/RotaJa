import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { banco, transacao } from '../base/banco.js';
import { exigir } from '../base/permissoes.js';
import { Falha, operador } from '../base/regras.js';
import { periodoDia } from './movimentos.js';

const id = z.string().uuid();
const comuns = {
  vlr_val: z
    .string()
    .regex(/^\d{1,8}(\.\d{1,2})?$/)
    .refine((v) => Number(v) > 0, 'Informe um valor maior que zero'),
  obs_val: z.string().trim().max(200).default(''),
};
const dados = z.object({ ...comuns, id_ab: id }).strict();
const dadosAvulso = z
  .object({ ...comuns, id_ent: id, tp_val: z.enum(['VALE', 'CREDITO']), dia: z.string() })
  .strict();
const filtros = z.object({
  id_ab: id.optional(),
  id_ent: id.optional(),
  inicio: z.string().optional(),
  fim: z.string().optional(),
  pendentes: z.literal('true').optional(),
});
const nome = { select: { nom_usr: true } };

// Vales retirados no turno; a diferença do fechamento (FALTA e CREDITO) não entra no caixa do dia.
export const listarVales = (tx, id_ab) =>
  tx.vales.findMany({ where: { id_ab, tp_val: 'VALE' }, orderBy: { dt_val: 'asc' } });

export const somarVales = (vales) =>
  vales.reduce((s, v) => s.plus(v.vlr_val), new Prisma.Decimal(0));

// Caixa fechado com diferença: o que faltou fica como dívida e o que sobrou, como crédito.
export async function lancarDiferenca(tx, caixa, diferenca) {
  const valor = new Prisma.Decimal(diferenca);
  if (valor.isZero()) return;
  const falta = valor.isNegative();
  await tx.vales.create({
    data: {
      ...caixa,
      tp_val: falta ? 'FALTA' : 'CREDITO',
      vlr_val: valor.abs(),
      obs_val: falta ? 'Falta no fechamento' : 'Sobra no fechamento',
    },
  });
}

// Lançar e excluir só com o caixa aberto; depois o vale faz parte do fechamento.
function exigirAberto(abertura) {
  if (abertura.id_cx) throw new Falha(409, 'Caixa já fechado: o vale não pode mais ser alterado');
}

export function registrarVales(aplicacao) {
  aplicacao.get('/vales', async (requisicao, resposta) => {
    const a = resposta.locals.ator;
    if (!operador(a.tp_usr) && a.tp_usr !== 'ENTREGADOR') throw new Falha(403, 'Acesso restrito');
    const f = filtros.parse(requisicao.query);
    const vales = await banco.vales.findMany({
      where: {
        id_ab: f.id_ab,
        id_ent: f.id_ent,
        ...(operador(a.tp_usr) ? {} : { entregador: { id_usr: a.id_usr } }),
        dt_val: {
          gte: f.inicio && periodoDia(f.inicio).inicio,
          lt: f.fim && periodoDia(f.fim).fim,
        },
        ...(f.pendentes ? { dt_bx: null } : {}),
      },
      include: { entregador: { select: { usuario: nome } }, autor: nome, baixador: nome },
      orderBy: { dt_val: 'desc' },
    });
    resposta.json({ vales });
  });
  aplicacao.post('/vales', async (requisicao, resposta) => {
    const a = exigir(resposta);
    const d = dados.parse(requisicao.body);
    const vale = await transacao(async (tx) => {
      const ab = await tx.ab_aberturas_caixa.findUniqueOrThrow({ where: { id_ab: d.id_ab } });
      exigirAberto(ab);
      // O entregador vem do caixa, para o vale nunca ficar no nome de outra pessoa.
      return tx.vales.create({ data: { ...d, id_ent: ab.id_ent, id_usr: a.id_usr } });
    });
    resposta.status(201).json(vale);
  });
  // Avulso: não passa pelo caixa; entra no repasse a partir da data escolhida.
  aplicacao.post('/vales/avulso', async (requisicao, resposta) => {
    const a = exigir(resposta);
    const { dia, ...d } = dadosAvulso.parse(requisicao.body);
    const { inicio, fim } = periodoDia(dia),
      agora = new Date(),
      hoje = agora >= inicio && agora < fim;
    await banco.ent_entregadores.findUniqueOrThrow({ where: { id_ent: d.id_ent } });
    resposta.status(201).json(
      await banco.vales.create({
        data: { ...d, dt_val: hoje ? agora : inicio, id_usr: a.id_usr },
      }),
    );
  });
  // Baixa (ou reabertura) de um ou vários vales, a qualquer momento.
  aplicacao.patch('/vales/baixa', async (requisicao, resposta) => {
    const a = exigir(resposta);
    const d = z
      .object({ ids: z.array(id).min(1).max(1000), baixado: z.boolean() })
      .strict()
      .parse(requisicao.body);
    await transacao(async (tx) => {
      const r = await tx.vales.updateMany({
        where: { id_val: { in: d.ids }, dt_bx: d.baixado ? null : { not: null } },
        data: d.baixado
          ? { dt_bx: new Date(), id_usr_bx: a.id_usr }
          : { dt_bx: null, id_usr_bx: null },
      });
      if (r.count !== new Set(d.ids).size)
        throw new Falha(409, 'Os vales mudaram: atualize o histórico e tente novamente');
    });
    resposta.sendStatus(204);
  });
  aplicacao.delete('/vales/:id', async (requisicao, resposta) => {
    exigir(resposta);
    const id_val = id.parse(requisicao.params.id);
    await transacao(async (tx) => {
      const vale = await tx.vales.findUniqueOrThrow({
        where: { id_val },
        include: { abertura: true },
      });
      if (vale.abertura) exigirAberto(vale.abertura);
      if (vale.dt_bx) throw new Falha(409, 'Vale com baixa: reabra antes de excluir');
      await tx.vales.delete({ where: { id_val } });
    });
    resposta.sendStatus(204);
  });
}
