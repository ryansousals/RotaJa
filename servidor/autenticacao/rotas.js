import { randomBytes, createHash } from 'node:crypto';
import { compare } from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { Falha, operador } from '../base/regras.js';
import { banco } from '../base/banco.js';
import { validarAcessoEmpresa } from '../empresas/acesso.js';
import { ator } from '../base/permissoes.js';
export function registrarAutenticacao(aplicacao, { redis, io, origens }) {
  const chaveSessao = (token) => `sessao:${createHash('sha256').update(token).digest('hex')}`;
  const tokenRequisicao = (requisicao) =>
    requisicao.headers.authorization?.replace(/^Bearer /, '') ??
    requisicao.headers.cookie
      ?.split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('rotaja_sessao='))
      ?.slice('rotaja_sessao='.length);
  const cookieOpcoes = {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.COOKIE_SEGURO === 'true',
    path: '/',
  };
  async function autenticar(token) {
    if (!token || token.length > 256) throw new Falha(401, 'Sessão inválida');
    const id = await redis.get(chaveSessao(token));
    if (!id) throw new Falha(401, 'Sessão expirada');
    const u = await banco.usr_usuarios.findUnique({
      where: {
        id_usr: id,
      },
    });
    if (!u?.st_atv) throw new Falha(401, 'Usuário inativo');
    await validarAcessoEmpresa(u);
    return {
      id_usr: u.id_usr,
      tp_usr: u.tp_usr,
    };
  }
  aplicacao.get('/saude', async (_req, resposta) => {
    await banco.$queryRaw`SELECT 1`;
    await redis.ping();
    resposta.json({
      st: 'disponivel',
    });
  });
  aplicacao.post(
    '/autenticacao/entrar',
    rateLimit({
      windowMs: 900_000,
      limit: 20,
    }),
    async (requisicao, resposta) => {
      const d = z
        .object({
          eml_usr: z.string().trim().email(),
          senha: z.string().max(200),
          area: z.enum(['ADM', 'EMPRESA', 'ENTREGADOR']).optional(),
        })
        .parse(requisicao.body);
      const u = await banco.usr_usuarios.findUnique({
        where: {
          eml_usr: d.eml_usr.toLowerCase(),
        },
      });
      if (!u?.st_atv || !(await compare(d.senha, u.sen_hash)))
        throw new Falha(401, 'Credenciais inválidas');
      if (
        d.area &&
        !(d.area === 'ADM'
          ? operador(u.tp_usr)
          : d.area === 'EMPRESA'
            ? u.tp_usr === 'REMETENTE'
            : u.tp_usr === 'ENTREGADOR')
      )
        throw new Falha(
          403,
          'Este usuário não pertence ao acesso selecionado. Escolha a opção correta.',
        );
      await validarAcessoEmpresa(u);
      const token = randomBytes(32).toString('hex');
      await redis.set(chaveSessao(token), u.id_usr, 'EX', 3600);
      resposta.cookie('rotaja_sessao', token, {
        ...cookieOpcoes,
        maxAge: 3600_000,
      });
      resposta.json({
        token,
        expira_em: 3600,
        usuario: {
          id_usr: u.id_usr,
          nom_usr: u.nom_usr,
          tp_usr: u.tp_usr,
        },
      });
    },
  );
  // Logout idempotente também limpa cookies de sessões expiradas ou bloqueadas.
  aplicacao.post('/autenticacao/sair', async (requisicao, resposta) => {
    if (requisicao.headers.origin && !origens.includes(requisicao.headers.origin))
      throw new Falha(403, 'Origem não permitida');
    const token = tokenRequisicao(requisicao);
    if (token && token.length <= 256) {
      await redis.del(chaveSessao(token));
      io.in(`sessao:${chaveSessao(token)}`).disconnectSockets(true);
    }
    resposta.clearCookie('rotaja_sessao', cookieOpcoes).sendStatus(204);
  });
  aplicacao.use(async (requisicao, resposta, proximo) => {
    try {
      if (
        !['GET', 'HEAD', 'OPTIONS'].includes(requisicao.method) &&
        requisicao.headers.origin &&
        !origens.includes(requisicao.headers.origin)
      )
        throw new Falha(403, 'Origem não permitida');
      resposta.locals.ator = await autenticar(tokenRequisicao(requisicao));
      proximo();
    } catch (e) {
      proximo(e);
    }
  });
  aplicacao.get('/autenticacao/eu', async (_req, resposta) => {
    resposta.json(
      await banco.usr_usuarios.findUniqueOrThrow({
        where: {
          id_usr: ator(resposta).id_usr,
        },
        select: {
          id_usr: true,
          nom_usr: true,
          eml_usr: true,
          tp_usr: true,
          empresa: true,
          entregador: true,
        },
      }),
    );
  });
  return {
    autenticar,
    chaveSessao,
    tokenRequisicao,
  };
}
