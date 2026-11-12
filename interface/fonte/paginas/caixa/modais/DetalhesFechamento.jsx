import { Modal } from '../../../componentes/Modal.jsx';
import { data } from '../../../utilitarios/formatacao.js';
import { Resumo } from '../componentes/ResumoConferencia.jsx';
export function DetalhesFechamento({ detalhe, definirDetalhe }) {
  return (
    <Modal
      titulo="Detalhes do fechamento"
      subtitulo={detalhe.entregador.usuario.nom_usr}
      fechar={() => definirDetalhe(null)}
    >
      <p>
        {data(detalhe.dt_ini)} até {data(detalhe.dt_fim)}
      </p>
      {detalhe.conferencia ? (
        <>
          <Resumo c={detalhe.conferencia} ganho={detalhe.vlr_tot_ganho} />
          <p>{detalhe.conferencia.observacoes}</p>
        </>
      ) : (
        <p>Fechamento anterior à conferência detalhada.</p>
      )}
    </Modal>
  );
}
