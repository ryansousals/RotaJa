import { Modal } from '../../../componentes/Modal.jsx';
import { status } from '../../../dominio/status-pedido.js';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { api } from '../../../servicos/cliente-api.js';
import { reais } from '../../../utilitarios/formatacao.js';
import { Selecao } from '../../../componentes/Selecao.jsx';
export function ConfirmarEtapa({
  mudanca,
  definirMudanca,
  ocupado,
  erro,
  definirOcupado,
  definirErro,
  p,
  definirP,
  atualizar,
  avisar,
}) {
  return (
    <Modal
      titulo={mudanca === 'CANCELADO' ? 'Cancelar este pedido?' : status[mudanca]}
      subtitulo={
        mudanca === 'CANCELADO'
          ? 'O cancelamento será registrado no histórico.'
          : 'Confirme a próxima etapa da corrida.'
      }
      fechar={() => definirMudanca(null)}
    >
      <Formulario
        ocupado={ocupado}
        erro={erro}
        rotulo={mudanca === 'CANCELADO' ? 'Confirmar cancelamento' : 'Confirmar etapa'}
        enviar={async (d) => {
          definirOcupado(true);
          definirErro('');
          try {
            const atualizado = await api('/pedidos/status', {
              id_ped: p.id_ped,
              versao: p.versao,
              st_ped: mudanca,
              ...(d.tp_rec
                ? {
                    tp_rec: d.tp_rec,
                  }
                : {}),
            });
            definirP((anterior) => ({
              ...anterior,
              ...atualizado,
            }));
            definirMudanca(null);
            atualizar();
            avisar('Status atualizado com sucesso.');
          } catch (e) {
            definirErro(e.message);
            atualizar();
          } finally {
            definirOcupado(false);
          }
        }}
      >
        {mudanca === 'CONCLUIDO' && p.st_ret && (
          <p className="aviso">
            Confirme que a entrega e o retorno foram realizados antes de finalizar.
          </p>
        )}
        {mudanca === 'CONCLUIDO' && p.st_pag === 'A_RECEBER' ? (
          <>
            <div className="aviso">
              Confirme o recebimento de <strong>{reais(p.vlr_cobrar)}</strong> antes de concluir.
            </div>
            <Selecao titulo="Como foi recebido?" nome="tp_rec" valor={p.tp_pag_prev ?? ''}>
              <option value="" disabled>
                Selecione a forma de recebimento
              </option>
              <option value="DINHEIRO">Dinheiro com o entregador</option>
              <option value="PIX_LOJA">PIX direto para a loja</option>
              <option value="CARTAO_LOJA">Cartão direto para a loja</option>
              <option value="ONLINE_LOJA">Pagamento online direto para a loja</option>
            </Selecao>
          </>
        ) : (
          <p className="form-linha">
            Pedido #{p.num_ped} · {p.nom_dest}
          </p>
        )}
      </Formulario>
    </Modal>
  );
}
