// Fachada de compatibilidade para os módulos existentes e integrações.
export { banco } from './banco/cliente.js';
export { novoPedido } from './validacoes/novo-pedido.js';
export { transacao } from './banco/transacao.js';
export { criarPedido } from './pedidos/criar-pedido.js';
export { despachar } from './pedidos/despachar-pedido.js';
export { mudarStatus } from './pedidos/atualizar-status.js';
export { fecharCaixa } from './caixa/fechar-periodo.js';
