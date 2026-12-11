import { banco } from '../base/banco.js';
export function criarPublicador(io) {
  function publicar(p) {
    // Apenas metadados: dados pessoais são consultados via HTTP com autorização atual.
    io.to('operacao').to(`usr:${p.id_usr}`).emit('pedido:atualizado', {
      id_ped: p.id_ped,
      versao: p.versao,
      st_ped: p.st_ped,
    });
    banco.ped_pedidos
      .findUnique({
        where: {
          id_ped: p.id_ped,
        },
        select: {
          entregador: {
            select: {
              id_usr: true,
            },
          },
        },
      })
      .then((r) => {
        if (r?.entregador)
          io.to(`usr:${r.entregador.id_usr}`).emit('pedido:atualizado', {
            id_ped: p.id_ped,
          });
      })
      .catch(() => console.error('Falha ao notificar entregador'));
  }
  return publicar;
}
