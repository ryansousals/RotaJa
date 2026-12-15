import { useState } from 'react';
import { api } from '../../../servicos/cliente-api.js';
import { data, reais } from '../../../utilitarios/formatacao.js';
import { Modal } from '../../../componentes/Modal.jsx';
import { Resumo } from '../componentes/ResumoConferencia.jsx';
import { nomes } from '../configuracao-conferencia.js';
import { cents } from '../utilitarios/centavos.js';
import { sistemaDoCaixa } from '../utilitarios/sistema.js';
export function Fechar({ previa: p, sair, pronto }) {
  const [informado, definirInformado] = useState({
      dinheiro: '0',
      cartao: '0',
      vale: '0',
    }),
    [parcial] = useState(p.total_parcial ?? '0'),
    [obs, definirObs] = useState(''),
    [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  const abertura = (cents(p.ab.vlr_ab) + cents(p.troco)) / 100,
    sistema = sistemaDoCaixa(p.sistema, abertura),
    ti = Object.values(informado).reduce((s, v) => s + cents(v), 0),
    esperado = cents(sistema.total) - cents(parcial);
  return (
    <Modal
      largo
      titulo="Fechamento diário"
      subtitulo={p.ab.entregador.usuario.nom_usr}
      fechar={() => {
        if (!ocupado) sair();
      }}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          definirOcupado(true);
          definirErro('');
          try {
            await api(`/caixa-diario/${p.ab.id_ab}/fechar`, {
              dt_fim: p.dt_fim,
              informado,
              parcial,
              observacoes: obs,
            });
            pronto();
          } catch (e) {
            definirErro(e.message);
          } finally {
            definirOcupado(false);
          }
        }}
      >
        <p>
          Conferência de {data(p.ab.dt_ab)} até {data(p.dt_fim)} · {p.resumo.qtd_peds} entregas
        </p>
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
                  <input
                    aria-label={nomes[k] + ' informado'}
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={informado[k]}
                    onChange={(e) =>
                      definirInformado({
                        ...informado,
                        [k]: e.target.value,
                      })
                    }
                  />
                </label>
              </div>
            </section>
          ))}
          <label className="campo">
            <span>Fechamento parcial registrado</span>
            <input readOnly value={reais(parcial)} />
          </label>
        </div>
        <label className="campo">
          <span>Observações</span>
          <textarea
            rows={3}
            maxLength={4000}
            value={obs}
            onChange={(e) => definirObs(e.target.value)}
            placeholder="Obrigatório quando houver diferença."
          />
        </label>
        <h3>Totais registrados</h3>
        <Resumo
          c={{
            total_sistema: sistema.total,
            total_informado: (ti / 100).toFixed(2),
            parcial,
            abertura,
            total_esperado: (esperado / 100).toFixed(2),
            diferenca: ((ti - esperado) / 100).toFixed(2),
          }}
          ganho={p.resumo.vlr_tot_ganho}
        />
        <p className="nota-relatorio">
          Sistema = troco (fundo e entregas de troco) + tudo que os clientes pagaram. Esperado =
          sistema − parcial. Informado = dinheiro + cartão + vales.
        </p>
        {erro && (
          <p className="aviso erro" role="alert">
            {erro}
          </p>
        )}
        <div className="form-rodape">
          <button className="btn" type="button" onClick={sair} disabled={ocupado}>
            Sair
          </button>
          <button className="btn primario" disabled={ocupado}>
            {ocupado ? 'Salvando…' : 'Salvar fechamento'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
