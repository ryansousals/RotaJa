import 'dotenv/config';
import { registrarUsuarios } from './usuarios/rotas.js';
import { criarEntrada } from './infraestrutura/hospedagem.js';
import { registrarCaixaRegistro } from './caixa/rotas-registro.js';
import { registrarRelatorios } from './relatorios/rotas.js';
import { registrarCaixaDiario } from './caixa/rotas-diarias.js';
import express from 'express';
import { createServer } from 'node:http';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { Redis } from 'ioredis';
import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { Falha } from './dominio/regras.js';
import { banco } from './servicos.js';
import { registrarControle } from './empresas/controle.js';
import { registrarPortal } from './empresas/portal.js';
import { registrarPainel } from './cadastros/rotas-painel.js';
import { registrarAutenticacao } from './seguranca/autenticacao.js';
import { registrarCadastroUsuarios } from './rotas/cadastro-usuarios.js';
import { registrarEmpresas } from './rotas/empresas.js';
import { registrarEntregadores } from './rotas/entregadores.js';
import { registrarBairros } from './rotas/bairros.js';
import { registrarPedidos } from './rotas/pedidos.js';
import { registrarRepasses } from './rotas/repasses.js';
import { registrarRastreamento } from './rotas/rastreamento.js';
import { registrarCaixas } from './rotas/caixas.js';
import { registrarTempoReal } from './comunicacao/tempo-real.js';
import { registrarErros } from './seguranca/tratamento-erros.js';
import { criarPublicador } from './comunicacao/notificacoes.js';
const aplicacao = express();
const http = createServer(
  process.env.SERVIR_INTERFACE === 'true' ? criarEntrada(aplicacao) : aplicacao,
);
// Em produção, somente o Caddy alcança a API pela rede privada do Docker.
if (process.env.PROXY_CONFIAVEL === 'true') aplicacao.set('trust proxy', 1);
const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
redis.on('error', () => console.error('Falha de conexão com Redis'));
const sub = redis.duplicate();
sub.on('error', () => console.error('Falha no assinante Redis'));
const origens = (
  process.env.WEB_ORIGINS ??
  process.env.RENDER_EXTERNAL_URL ??
  'http://localhost:3000'
)
  .split(',')
  .map((origem) => origem.trim());
const io = new Server(http, {
  cors: {
    origin: origens,
  },
  transports: ['websocket'],
  allowRequest: (requisicao, cb) =>
    cb(null, !requisicao.headers.origin || origens.includes(requisicao.headers.origin)),
});
io.adapter(createAdapter(redis, sub));
aplicacao.use(
  helmet(),
  cors({
    origin: origens,
  }),
  express.json({
    limit: '32kb',
  }),
);
aplicacao.use(
  rateLimit({
    windowMs: 60_000,
    limit: 120,
  }),
);
aplicacao.use((requisicao, _res, proximo) => {
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(requisicao.method) &&
    requisicao.headers.origin &&
    !origens.includes(requisicao.headers.origin)
  ) {
    proximo(new Falha(403, 'Origem não permitida'));
    return;
  }
  proximo();
});
const { autenticar, chaveSessao, tokenRequisicao } = registrarAutenticacao(aplicacao, {
  redis,
  io,
  origens,
});
registrarPainel(aplicacao, redis);
registrarUsuarios(aplicacao, redis, io);
registrarRelatorios(aplicacao);
registrarCaixaDiario(aplicacao);
registrarCaixaRegistro(aplicacao);
registrarPortal(aplicacao);
registrarControle(aplicacao, io);
const publicar = criarPublicador(io);
registrarCadastroUsuarios(aplicacao);
registrarEmpresas(aplicacao);
registrarEntregadores(aplicacao);
registrarBairros(aplicacao);
registrarPedidos(aplicacao, {
  publicar,
});
registrarRepasses(aplicacao);
registrarRastreamento(aplicacao, {
  redis,
  io,
});
registrarCaixas(aplicacao);
registrarTempoReal(io, {
  redis,
  autenticar,
  chaveSessao,
  tokenRequisicao,
  publicar,
});
registrarErros(aplicacao);
http.listen(Number(process.env.PORT ?? 3001), '0.0.0.0', () =>
  console.log('API RotaJá disponível'),
);
async function encerrar() {
  io.close();
  http.close();
  await banco.$disconnect();
  redis.disconnect();
  sub.disconnect();
}
process.on('SIGTERM', encerrar);
process.on('SIGINT', encerrar);
