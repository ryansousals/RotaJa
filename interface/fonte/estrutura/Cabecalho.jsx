import { ChevronRight, LogOut, Menu } from 'lucide-react';
import { nomes } from '../aplicacao/navegacao.js';
export function Cabecalho({ atual, definirMenu, online, usuario, saindo, sair }) {
  return (
    <header className="topbar">
      <div className="breadcrumb">
        <button
          className="icone hamburguer"
          aria-label="Abrir menu"
          onClick={() => definirMenu(true)}
        >
          <Menu size={22} />
        </button>
        <span>Workspace</span>
        <ChevronRight size={14} />
        <strong>{nomes[atual]}</strong>
      </div>
      <div className="topbar-direita">
        <span className={`conexao ${online ? '' : 'offline'}`}>
          <i />
          {online ? 'Tempo real conectado' : 'Reconectando…'}
        </span>
        <span className="data-topo">
          {new Date().toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
        <span className="avatar pequeno">{usuario.nom_usr[0]}</span>
        <span className="nome-topo">{usuario.nom_usr}</span>
        <button
          className="btn compacto"
          aria-label="Sair pelo topo"
          disabled={saindo}
          onClick={sair}
        >
          <LogOut size={16} />
          {saindo ? 'Saindo…' : 'Sair'}
        </button>
      </div>
    </header>
  );
}
