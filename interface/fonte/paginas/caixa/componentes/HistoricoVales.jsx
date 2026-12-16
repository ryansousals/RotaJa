import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../../../servicos/cliente-api.js';
import { data, reais } from '../../../utilitarios/formatacao.js';
import { hojeRel } from '../../../utilitarios/periodo-relatorio.js';
import { CriarValeAvulso } from '../formularios/FormularioValeAvulso.jsx';
import { cents } from '../utilitarios/centavos.js';
import { BotaoCSV } from './BotaoCSV.jsx';
import { Periodo } from './Periodo.jsx';

// Vale e falta descontam do repasse (negativos); crédito soma (positivo).
const valor = (v) => ((v.tp_val === 'CREDITO' ? 1 : -1) * cents(v.vlr_val)) / 100;

// Pendente entra no repasse do entregador; a baixa pode ser dada a qualquer momento.
export function HistoricoVales({ idEnt, op, entregadores, revisao }) {
  const [mostrar, definirMostrar] = useState('periodo'),
    [periodo, definirPeriodo] = useState({ inicio: hojeRel(), fim: hojeRel() }),
    [marcados, definirMarcados] = useState([]),
    [novo, definirNovo] = useState(false),
    [vales, definirVales] = useState(null),
    [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false),
    [rev, definirRev] = useState(0);
  useEffect(() => {
    let ativo = true;
    definirVales(null);
    definirMarcados([]);
    const q = new URLSearchParams({
      ...(mostrar === 'periodo' ? periodo : { pendentes: 'true' }),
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
  }, [mostrar, periodo, idEnt, rev, revisao]);
  async function baixar(ids, baixado) {
    definirOcupado(true);
    try {
      await api('/vales/baixa', { ids, baixado }, 'PATCH');
      definirRev((x) => x + 1);
    } catch (e) {
      definirErro(e.message);
    } finally {
      definirOcupado(false);
    }
  }
  const lista = vales ?? [],
    pendentes = lista.filter((v) => !v.dt_bx),
    marcar = (ids, sim) =>
      definirMarcados((m) => [...m.filter((x) => !ids.includes(x)), ...(sim ? ids : [])]),
    total = (l) => reais(l.reduce((s, v) => s + cents(valor(v)), 0) / 100);
  const situacao = (v) => (v.dt_bx ? 'Baixado' : 'Pendente'),
    avulso = (v) => (v.id_ab ? 'Não' : 'Sim');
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
            <option value="periodo">Do período</option>
            <option value="pendentes">Pendentes de todos os dias</option>
          </select>
        </label>
        {mostrar === 'periodo' && <Periodo valor={periodo} mudar={definirPeriodo} />}
        {op && (
          <button className="btn primario" onClick={() => definirNovo(true)}>
            <Plus size={16} />
            Criar vale avulso
          </button>
        )}
        <BotaoCSV
          nome="historico-vales"
          cabecalho={['Entregador', 'Data', 'Motivo', 'Valor', 'Avulso', 'Situação']}
          linhas={lista.map((v) => [
            v.entregador.usuario.nom_usr,
            data(v.dt_val),
            v.obs_val,
            reais(valor(v)),
            avulso(v),
            situacao(v),
          ])}
        />
      </div>
      <div className="periodo-bar">
        <div className="acoes">
          <span className="badge">Saldo: {total(lista)}</span>
          <span className="badge ambar">Pendente: {total(pendentes)}</span>
          {op && pendentes.length > 0 && (
            <button
              className="btn compacto"
              disabled={ocupado || !marcados.length}
              onClick={() => void baixar(marcados, true)}
            >
              Baixar selecionados ({marcados.length})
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
              {op && (
                <th>
                  <input
                    type="checkbox"
                    aria-label="Selecionar todos os pendentes"
                    disabled={!pendentes.length}
                    checked={!!pendentes.length && marcados.length === pendentes.length}
                    onChange={(e) =>
                      marcar(
                        pendentes.map((v) => v.id_val),
                        e.target.checked,
                      )
                    }
                  />
                </th>
              )}
              {[
                'Entregador',
                'Data',
                'Motivo',
                'Valor',
                'Avulso',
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
                {op && (
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Selecionar vale de ${v.entregador.usuario.nom_usr}`}
                      disabled={!!v.dt_bx}
                      checked={marcados.includes(v.id_val)}
                      onChange={(e) => marcar([v.id_val], e.target.checked)}
                    />
                  </td>
                )}
                <td>
                  <strong>{v.entregador.usuario.nom_usr}</strong>
                </td>
                <td>
                  {data(v.dt_val)}
                  <small className="celula-detalhe">por {v.autor.nom_usr}</small>
                </td>
                <td>{v.obs_val || '—'}</td>
                <td>
                  <strong className={valor(v) < 0 ? 'valor-negativo' : 'valor-positivo'}>
                    {reais(valor(v))}
                  </strong>
                </td>
                <td>{avulso(v)}</td>
                <td>
                  <span className={'badge ' + (v.dt_bx ? 'verde' : 'ambar')}>{situacao(v)}</span>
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
                      onClick={() => void baixar([v.id_val], !v.dt_bx)}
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
          {mostrar === 'periodo' ? 'Nenhum vale neste período.' : 'Nenhum vale pendente.'}
        </p>
      )}
      {novo && (
        <CriarValeAvulso
          entregadores={entregadores}
          sair={() => definirNovo(false)}
          pronto={() => {
            definirNovo(false);
            definirRev((x) => x + 1);
          }}
        />
      )}
    </>
  );
}
