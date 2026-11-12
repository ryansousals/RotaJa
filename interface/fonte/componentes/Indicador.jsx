import { status } from '../dominio/status-pedido.js';
export function Indicador({ valor }) {
  const classe = ['CONCLUIDO', 'QUITADO', 'PAGO', 'RECEBIDO'].includes(valor)
    ? 'verde'
    : ['CANCELADO', 'A_RECEBER', 'PENDENTE'].includes(valor)
      ? 'vermelho'
      : ['PRONTO', 'AGUARDANDO_VALIDACAO'].includes(valor)
        ? 'ambar'
        : 'azul';
  const nomes = {
    PAGO: 'Pago',
    RECEBIDO: 'Recebido',
    A_RECEBER: 'A receber',
    PENDENTE: 'Pendente',
    AGUARDANDO_VALIDACAO: 'Aguardando validação',
    QUITADO: 'Quitado',
  };
  return (
    <span className={`badge ${classe}`}>
      <i />
      {nomes[valor] ?? status[valor] ?? valor.replaceAll('_', ' ').toLowerCase()}
    </span>
  );
}
