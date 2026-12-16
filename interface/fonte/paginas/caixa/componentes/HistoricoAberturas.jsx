import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { api } from '../../../servicos/cliente-api.js';
import { data, reais } from '../../../utilitarios/formatacao.js';
import { hojeRel } from '../../../utilitarios/periodo-relatorio.js';
import { BotaoCSV } from './BotaoCSV.jsx';
import { Periodo } from './Periodo.jsx';

export function HistoricoAberturas({ idEnt, revisao, ver }) {
  const [periodo, definirPeriodo] = useState({ inicio: hojeRel(), fim: hojeRel() }),
    [lista, definirLista] = useState(null),
    [erro, definirErro] = useState('');
  useEffect(() => {
    let ativo = true;
    definirLista(null);
    definirErro('');
    api(
      '/caixa-registro/aberturas?' +
        new URLSearchParams({ ...periodo, ...(idEnt ? { id_ent: idEnt } : {}) }),
    )
      .then((l) => ativo && definirLista(l))
      .catch((e) => ativo && definirErro(e.message));
    return () => {
      ativo = false;
    };
  }, [periodo, idEnt, revisao]);
  const situacao = (a) => (a.id_cx ? 'Fechado' : 'Aberto');
  return (
    <>
      <div className="periodo-bar">
        <Periodo valor={periodo} mudar={definirPeriodo} />
        <BotaoCSV
          nome="historico-aberturas"
          cabecalho={[
            'Entregador',
            'Valor',
            'Bag',
            'Maquininha',
            'Situação',
            'Data',
            'Responsável',
          ]}
          linhas={(lista ?? []).map((a) => [
            a.entregador.usuario.nom_usr,
            reais(a.vlr_ab),
            a.num_bag,
            a.num_maq,
            situacao(a),
            data(a.dt_ab),
            a.autor.nom_usr,
          ])}
        />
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
              {['Entregador', 'Valor', 'Bag', 'Maquininha', 'Situação', 'Data', 'Opções'].map(
                (t) => (
                  <th key={t}>{t}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {lista?.map((a) => (
              <tr key={a.id_ab}>
                <td>
                  <strong>{a.entregador.usuario.nom_usr}</strong>
                </td>
                <td>{reais(a.vlr_ab)}</td>
                <td>{a.num_bag || '—'}</td>
                <td>{a.num_maq || '—'}</td>
                <td>
                  <span className={'badge ' + (a.id_cx ? '' : 'verde')}>{situacao(a)}</span>
                </td>
                <td>{data(a.dt_ab)}</td>
                <td>
                  <button
                    className="btn compacto"
                    title="Ver abertura"
                    aria-label={`Ver abertura de ${a.entregador.usuario.nom_usr}`}
                    onClick={() => ver(a)}
                  >
                    <Eye size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {lista && !lista.length && <p className="aviso">Nenhuma abertura neste período.</p>}
    </>
  );
}
