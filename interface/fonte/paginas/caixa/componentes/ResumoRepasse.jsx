import { reais } from '../../../utilitarios/formatacao.js';
import { cents } from '../utilitarios/centavos.js';
import { cartaoDe } from '../utilitarios/sistema.js';
import { ListaVales } from './ListaVales.jsx';

// Líquido = dinheiro + cartão + troco − parciais − vales.
// O saldo em dinheiro vem calculado do servidor; aqui entra só a parte do cartão.
// Durante o fechamento, `informado` (dinheiro + cartão digitados) diminui o valor até zerar.
export function ResumoRepasse({
  recebido,
  troco,
  ganho,
  parcial,
  vales,
  saldoDinheiro,
  informado = 0,
}) {
  const cartao = cartaoDe(recebido),
    cartaoParcial = cartaoDe(parcial),
    totalVales = vales.reduce((s, v) => s + cents(v.vlr_val), 0) / 100,
    liquido = cents(saldoDinheiro) + cents(cartao) - cents(cartaoParcial),
    resta = liquido - cents(informado);
  const titulo = !cents(informado)
    ? 'Valor líquido a repassar'
    : resta > 0
      ? 'Falta repassar'
      : resta < 0
        ? 'Valor a mais'
        : 'Tudo conferido';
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
          ...(cents(informado)
            ? [
                ['Valor líquido a repassar', liquido / 100],
                ['(−) Informado em dinheiro e cartão', informado],
              ]
            : []),
        ].map(([titulo, v]) => (
          <div key={titulo}>
            <dt>{titulo}</dt>
            <dd>{reais(v)}</dd>
          </div>
        ))}
      </dl>
      {vales.length > 0 && <ListaVales vales={vales} />}
      <p aria-live="polite">
        <span>{titulo}</span>
        <strong data-testid="liquido">{reais(Math.abs(resta) / 100)}</strong>
      </p>
      <small>
        O ganho de {reais(ganho)} não sai do caixa: é pago no repasse, com o desconto dos vales
        pendentes.
      </small>
    </section>
  );
}
