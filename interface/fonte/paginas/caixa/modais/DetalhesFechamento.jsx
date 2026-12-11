import { Modal } from '../../../componentes/Modal.jsx';
import { data, reais } from '../../../utilitarios/formatacao.js';
import { Resumo } from '../componentes/ResumoConferencia.jsx';
import { nomes } from '../configuracao-conferencia.js';
export function DetalhesFechamento({ detalhe, definirDetalhe }) {
  const c = detalhe.conferencia;
  return (
    <Modal
      titulo="Detalhes do fechamento"
      subtitulo={detalhe.entregador.usuario.nom_usr}
      fechar={() => definirDetalhe(null)}
    >
      <p>
        {data(detalhe.dt_ini)} até {data(detalhe.dt_fim)}
      </p>
      {c ? (
        <>
          <div className="conferencia-grid">
            {Object.keys(nomes).map((k) => (
              <section className={'conferencia-forma ' + k} key={k}>
                <h3>{nomes[k]}</h3>
                <div>
                  {k !== 'vale' && (
                    <label className="campo">
                      <span>No sistema</span>
                      <input readOnly value={reais(c.sistema[k])} />
                    </label>
                  )}
                  <label className="campo">
                    <span>Informado</span>
                    <input readOnly value={reais(c.informado[k] ?? 0)} />
                  </label>
                </div>
              </section>
            ))}
          </div>
          <Resumo c={c} ganho={detalhe.vlr_tot_ganho} />
          {c.observacoes && <p>{c.observacoes}</p>}
        </>
      ) : (
        <p>Fechamento anterior à conferência detalhada.</p>
      )}
    </Modal>
  );
}
