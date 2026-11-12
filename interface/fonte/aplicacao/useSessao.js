import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from '../servicos/cliente-api.js';
export function useSessao() {
  const [usuario, definirUsuario] = useState(null),
    [carregando, definirCarregando] = useState(true);
  const [pagina, definirPagina] = useState(location.hash.slice(1)),
    [menu, definirMenu] = useState(false);
  const [versao, definirVersao] = useState(0),
    [socket, definirSocket] = useState(null),
    [online, definirOnline] = useState(false);
  const [saindo, definirSaindo] = useState(false);
  async function sair() {
    definirSaindo(true);
    try {
      await api('/autenticacao/sair', {});
      socket?.disconnect();
      definirUsuario(null);
      definirMenu(false);
      definirAviso(null);
      history.replaceState(null, '', location.pathname);
    } catch (e) {
      avisar(e.message, true);
    } finally {
      definirSaindo(false);
    }
  }
  const [aviso, definirAviso] = useState(null);
  const avisar = useCallback(
    (texto, erro = false) =>
      definirAviso({
        texto,
        erro,
      }),
    [],
  );
  const agendado = useRef(undefined);
  const atualizar = useCallback(() => {
    clearTimeout(agendado.current);
    agendado.current = setTimeout(() => definirVersao((v) => v + 1), 180);
  }, []);
  useEffect(() => () => clearTimeout(agendado.current), []);
  useEffect(() => {
    api('/autenticacao/eu')
      .then(definirUsuario)
      .catch(() => {})
      .finally(() => definirCarregando(false));
  }, []);
  useEffect(() => {
    const bloquear = (e) => {
      definirUsuario(null);
      avisar(e.detail, true);
    };
    window.addEventListener('acesso-bloqueado', bloquear);
    return () => window.removeEventListener('acesso-bloqueado', bloquear);
  }, [avisar]);
  useEffect(() => {
    const expirar = () => {
      definirUsuario(null);
      avisar('Sua sessão terminou. Entre novamente.', true);
    };
    window.addEventListener('sessao-expirada', expirar);
    return () => window.removeEventListener('sessao-expirada', expirar);
  }, [avisar]);
  useEffect(() => {
    const h = () => definirPagina(location.hash.slice(1) || 'entregas');
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => definirAviso(null), 6000);
    return () => clearTimeout(t);
  }, [aviso]);
  useEffect(() => {
    if (!usuario) return;
    const s = io({
      transports: ['websocket'],
      withCredentials: true,
    });
    definirSocket(s);
    s.on('connect', () => {
      definirOnline(true);
      atualizar();
    });
    s.on('disconnect', () => definirOnline(false));
    s.on('acesso:bloqueado', (d) => {
      definirUsuario(null);
      avisar(d.mensagem, true);
    });
    s.on('connect_error', () => definirOnline(false));
    s.on('pedido:atualizado', atualizar);
    s.on('chamado:atribuido', () => {
      atualizar();
      avisar('Você recebeu uma nova corrida.');
    });
    const consultar = setInterval(atualizar, 30000); // Reconsulta de segurança se uma notificação se perder.
    return () => {
      clearInterval(consultar);
      s.disconnect();
      definirSocket(null);
      definirOnline(false);
    };
  }, [usuario, atualizar, avisar]);
  return {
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
  };
}
