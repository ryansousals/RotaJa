import { CircleHelp, LogOut } from 'lucide-react';
import { nomes } from '../aplicacao/navegacao.js';
import { Marca } from '../componentes/Marca.jsx';

const perfis = {
  ADMINISTRADOR: 'Administrador',
  OPERADOR: 'Operador',
  REMETENTE: 'Empresa',
  ENTREGADOR: 'Entregador',
};

const rotuloEntregas = { REMETENTE: 'Minhas chamadas', ENTREGADOR: 'Minhas corridas' };

export function MenuLateral({ menu, usuario, nav, atual, definirMenu, online, saindo, sair }) {
  const fechar = () => definirMenu(false);
  return (
    <aside className={`menu ${menu ? 'aberto' : ''}`}>
      <a href="#entregas" className="menu-marca" onClick={fechar}>
        <Marca />
      </a>
      <nav>
        {[...nav, ['ajuda', CircleHelp]].map(([pagina, Icone]) => (
          <a
            key={pagina}
            href={'#' + pagina}
            onClick={fechar}
            className={atual === pagina ? 'selecionado' : ''}
          >
            <Icone size={17} />
            {pagina === 'entregas'
              ? (rotuloEntregas[usuario.tp_usr] ?? nomes.entregas)
              : nomes[pagina]}
          </a>
        ))}
      </nav>
      <div className="menu-usuario">
        <div>
          <strong>{usuario.nom_usr}</strong>
          <small>
            <i className={`status ${online ? 'online' : ''}`} />
            {usuario.empresa?.nom_fan ?? perfis[usuario.tp_usr]}
          </small>
        </div>
        <button
          className="icone"
          title="Sair"
          aria-label="Sair da conta"
          disabled={saindo}
          onClick={sair}
        >
          <LogOut size={17} />
        </button>
      </div>
    </aside>
  );
}
