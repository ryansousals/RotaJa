import { Bike, Building2, MapPinned, Users } from 'lucide-react';
export const config = {
  empresas: {
    titulo: 'Empresas parceiras',
    descricao: 'Gerencie as lojas que fazem parte da sua operação.',
    singular: 'empresa',
    icone: Building2,
  },
  entregadores: {
    titulo: 'Entregadores',
    descricao: 'Sua equipe na rua, conectada à central.',
    singular: 'entregador',
    icone: Bike,
  },
  bairros: {
    titulo: 'Bairros e tarifas',
    descricao: 'Defina as áreas atendidas e os valores de cada entrega.',
    singular: 'bairro',
    icone: MapPinned,
  },
  usuarios: {
    titulo: 'Usuários e acessos',
    descricao: 'Controle quem pode acessar a plataforma e seus perfis.',
    singular: 'usuário',
    icone: Users,
  },
};
export const perfil = {
  ADMINISTRADOR: 'Administrador',
  OPERADOR: 'Operador',
  REMETENTE: 'Cliente / Remetente',
  ENTREGADOR: 'Entregador',
};
