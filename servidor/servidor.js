import 'dotenv/config';
import { createServer } from 'node:http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { Redis } from 'ioredis';
import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { banco } from './base/banco.js';
import { registrarErros } from './base/erros.js';
import { criarEntrada } from './base/hospedagem.js';
import { Falha } from './base/regras.js';
import { registrarAutenticacao } from './autenticacao/rotas.js';
import { registrarBairros } from './bairros/rotas.js';
import { registrarCaixaDiario } from './caixa/diario.js';
import { registrarCaixaRegistro } from './caixa/registro.js';
import { registrarTroco } from './caixa/troco.js';
import { registrarAberturas } from './caixa/aberturas.js';
import { registrarVales } from './caixa/vales.js';
import { registrarEmpresas } from './empresas/rotas.js';
import { registrarPortal } from './empresas/portal.js';
import { registrarEntregadores } from './entregadores/rotas.js';
import { registrarFinanceiro } from './financeiro/rotas.js';
import { criarPublicador } from './pedidos/notificacoes.js';
import { registrarRastreamento } from './pedidos/rastreamento.js';
import { registrarPedidos } from './pedidos/rotas.js';
import { registrarTempoReal } from './pedidos/tempo-real.js';
import { registrarRelatorios } from './relatorios/rotas.js';
import { registrarUsuarios } from './usuarios/rotas.js';

const origens = (
  process.env.WEB_ORIGINS ??
  process.env.RENDER_EXTERNAL_URL ??
  'http://localhost:3000'
)
  .split(',')
  .map((origem) => origem.trim());

const aplicacao = express();
// No Render, a requisição chega por um proxy reverso.
if (process.env.PROXY_CONFIAVEL === 'true') aplicacao.set('trust proxy', 1);
const http = createServer(
  process.env.SERVIR_INTERFACE === 'true' ? criarEntrada(aplicacao) : aplicacao,
);

const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
redis.on('error', () => console.error('Falha de conexão com Redis'));
const sub = redis.duplicate();
sub.on('error', () => console.error('Falha no assinante Redis'));

const io = new Server(http, {
  cors: { origin: origens },
  transports: ['websocket'],
  allowRequest: (requisicao, cb) =>
    cb(null, !requisicao.headers.origin || origens.includes(requisicao.headers.origin)),
});
io.adapter(createAdapter(redis, sub));

aplicacao.use(
  helmet(),
  cors({ origin: origens }),
  express.json({ limit: '32kb' }),
  rateLimit({ windowMs: 60_000, limit: 120 }),
);
// Bloqueia escrita vinda de sites não autorizados.
aplicacao.use((requisicao, _res, proximo) => {
  const escrita = !['GET', 'HEAD', 'OPTIONS'].includes(requisicao.method);
  const origem = requisicao.headers.origin;
  proximo(
    escrita && origem && !origens.includes(origem)
      ? new Falha(403, 'Origem não permitida')
      : undefined,
  );
});

// Autenticação primeiro: as rotas registradas depois dela exigem sessão.
const sessao = registrarAutenticacao(aplicacao, { redis, io, origens });
const publicar = criarPublicador(io);
const dependencias = { redis, io, publicar };
for (const registrar of [
  registrarPedidos,
  registrarRastreamento,
  registrarEmpresas,
  registrarPortal,
  registrarEntregadores,
  registrarBairros,
  registrarUsuarios,
  registrarFinanceiro,
  registrarCaixaDiario,
  registrarCaixaRegistro,
  registrarTroco,
  registrarAberturas,
  registrarVales,
  registrarRelatorios,
])
  registrar(aplicacao, dependencias);
registrarTempoReal(io, { redis, publicar, ...sessao });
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
