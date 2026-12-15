import { reais } from '../../../utilitarios/formatacao.js';
import { nomes } from '../configuracao-registro.js';
export function ResumoGeral({ g }) {
  return (
    <>
      <div className="totais-caixa">
        {[
          ['Recebido nas corridas', g.total_recebido],
          ['Fundo inicial liberado', g.fundo_inicial],
          ['Troco líquido', g.troco],
          ['Parciais registrados', g.total_parcial],
          ['Vales lançados', g.total_vales],
          ['Dinheiro após parciais (antes do acerto final)', g.dinheiro_a_conferir],
          ['Ganhos dos entregadores', g.ganhos],
        ].map(([n, v]) => (
          <div key={n}>
            <small>{n}</small>
            <strong>{reais(v)}</strong>
          </div>
        ))}
      </div>
      <div className="totais-caixa">
        {Object.entries(nomes).map(([k, n]) => (
          <div key={k}>
            <small>{n}</small>
            <strong>{reais(g.recebimentos[k])}</strong>
          </div>
        ))}
      </div>
      <p className="aviso">
        {g.qtd_entregas} entregas · {g.aberturas_pendentes} aberturas pendentes ·{' '}
        {g.caixas_pendentes} aguardando acerto · {g.caixas_quitados} quitados
      </p>
    </>
  );
}
