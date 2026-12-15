import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../../../servicos/cliente-api.js';
import { data, reais } from '../../../utilitarios/formatacao.js';
import { Modal } from '../../../componentes/Modal.jsx';
import { Resumo } from '../componentes/ResumoConferencia.jsx';
import { ListaVales } from '../componentes/ListaVales.jsx';
import { ResumoRepasse } from '../componentes/ResumoRepasse.jsx';
import { nomes } from '../configuracao-registro.js';
import { LancarVale } from './FormularioVale.jsx';
import { cents } from '../utilitarios/centavos.js';
import { sistemaDoCaixa } from '../utilitarios/sistema.js';
export function Fechar({ previa, op, sair, pronto }) {
  const [p, definirPrevia] = useState(previa),
    [lancando, definirLancando] = useState(false),
    [informado, definirInformado] = useState({
      dinheiro: '0',
      cartao: '0',
    }),
    [obs, definirObs] = useState(''),
    [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  const parcial = p.total_parcial,
    abertura = (cents(p.ab.vlr_ab) + cents(p.troco)) / 100,
    sistema = sistemaDoCaixa(p.sistema, abertura),
    ti = Object.values(informado).reduce((s, v) => s + cents(v), cents(p.total_vales)),
    esperado = cents(sistema.total) - cents(parcial);
  // Busca a prévia de novo: os totais mudam e o que já foi digitado continua na tela.
  async function recarregar() {
    definirPrevia(await api(`/caixa-diario/${p.ab.id_ab}/previa`));
  }
  async function excluirVale(v) {
    definirOcupado(true);
    definirErro('');
    try {
      await api('/vales/' + v.id_val, undefined, 'DELETE');
      await recarregar();
    } catch (e) {
      definirErro(e.message);
    } finally {
      definirOcupado(false);
    }
  }
  return (
    <>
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
                informado: { ...informado, vale: p.total_vales },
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
                  <label className="campo">
                    <span>No sistema</span>
                    <input readOnly value={reais(sistema[k])} />
                  </label>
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
            <section className="conferencia-forma vale">
              <div>
                <h3>Vales: {reais(p.total_vales)}</h3>
                {op && (
                  <button
                    type="button"
                    className="btn compacto"
                    disabled={ocupado}
                    onClick={() => definirLancando(true)}
                  >
                    <Plus size={14} />
                    Lançar Vale
                  </button>
                )}
              </div>
              <ListaVales vales={p.vales} excluir={op && excluirVale} ocupado={ocupado} />
            </section>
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
          <ResumoRepasse
            aoFechar
            recebido={p.sistema}
            troco={abertura}
            ganho={p.resumo.vlr_tot_ganho}
            parcial={p.parcial}
            vales={p.vales}
            saldoDinheiro={p.resumo.vlr_saldo_rep_adm}
            informado={(cents(informado.dinheiro) + cents(informado.cartao)) / 100}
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
      {lancando && (
        <LancarVale
          abertura={p.ab}
          sair={() => definirLancando(false)}
          pronto={async () => {
            await recarregar();
            definirLancando(false);
          }}
        />
      )}
    </>
  );
}
