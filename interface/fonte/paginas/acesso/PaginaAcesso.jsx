import { useState } from 'react';
import { api } from '../../servicos/cliente-api.js';
import { Marca } from '../../componentes/Marca.jsx';

const areas = [
  ['ADM', 'Central'],
  ['EMPRESA', 'Empresa'],
  ['ENTREGADOR', 'Entregador'],
];
const areaInicial =
  { '/empresa': 'EMPRESA', '/entregador': 'ENTREGADOR' }[location.pathname] ?? 'ADM';

export function Acesso({ entrar }) {
  const [area, definirArea] = useState(areaInicial);
  const [erro, definirErro] = useState('');
  const [ocupado, definirOcupado] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    definirOcupado(true);
    definirErro('');
    try {
      await api('/autenticacao/entrar', {
        ...Object.fromEntries(new FormData(e.currentTarget)),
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
    <main className="login">
      <form className="login-caixa" onSubmit={enviar}>
        <Marca />
        <div className="abas" role="group" aria-label="Tipo de acesso">
          {areas.map(([valor, rotulo]) => (
            <button
              key={valor}
              type="button"
              className={area === valor ? 'ativa' : ''}
              aria-pressed={area === valor}
              onClick={() => {
                definirArea(valor);
                definirErro('');
              }}
            >
              {rotulo}
            </button>
          ))}
        </div>
        <label className="campo">
          <span>E-mail</span>
          <input autoComplete="username" name="eml_usr" type="email" required autoFocus />
        </label>
        <label className="campo">
          <span>Senha</span>
          <input autoComplete="current-password" name="senha" type="password" required />
        </label>
        {erro && (
          <p className="aviso erro" role="alert">
            {erro}
          </p>
        )}
        <button className="btn primario" disabled={ocupado}>
          {ocupado ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}
