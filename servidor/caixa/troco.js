import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { banco, transacao } from '../base/banco.js';
import { exigir } from '../base/permissoes.js';
import { Falha } from '../base/regras.js';
import { periodoDia } from './movimentos.js';

const moeda = z.string().regex(/^\d{1,9}(\.\d{1,2})?$/);
const dados = z
  .object({ vlr_trc: moeda, obs_trc: z.string().trim().max(500).default('') })
  .strict();

// Contabilizado = troco entregue aos entregadores − troco devolvido.
function saldo(troco) {
  let usado = new Prisma.Decimal(0);
  for (const m of troco.movimentos ?? [])
    usado = usado.plus(
      new Prisma.Decimal(m.valores.dinheiro).mul(m.tp_mov === 'TROCO_SAIDA' ? -1 : 1),
    );
  return {
    contabilizado: usado.toFixed(2),
    restante: new Prisma.Decimal(troco.vlr_trc).minus(usado).toFixed(2),
  };
}

export async function restanteTroco(tx, id_trc) {
  const t = await tx.trc_trocos.findUnique({ where: { id_trc }, include: { movimentos: true } });
  if (!t) throw new Falha(404, 'Registro de troco não encontrado');
  return new Prisma.Decimal(saldo(t).restante);
}

export function registrarTroco(aplicacao) {
  aplicacao.get('/trocos', async (requisicao, resposta) => {
    exigir(resposta);
    const q = z.object({ inicio: z.string(), fim: z.string() }).parse(requisicao.query);
    const lista = await banco.trc_trocos.findMany({
      where: { dt_trc: { gte: periodoDia(q.inicio).inicio, lt: periodoDia(q.fim).fim } },
      include: {
        autor: { select: { nom_usr: true } },
        movimentos: {
          include: {
            abertura: {
              include: { entregador: { include: { usuario: { select: { nom_usr: true } } } } },
            },
          },
          orderBy: { dt_mov: 'desc' },
        },
      },
      orderBy: { dt_trc: 'desc' },
    });
    resposta.json(lista.map((t) => ({ ...t, ...saldo(t) })));
  });
  aplicacao.post('/trocos', async (requisicao, resposta) => {
    const a = exigir(resposta);
    const d = dados.parse(requisicao.body);
    if (!new Prisma.Decimal(d.vlr_trc).gt(0))
      throw new Falha(422, 'Informe um valor maior que zero');
    resposta.status(201).json(await banco.trc_trocos.create({ data: { ...d, id_usr: a.id_usr } }));
  });
  aplicacao.put('/trocos/:id', async (requisicao, resposta) => {
    exigir(resposta);
    const id_trc = z.string().uuid().parse(requisicao.params.id);
    const d = dados.parse(requisicao.body);
    resposta.json(
      await transacao(async (tx) => {
        const t = await tx.trc_trocos.findUniqueOrThrow({
          where: { id_trc },
          include: { movimentos: true },
        });
        if (new Prisma.Decimal(d.vlr_trc).lt(saldo(t).contabilizado))
          throw new Falha(422, 'O valor não pode ser menor que o troco já entregue');
        return tx.trc_trocos.update({ where: { id_trc }, data: d });
      }),
    );
  });
}
