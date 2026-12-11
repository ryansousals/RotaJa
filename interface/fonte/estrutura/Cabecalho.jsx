import { Menu } from 'lucide-react';
import { nomePagina } from '../aplicacao/navegacao.js';

// Barra superior exibida apenas em telas pequenas, onde o menu fica recolhido.
export function Cabecalho({ atual, usuario, definirMenu }) {
  return (
    <header className="topo">
      <button className="icone" aria-label="Abrir menu" onClick={() => definirMenu(true)}>
        <Menu size={20} />
      </button>
      <strong>{nomePagina(atual, usuario)}</strong>
    </header>
  );
}
