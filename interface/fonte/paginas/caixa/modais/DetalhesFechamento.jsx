import { Modal } from '../../../componentes/Modal.jsx';
import { data, reais } from '../../../utilitarios/formatacao.js';
import { Resumo } from '../componentes/ResumoConferencia.jsx';
import { ResumoRepasse } from '../componentes/ResumoRepasse.jsx';
import { cents } from '../utilitarios/centavos.js';
import { cartaoDe, sistemaDoCaixa } from '../utilitarios/sistema.js';
import { nomes } from '../configuracao-conferencia.js';
export function DetalhesFechamento({ detalhe, definirDetalhe }) {
  const c = detalhe.conferencia,
    sistema = c && sistemaDoCaixa(c.sistema, c.abertura),
    informado = c && { ...c.informado, cartao: cartaoDe(c.informado) };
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
                      <input readOnly value={reais(sistema[k])} />
                    </label>
                  )}
                  <label className="campo">
                    <span>Informado</span>
                    <input readOnly value={reais(informado[k] ?? 0)} />
                  </label>
                </div>
              </section>
            ))}
          </div>
          <Resumo c={{ ...c, total_sistema: sistema.total }} ganho={detalhe.vlr_tot_ganho} />
          {c.vales && (
            <ResumoRepasse
              recebido={c.sistema}
              troco={c.abertura}
              ganho={detalhe.vlr_tot_ganho}
              parcial={c.parciais}
              vales={c.vales}
              saldoDinheiro={detalhe.vlr_saldo_rep_adm}
              informado={(cents(informado.dinheiro) + cents(informado.cartao)) / 100}
            />
          )}
          {c.observacoes && <p>{c.observacoes}</p>}
        </>
      ) : (
        <p>Fechamento anterior à conferência detalhada.</p>
      )}
    </Modal>
  );
}
