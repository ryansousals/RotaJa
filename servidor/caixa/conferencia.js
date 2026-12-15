import { Prisma } from '@prisma/client';
const d = (v = 0) => new Prisma.Decimal(v);
// Sistema = troco (abertura) + tudo que os clientes pagaram, sem descontar ganhos.
// Informado = dinheiro + cartão + vales. Esperado = sistema − parcial.
export function conferirCaixa(sistema, informado, abertura, parcial) {
  const totalSistema = d(sistema.dinheiro).plus(sistema.cartao).plus(abertura);
  const totalInformado = d(informado.dinheiro).plus(informado.cartao).plus(informado.vale);
  const esperado = totalSistema.minus(parcial);
  return {
    total_sistema: totalSistema.toFixed(2),
    total_informado: totalInformado.toFixed(2),
    total_esperado: esperado.toFixed(2),
    diferenca: totalInformado.minus(esperado).toFixed(2),
  };
}
