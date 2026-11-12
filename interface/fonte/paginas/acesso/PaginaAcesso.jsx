import { useState } from 'react';
import { ArrowUpRight, Bike, Building2, MapPinned, ShieldCheck } from 'lucide-react';
import { api } from '../../servicos/cliente-api.js';
import { Marca } from '../../componentes/Marca.jsx';
export function Acesso({ entrar }) {
  const [area, definirArea] = useState(
    location.pathname === '/empresa'
      ? 'EMPRESA'
      : location.pathname === '/entregador'
        ? 'ENTREGADOR'
        : 'ADM',
  );
  const [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  async function enviar(e) {
    e.preventDefault();
    definirOcupado(true);
    definirErro('');
    const d = Object.fromEntries(new FormData(e.currentTarget));
    try {
      await api('/autenticacao/entrar', {
        ...d,
        area,
      });
      entrar(await api('/autenticacao/eu'));
    } catch (e) {
      definirErro(e instanceof Error ? e.message : 'Servidor indisponível');
    } finally {
      definirOcupado(false);
    }
  }
  return (
    <div className="login">
      <section className="login-visual">
        <Marca />
        <div className="login-mensagem">
          <span className="etiqueta">LOGÍSTICA SEM COMPLICAÇÃO</span>
          <h1>
            O próximo destino
            <br />
            da sua operação.
          </h1>
          <p>
            Conecte lojas e entregadores.
            <br />
            Acompanhe cada entrega, do início ao fim.
          </p>
          <div className="rota-ilustracao">
            <div className="rota-ponto">
              <Building2 />
              <span>Coleta</span>
            </div>
            <div className="rota-trilha">
              <i />
              <i />
              <i />
              <Bike size={40} />
              <i />
              <i />
              <i />
            </div>
            <div className="rota-ponto">
              <MapPinned />
              <span>Entrega</span>
            </div>
          </div>
        </div>
        <small>Controle na central. Agilidade na rua.</small>
      </section>
      <section className="login-form">
        <div className="login-caixa">
          <span className="sobretitulo">BEM-VINDO AO ROTAJÁ</span>
          <h2>
            {area === 'EMPRESA'
              ? 'Acesso da empresa'
              : area === 'ENTREGADOR'
                ? 'Acesso do entregador'
                : 'Acesse sua conta'}
          </h2>
          <p>
            {location.pathname === '/empresa'
              ? 'Chamadas, taxas e repasses da sua loja.'
              : 'Entre para acompanhar sua operação.'}
          </p>
          <div className="login-opcoes" aria-label="Tipo de acesso">
            <button
              type="button"
              aria-pressed={area === 'ADM'}
              onClick={() => {
                definirArea('ADM');
                definirErro('');
              }}
            >
              Entrar como ADM
            </button>
            <button
              type="button"
              aria-pressed={area === 'EMPRESA'}
              onClick={() => {
                definirArea('EMPRESA');
                definirErro('');
              }}
            >
              Entrar como Empresa
            </button>
          </div>
          <button
            className="login-entregador"
            type="button"
            onClick={() => {
              definirArea('ENTREGADOR');
              definirErro('');
            }}
          >
            Sou entregador
          </button>
          <form onSubmit={enviar}>
            <label className="campo">
              <span>E-mail</span>
              <input
                autoComplete="username"
                name="eml_usr"
                type="email"
                placeholder="voce@empresa.com.br"
                required
                autoFocus
              />
            </label>
            <label className="campo">
              <span>Senha</span>
              <input
                autoComplete="current-password"
                name="senha"
                type="password"
                placeholder="Sua senha de acesso"
                required
              />
            </label>
            {erro && (
              <p className="aviso erro" role="alert">
                {erro}
              </p>
            )}
            <button className="btn primario" disabled={ocupado}>
              {ocupado ? 'Entrando…' : 'Entrar na plataforma'}
              <ArrowUpRight size={18} />
            </button>
          </form>
          <div className="login-nota">
            <ShieldCheck size={18} />
            <span>
              Acesso exclusivo para usuários cadastrados pela sua central.{' '}
              <a href="/empresa">Portal das empresas</a>
            </span>
          </div>
        </div>
        <span className="login-direitos">
          © {new Date().getFullYear()} RotaJá · Todos os destinos começam aqui.
        </span>
      </section>
    </div>
  );
}
