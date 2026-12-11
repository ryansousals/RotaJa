import { z } from 'zod';
import { Falha, operador } from '../base/regras.js';
import { banco } from '../base/banco.js';
import { despachar } from './despachar.js';
export function registrarTempoReal(
  io,
  { redis, autenticar, chaveSessao, tokenRequisicao, publicar },
) {
  io.use(async (socket, proximo) => {
    try {
      const token = socket.handshake.auth.token ?? tokenRequisicao(socket.request);
      socket.data.ator = await autenticar(token);
      socket.data.token = token;
      proximo();
    } catch {
      proximo(new Error('Sessão inválida'));
    }
  });
  io.on('connection', (socket) => {
    const a = socket.data.ator;
    socket.join(`sessao:${chaveSessao(socket.data.token)}`);
    socket.join(`usr:${a.id_usr}`);
    if (a.tp_usr === 'REMETENTE') socket.join('empresas');
    if (operador(a.tp_usr)) socket.join('operacao');
    const expirar = setTimeout(() => socket.disconnect(true), 3600_000);
    socket.on('disconnect', () => clearTimeout(expirar));
    socket.on('pedido:despachar', async (dados, ack) => {
      if (typeof ack !== 'function') return;
      try {
        const atual = await autenticar(socket.data.token);
        const r = await despachar(atual, dados);
        publicar(r.pedido);
        io.to(`usr:${r.id_usr_ent}`).emit('chamado:atribuido', {
          id_ped: r.pedido.id_ped,
        });
        ack({
          ok: true,
          pedido: r.pedido,
        });
      } catch (e) {
        ack({
          ok: false,
          mensagem: e instanceof Falha ? e.message : 'Não foi possível despachar',
        });
      }
    });
    socket.on('gps:atualizar', async (dados) => {
      try {
        const atual = await autenticar(socket.data.token);
        if (atual.tp_usr !== 'ENTREGADOR') return;
        const d = z
          .object({
            id_ped: z.string().uuid(),
            lat: z.number().min(-90).max(90),
            lng: z.number().min(-180).max(180),
            dt: z.string().datetime(),
          })
          .parse(dados);
        if (Math.abs(Date.now() - Date.parse(d.dt)) > 60_000) return;
        if (!(await redis.set(`gps:limite:${atual.id_usr}`, '1', 'EX', 5, 'NX'))) return;
        const p = await banco.ped_pedidos.findFirst({
          where: {
            id_ped: d.id_ped,
            entregador: {
              id_usr: atual.id_usr,
            },
            st_ped: {
              in: ['ACEITO', 'EM_COLETA', 'NO_LOCAL', 'EM_ENTREGA', 'EM_RETORNO'],
            },
          },
        });
        if (!p) return;
        await redis.set(`gps:${p.id_ped}`, JSON.stringify(d), 'EX', 120);
        io.to('operacao').to(`usr:${p.id_usr}`).emit('gps:posicao', d);
      } catch {
        /* Pacotes inválidos são descartados sem expor dados internos. */
      }
    });
  });
}
