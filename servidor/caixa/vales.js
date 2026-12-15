import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { banco, transacao } from '../base/banco.js';
import { exigir } from '../base/permissoes.js';
import { Falha } from '../base/regras.js';
import { acessoCaixa } from './diario.js';

const id = z.string().uuid();
const dados = z
  .object({
    id_ab: id,
    vlr_val: z
      .string()
      .regex(/^\d{1,8}(\.\d{1,2})?$/)
      .refine((v) => Number(v) > 0, 'Informe um valor maior que zero'),
    obs_val: z.string().trim().max(200).default(''),
  })
  .strict();

export const listarVales = (tx, id_ab) =>
  tx.vales.findMany({ where: { id_ab }, orderBy: { dt_val: 'asc' } });

export const somarVales = (vales) =>
  vales.reduce((s, v) => s.plus(v.vlr_val), new Prisma.Decimal(0));

// Vales só mudam enquanto o caixa está aberto; depois fazem parte do fechamento.
function exigirAberto(abertura) {
  if (abertura.id_cx) throw new Falha(409, 'Caixa já fechado: o vale não pode mais ser alterado');
}

export function registrarVales(aplicacao) {
  aplicacao.get('/vales', async (requisicao, resposta) => {
    const id_ab = id.parse(requisicao.query.id_ab);
    const ab = await banco.ab_aberturas_caixa.findUniqueOrThrow({ where: { id_ab } });
    await acessoCaixa(banco, resposta.locals.ator, ab.id_ent);
    const vales = await listarVales(banco, id_ab);
    resposta.json({ vales, total: somarVales(vales).toFixed(2) });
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
  aplicacao.delete('/vales/:id', async (requisicao, resposta) => {
    exigir(resposta);
    const id_val = id.parse(requisicao.params.id);
    await transacao(async (tx) => {
      const vale = await tx.vales.findUniqueOrThrow({
        where: { id_val },
        include: { abertura: true },
      });
      exigirAberto(vale.abertura);
      await tx.vales.delete({ where: { id_val } });
    });
    resposta.sendStatus(204);
  });
}
