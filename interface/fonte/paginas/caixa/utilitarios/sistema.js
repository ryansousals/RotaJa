import { cents } from './centavos.js';

// Fechamentos antigos podem ter Pix e online, que contam como cartão.
export const cartaoDe = (v) => (cents(v.cartao) + cents(v.pix) + cents(v.online)) / 100;

// Tudo que passou pelo entregador: troco recebido + pagamentos dos clientes.
export function sistemaDoCaixa(sistema, abertura) {
  const dinheiro = (cents(sistema.dinheiro) + cents(abertura)) / 100,
    cartao = cartaoDe(sistema);
  return { dinheiro, cartao, total: (cents(dinheiro) + cents(cartao)) / 100 };
}
