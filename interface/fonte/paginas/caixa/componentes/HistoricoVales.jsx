import { useEffect, useState } from 'react';
import { api } from '../../../servicos/cliente-api.js';
import { data, reais } from '../../../utilitarios/formatacao.js';
import { cents } from '../utilitarios/centavos.js';

// Vale pendente desconta do repasse do entregador; a baixa pode ser dada a qualquer momento.
export function HistoricoVales({ dia, idEnt, op, revisao }) {
  const [mostrar, definirMostrar] = useState('dia'),
    [vales, definirVales] = useState(null),
    [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false),
    [rev, definirRev] = useState(0);
  useEffect(() => {
    let ativo = true;
    definirVales(null);
    const q = new URLSearchParams({
      ...(mostrar === 'dia' ? { dia } : { pendentes: 'true' }),
      ...(idEnt ? { id_ent: idEnt } : {}),
    });
    api('/vales?' + q)
      .then((r) => {
        if (!ativo) return;
        definirVales(r.vales);
        definirErro('');
      })
      .catch((e) => {
        if (ativo) definirErro(e.message);
      });
    return () => {
      ativo = false;
    };
  }, [mostrar, dia, idEnt, rev, revisao]);
  async function baixar(lista, baixado) {
    definirOcupado(true);
    try {
      await api('/vales/baixa', { ids: lista.map((v) => v.id_val), baixado }, 'PATCH');
      definirRev((x) => x + 1);
    } catch (e) {
      definirErro(e.message);
    } finally {
      definirOcupado(false);
    }
  }
  const lista = vales ?? [],
    pendentes = lista.filter((v) => !v.dt_bx),
    total = (l) => reais(l.reduce((s, v) => s + cents(v.vlr_val), 0) / 100);
  return (
    <>
      <div className="periodo-bar">
        <label>
          Mostrar
          <select
            aria-label="Mostrar vales"
            value={mostrar}
            onChange={(e) => definirMostrar(e.target.value)}
          >
            <option value="dia">Lançados no dia</option>
            <option value="pendentes">Pendentes de todos os dias</option>
          </select>
        </label>
        <div className="acoes">
          <span className="badge">Total: {total(lista)}</span>
          <span className="badge ambar">Pendente: {total(pendentes)}</span>
          {op && pendentes.length > 1 && (
            <button
              className="btn compacto"
              disabled={ocupado}
              onClick={() => void baixar(pendentes, true)}
            >
              Dar baixa nos {pendentes.length} pendentes
            </button>
          )}
        </div>
      </div>
      {erro && (
        <p className="aviso erro" role="alert">
          {erro}
        </p>
      )}
      <div className="tabela-scroll">
        <table>
          <thead>
            <tr>
              {[
                'Entregador',
                'Lançado em',
                'Motivo',
                'Valor',
                'Situação',
                ...(op ? ['Ações'] : []),
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lista.map((v) => (
              <tr key={v.id_val}>
                <td>
                  <strong>{v.entregador.usuario.nom_usr}</strong>
                </td>
                <td>
                  {data(v.dt_val)}
                  <small className="celula-detalhe">por {v.autor.nom_usr}</small>
                </td>
                <td>{v.obs_val || '—'}</td>
                <td>
                  <strong>{reais(v.vlr_val)}</strong>
                </td>
                <td>
                  <span className={'badge ' + (v.dt_bx ? 'verde' : 'ambar')}>
                    {v.dt_bx ? 'Baixado' : 'Pendente'}
                  </span>
                  {v.dt_bx && (
                    <small className="celula-detalhe">
                      {data(v.dt_bx)} por {v.baixador.nom_usr}
                    </small>
                  )}
                </td>
                {op && (
                  <td>
                    <button
                      className="btn compacto"
                      disabled={ocupado}
                      onClick={() => void baixar([v], !v.dt_bx)}
                    >
                      {v.dt_bx ? 'Reabrir' : 'Dar baixa'}
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {vales && !lista.length && (
        <p className="aviso">
          {mostrar === 'dia' ? 'Nenhum vale lançado nesta data.' : 'Nenhum vale pendente.'}
        </p>
      )}
    </>
  );
}
