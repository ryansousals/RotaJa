import { reais } from '../../../utilitarios/formatacao.js';
import { cents } from '../utilitarios/centavos.js';
import { ListaVales } from './ListaVales.jsx';

// Líquido = dinheiro recebido + troco − parciais − vales. O total vem calculado do servidor.
export function ResumoRepasse({ recebido, troco, ganho, parcial, vales, liquido }) {
  const totalVales = vales.reduce((s, v) => s + cents(v.vlr_val), 0) / 100;
  return (
    <section className="resumo-repasse" aria-label="Resumo do repasse">
      <dl>
        <dt>Total bruto recebido em dinheiro</dt>
        <dd>{reais(recebido)}</dd>
        {[
          ['(+) Troco e valor da abertura', troco],
          ['(−) Parciais já entregues', parcial],
        ]
          .filter(([, v]) => cents(v))
          .map(([titulo, v]) => (
            <div key={titulo}>
              <dt>{titulo}</dt>
              <dd>{reais(v)}</dd>
            </div>
          ))}
        <dt>(−) Total de vales lançados</dt>
        <dd>{reais(totalVales)}</dd>
      </dl>
      {vales.length > 0 && <ListaVales vales={vales} />}
      <p>
        <span>Valor líquido a repassar</span>
        <strong data-testid="liquido">{reais(liquido)}</strong>
      </p>
      <small>
        O ganho de {reais(ganho)} não sai do caixa: é pago no repasse, com o desconto dos vales
        pendentes.
      </small>
    </section>
  );
}
