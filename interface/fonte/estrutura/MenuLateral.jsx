import { ArrowUpRight, Building2, ChevronRight, CircleHelp, LogOut, Zap } from 'lucide-react';
import { nomes } from '../aplicacao/navegacao.js';
import { Marca } from '../componentes/Marca.jsx';
export function MenuLateral({ menu, operacao, usuario, nav, atual, definirMenu, saindo, sair }) {
  return (
    <aside className={`sidebar ${menu ? 'aberto' : ''}`}>
      <a href="#entregas" className="marca-link">
        <Marca />
      </a>
      <div className="area-rotulo">
        {operacao
          ? 'WORKSPACE · OPERAÇÃO'
          : usuario.tp_usr === 'REMETENTE'
            ? 'PORTAL DO CLIENTE'
            : 'ESPAÇO DO ENTREGADOR'}
      </div>
      <div className="central">
        <span className="central-logo">
          <Building2 size={17} />
        </span>
        <div>
          <strong>{usuario.empresa?.nom_fan ?? 'Central RotaJá'}</strong>
          <small>Gestão de logística</small>
        </div>
        <ChevronRight size={14} />
      </div>
      <span className="nav-legenda">PRINCIPAL</span>
      <nav>
        {nav.map(([p, Icone]) => (
          <a
            key={p}
            href={'#' + p}
            onClick={() => definirMenu(false)}
            className={atual === p ? 'selecionado' : ''}
          >
            <Icone size={18} />
            <span>
              {p === 'entregas'
                ? usuario.tp_usr === 'REMETENTE'
                  ? 'Minhas chamadas'
                  : usuario.tp_usr === 'ENTREGADOR'
                    ? 'Minhas corridas'
                    : 'Visão operacional'
                : nomes[p]}
            </span>
            {atual === p && <span className="nav-ponto" />}
          </a>
        ))}
      </nav>
      <div className="sidebar-inferior">
        <div className="dica">
          <Zap size={17} />
          <strong>Sua operação, conectada.</strong>
          <p>Da chamada à entrega, tudo em um só lugar.</p>
        </div>
        <a href="#ajuda" className="ajuda-link">
          <CircleHelp size={17} />
          Central de ajuda
          <ArrowUpRight size={14} />
        </a>
        <div className="perfil">
          <span className="avatar">{usuario.nom_usr.slice(0, 2).toUpperCase()}</span>
          <div>
            <strong>{usuario.nom_usr}</strong>
            <small>
              {operacao
                ? 'Equipe de operação'
                : usuario.tp_usr === 'REMETENTE'
                  ? 'Cliente parceiro'
                  : 'Entregador'}
            </small>
          </div>
          <button
            title="Sair"
            aria-label="Sair da conta"
            className="icone"
            disabled={saindo}
            onClick={sair}
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
}
