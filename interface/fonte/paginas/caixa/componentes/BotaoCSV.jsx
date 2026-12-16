import { Download } from 'lucide-react';
import { baixarCSV } from '../../../utilitarios/exportar-csv.js';

export function BotaoCSV({ nome, cabecalho, linhas }) {
  return (
    <button
      className="btn"
      disabled={!linhas.length}
      onClick={() => baixarCSV(nome, [cabecalho, ...linhas])}
    >
      <Download size={16} />
      Exportar CSV
    </button>
  );
}
