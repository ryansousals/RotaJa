import { z } from 'zod';
import { Falha } from '../dominio/regras.js';
import { banco } from '../servicos.js';
import { ator } from '../seguranca/permissoes.js';
export function registrarRastreamento(aplicacao, { redis, io }) {
  aplicacao.post('/gps', async (requisicao, resposta) => {
    const a = ator(resposta);
    if (a.tp_usr !== 'ENTREGADOR') throw new Falha(403, 'Apenas entregadores enviam GPS');
    const d = z
      .object({
        id_ped: z.string().uuid(),
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
        dt: z.string().datetime(),
      })
      .parse(requisicao.body);
    if (Math.abs(Date.now() - Date.parse(d.dt)) > 60_000) throw new Falha(422, 'Posição antiga');
    const p = await banco.ped_pedidos.findFirst({
      where: {
        id_ped: d.id_ped,
        entregador: {
          id_usr: a.id_usr,
        },
        st_ped: {
          in: ['ACEITO', 'EM_COLETA', 'NO_LOCAL', 'EM_ENTREGA', 'EM_RETORNO'],
        },
      },
    });
    if (!p) throw new Falha(403, 'Sem corrida ativa atribuída');
    if (!(await redis.set(`gps:limite:${a.id_usr}`, '1', 'EX', 5, 'NX'))) {
      resposta.sendStatus(429);
      return;
    }
    await redis.set(`gps:${p.id_ped}`, JSON.stringify(d), 'EX', 120);
    io.to('operacao').to(`usr:${p.id_usr}`).emit('gps:posicao', d);
    resposta.sendStatus(204);
  });
}
