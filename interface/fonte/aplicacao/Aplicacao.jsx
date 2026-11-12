import { Usuarios } from '../paginas/usuarios/PaginaUsuarios.jsx';
import {
  Bike,
  Building2,
  LayoutDashboard,
  MapPinned,
  Package,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { eOperador } from '../dominio/permissoes.js';
import { Pedidos } from '../paginas/pedidos/PaginaInicial.jsx';
import { Cadastros } from '../paginas/cadastros/PaginaCadastros.jsx';
import { PortalEmpresa } from '../paginas/empresa/PaginaResumo.jsx';
import { TarifasConsulta } from '../paginas/empresa/PaginaTarifas.jsx';
import { MinhaEmpresa } from '../paginas/empresa/PaginaMinhaEmpresa.jsx';
import { ControleSistema } from '../componentes/ControleSistema.jsx';
import { Relatorios } from '../paginas/relatorios/PaginaRelatorios.jsx';
import { CaixaDiario } from '../paginas/caixa/PaginaCaixa.jsx';
import { Financeiro } from '../paginas/financeiro/PaginaFinanceiro.jsx';
import { useSessao } from './useSessao.js';
import { Marca } from '../componentes/Marca.jsx';
import { Acesso } from '../paginas/acesso/PaginaAcesso.jsx';
import { MenuLateral } from '../estrutura/MenuLateral.jsx';
import { Cabecalho } from '../estrutura/Cabecalho.jsx';
import { Rodape } from '../estrutura/Rodape.jsx';
import { PaginaAjuda } from '../paginas/ajuda/PaginaAjuda.jsx';
export function Aplicacao() {
  const {
    usuario,
    definirUsuario,
    carregando,
    pagina,
    menu,
    definirMenu,
    versao,
    socket,
    online,
    saindo,
    sair,
    aviso,
    definirAviso,
    avisar,
    atualizar,
  } = useSessao();
  if (carregando)
    return (
      <div className="iniciando">
        <Marca />
        <p>Conectando à sua operação…</p>
      </div>
    );
  if (!usuario)
    return (
      <>
        <Acesso
          entrar={(u) => {
            definirUsuario(u);
            location.hash = u.tp_usr === 'REMETENTE' ? 'resumo' : 'entregas';
          }}
        />
        {aviso && (
          <div role="alert" className="toast erro">
            {aviso.texto}
          </div>
        )}
      </>
    );
  const operacao = eOperador(usuario);
  const nav = operacao
    ? [
        ['entregas', LayoutDashboard],
        ['empresas', Building2],
        ['entregadores', Bike],
        ['bairros', MapPinned],
        ['financeiro', Wallet],
        ['relatorios', Package],
        ['caixa', Wallet],
        ['usuarios', Users],
      ]
    : usuario.tp_usr === 'REMETENTE'
      ? [
          ['resumo', LayoutDashboard],
          ['entregas', Package],
          ['financeiro', Wallet],
          ['relatorios', Package],
          ['tarifas', MapPinned],
          ['conta', Building2],
        ]
      : [
          ['entregas', Package],
          ['financeiro', Wallet],
          ['relatorios', Package],
          ['caixa', Wallet],
        ];
  const atual =
    nav.some(([p]) => p === pagina) ||
    pagina === 'ajuda' ||
    (pagina === 'nova-chamada' && usuario.tp_usr === 'REMETENTE')
      ? pagina
      : usuario.tp_usr === 'REMETENTE'
        ? 'resumo'
        : 'entregas';
  return (
    <div className="aplicacao-shell">
      {menu && (
        <button
          aria-label="Fechar navegação"
          className="cortina"
          onClick={() => definirMenu(false)}
        />
      )}
      <MenuLateral
        menu={menu}
        operacao={operacao}
        usuario={usuario}
        nav={nav}
        atual={atual}
        definirMenu={definirMenu}
        saindo={saindo}
        sair={sair}
      />
      <div className="principal">
        <Cabecalho
          atual={atual}
          definirMenu={definirMenu}
          online={online}
          usuario={usuario}
          saindo={saindo}
          sair={sair}
        />
        <main className="conteudo">
          {usuario.tp_usr === 'ADMINISTRADOR' && <ControleSistema />}
          {(atual === 'entregas' || atual === 'nova-chamada') && (
            <Pedidos
              key={atual}
              abrirNovo={atual === 'nova-chamada'}
              usuario={usuario}
              revisao={versao}
              atualizar={atualizar}
              avisar={avisar}
              socket={socket}
              online={online}
            />
          )}
          {['empresas', 'entregadores', 'bairros'].includes(atual) && operacao && (
            <Cadastros
              key={atual}
              pagina={atual}
              usuario={usuario}
              avisar={avisar}
              atualizar={atualizar}
              revisao={versao}
            />
          )}
          {atual === 'usuarios' && operacao && (
            <Usuarios usuario={usuario} avisar={avisar} revisao={versao} atualizar={atualizar} />
          )}
          {usuario.tp_usr === 'REMETENTE' && atual === 'resumo' && (
            <PortalEmpresa usuario={usuario} revisao={versao} />
          )}
          {usuario.tp_usr === 'REMETENTE' && atual === 'tarifas' && <TarifasConsulta />}
          {usuario.tp_usr === 'REMETENTE' && atual === 'conta' && (
            <MinhaEmpresa usuario={usuario} />
          )}
          {atual === 'relatorios' && <Relatorios usuario={usuario} />}
          {atual === 'caixa' && usuario.tp_usr !== 'REMETENTE' && <CaixaDiario usuario={usuario} />}
          {atual === 'financeiro' && (
            <Financeiro usuario={usuario} avisar={avisar} atualizar={atualizar} revisao={versao} />
          )}
          {atual === 'ajuda' && <PaginaAjuda />}
          <Rodape />
        </main>
      </div>
      {aviso && (
        <div
          className={`toast ${aviso.erro ? 'erro' : 'sucesso'}`}
          role={aviso.erro ? 'alert' : 'status'}
        >
          {aviso.texto}
          <button aria-label="Dispensar aviso" onClick={() => definirAviso(null)}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
