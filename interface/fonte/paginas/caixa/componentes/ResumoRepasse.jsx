import { reais } from '../../../utilitarios/formatacao.js';
import { cents } from '../utilitarios/centavos.js';
import { cartaoDe } from '../utilitarios/sistema.js';
import { ListaVales } from './ListaVales.jsx';

// Líquido = dinheiro + cartão + troco − parciais − vales.
// O saldo em dinheiro vem calculado do servidor; aqui entra só a parte do cartão.
export function ResumoRepasse({ recebido, troco, ganho, parcial, vales, saldoDinheiro }) {
  const cartao = cartaoDe(recebido),
    cartaoParcial = cartaoDe(parcial),
    totalVales = vales.reduce((s, v) => s + cents(v.vlr_val), 0) / 100,
    liquido = (cents(saldoDinheiro) + cents(cartao) - cents(cartaoParcial)) / 100;
  return (
    <section className="resumo-repasse" aria-label="Resumo do repasse">
      <dl>
        {[
          ['Recebido em dinheiro', recebido.dinheiro],
          ['Recebido em cartão', cartao],
          ['Total bruto recebido', (cents(recebido.dinheiro) + cents(cartao)) / 100],
          ['(+) Troco e valor da abertura', troco],
          ['(−) Parciais já entregues', (cents(parcial.dinheiro) + cents(cartaoParcial)) / 100],
          ['(−) Total de vales lançados', totalVales],
        ].map(([titulo, v]) => (
          <div key={titulo}>
            <dt>{titulo}</dt>
            <dd>{reais(v)}</dd>
          </div>
        ))}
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
