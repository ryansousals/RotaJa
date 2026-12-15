export const reais = (v) =>
  Number(v ?? 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
export const data = (v) =>
  new Date(v).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
export const porcentagem = (v) => Number(v ?? 0).toLocaleString('pt-BR') + '%';
