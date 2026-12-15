import { Trash2 } from 'lucide-react';
import { data, reais } from '../../../utilitarios/formatacao.js';

// Sem `excluir`, a lista é somente leitura.
export function ListaVales({ vales, excluir, ocupado }) {
  if (!vales.length) return <small>Nenhum vale lançado neste caixa.</small>;
  return (
    <ul className="lista-vales">
      {vales.map((v) => (
        <li key={v.id_val}>
          <span>
            {v.obs_val || 'Vale'}
            <small>{data(v.dt_val)}</small>
          </span>
          <strong>{reais(v.vlr_val)}</strong>
          {excluir && (
            <button
              type="button"
              className="icone"
              title="Excluir vale"
              aria-label={`Excluir vale de ${reais(v.vlr_val)}`}
              disabled={ocupado}
              onClick={() => void excluir(v)}
            >
              <Trash2 size={16} />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
