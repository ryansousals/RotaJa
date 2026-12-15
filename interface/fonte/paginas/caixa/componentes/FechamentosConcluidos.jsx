import { useState } from 'react';
import { Eye } from 'lucide-react';
import { reais } from '../../../utilitarios/formatacao.js';
import { cents } from '../utilitarios/centavos.js';
import { cartaoDe, sistemaDoCaixa } from '../utilitarios/sistema.js';

const formas = [
  ['Dinheiro', 'verde', (v) => v.dinheiro],
  ['Cartão', 'azul', cartaoDe],
  ['Vale', 'ambar', (v) => v.vale],
];

export function FechamentosConcluidos({ caixas, detalhe }) {
  const [operador, definirOperador] = useState('');
  const operadores = new Map(
    caixas.filter((c) => c.validador).map((c) => [c.id_usr_val, c.validador.nom_usr]),
  );
  // Ao trocar a data, um operador sem fechamentos no dia deixa de filtrar.
  const filtro = operadores.has(operador) ? operador : '';
  const lista = caixas.filter((c) => !filtro || c.id_usr_val === filtro);
  const total = (ler) =>
    lista.reduce((s, c) => s + cents(ler(c.conferencia?.informado ?? {})), 0) / 100;
  const valor = (v) => (v == null ? '—' : reais(v));
  return (
    <>
      <div className="periodo-bar">
        <label>
          Operador
          <select
            aria-label="Filtrar operador"
            value={filtro}
            onChange={(e) => definirOperador(e.target.value)}
          >
            <option value="">Todos os operadores</option>
            {[...operadores].map(([id, nome]) => (
              <option key={id} value={id}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        <div className="acoes" role="group" aria-label="Totais informados">
          {formas.map(([nome, cor, ler]) => (
            <span className={'badge ' + cor} key={nome}>
              {nome}: {reais(total(ler))}
            </span>
          ))}
        </div>
      </div>
      <div className="tabela-scroll">
        <table>
          <thead>
            <tr>
              {[
                'Entregador',
                'Total sistema',
                'Total informado',
                'Fech. parcial',
                'Diferença',
                'Responsável',
                'Opções',
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lista.map((c) => (
              <tr key={c.id_cx}>
                <td>
                  <strong>{c.entregador.usuario.nom_usr}</strong>
                </td>
                <td>
                  {valor(
                    c.conferencia &&
                      sistemaDoCaixa(c.conferencia.sistema, c.conferencia.abertura).total,
                  )}
                </td>
                <td>{valor(c.conferencia?.total_informado)}</td>
                <td>{valor(c.conferencia?.parcial)}</td>
                <td className={Number(c.conferencia?.diferenca) < 0 ? 'valor-negativo' : ''}>
                  {valor(c.conferencia?.diferenca)}
                </td>
                <td>{c.validador?.nom_usr ?? '—'}</td>
                <td>
                  <button
                    className="btn compacto"
                    aria-label={`Ver fechamento de ${c.entregador.usuario.nom_usr}`}
                    title="Ver detalhes"
                    onClick={() => detalhe(c)}
                  >
                    <Eye size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!lista.length && <p className="aviso">Nenhum fechamento concluído nesta data.</p>}
    </>
  );
}
