export const nomes = {
  entregas: 'Entregas',
  'nova-chamada': 'Nova chamada',
  empresas: 'Empresas',
  entregadores: 'Entregadores',
  bairros: 'Bairros e tarifas',
  financeiro: 'Financeiro',
  relatorios: 'Relatórios',
  caixa: 'Caixa diário',
  usuarios: 'Usuários',
  resumo: 'Resumo',
  tarifas: 'Minhas tarifas',
  conta: 'Minha empresa',
  ajuda: 'Ajuda',
};

// "Entregas" muda de nome conforme o perfil de quem está usando.
const rotuloEntregas = { REMETENTE: 'Minhas chamadas', ENTREGADOR: 'Minhas corridas' };
export const nomePagina = (pagina, usuario) =>
  pagina === 'entregas' ? (rotuloEntregas[usuario.tp_usr] ?? nomes.entregas) : nomes[pagina];
