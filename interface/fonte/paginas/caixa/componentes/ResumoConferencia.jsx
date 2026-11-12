import { reais } from '../../../utilitarios/formatacao.js';
export function Resumo({ c, ganho }) {
  return (
    <div className="totais-caixa">
      {[
        ['Total no sistema', c.total_sistema],
        ['Total informado', c.total_informado],
        ['Fechamento parcial', c.parcial],
        ['Valor da abertura', c.abertura],
        ['Total em entregas (ganhos)', ganho],
        ['Total esperado', c.total_esperado],
        ['Diferença de caixa', c.diferenca],
      ].map(([n, v]) => (
        <div key={n}>
          <small>{n}</small>
          <strong className={n === 'Diferença de caixa' && Number(v) < 0 ? 'valor-negativo' : ''}>
            {reais(v)}
          </strong>
        </div>
      ))}
    </div>
  );
}
