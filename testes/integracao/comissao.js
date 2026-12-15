import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { io } from 'socket.io-client';
const base = process.env.API_URL ?? 'http://localhost:3001';
async function call(path, token, body, expected = 200, method) {
  const r = await fetch(base + path, {
    method: method ?? (body ? 'POST' : 'GET'),
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = r.status === 204 ? {} : await r.json();
  assert.equal(r.status, expected, `${path}: ${JSON.stringify(d)}`);
  return d;
}
const suffix = randomBytes(5).toString('hex'),
  senha = randomBytes(20).toString('hex');
const doc = (n) => Array.from(randomBytes(n), (b) => b % 10).join('');
const entrar = async (eml_usr, chave) =>
  (await call('/autenticacao/entrar', undefined, { eml_usr, senha: chave })).token;
const admin = await entrar(process.env.ADMIN_EMAIL, process.env.ADMIN_SENHA);
const dadosLoja = {
  nom_usr: 'Comissão ' + suffix,
  eml_usr: `com.${suffix}@teste.local`,
  senha,
  tp_pes: 'JURIDICA',
  raz_soc: 'Comissão teste',
  nom_fan: 'Comissão ' + suffix,
  doc_emp: doc(14),
  log_emp: 'Rua de teste',
  num_emp: '1',
  bai_emp: 'Centro',
  cid_emp: 'Floriano',
  uf_emp: 'PI',
  tel_emp: '5589999990000',
};
const dadosEnt = (nome) => ({
  nom_usr: `${nome} ${suffix}`,
  eml_usr: `${nome.toLowerCase()}.${suffix}@teste.local`,
  senha,
  doc_cpf: doc(11),
  pla_moto: 'TST1A23',
  tel_ent: '5589999990001',
});
await call('/cadastros/empresa', admin, { ...dadosLoja, pct_com: '101' }, 422);
const loja = await call('/cadastros/empresa', admin, { ...dadosLoja, pct_com: '10' }, 201);
const ent = await call(
  '/cadastros/entregador',
  admin,
  { ...dadosEnt('Percentual'), pct_com: '20' },
  201,
);
const fixo = await call('/cadastros/entregador', admin, dadosEnt('Fixo'), 201);
assert.equal(fixo.pct_com, null);
const bairro = await call(
  '/bairros',
  admin,
  {
    nom_bai: 'Comissão ' + suffix,
    cid_bai: 'Floriano',
    uf_bai: 'PI',
    vlr_tx_ent: '10',
    vlr_ganho_ent: '7',
    vlr_tx_ret: '0',
    vlr_ganho_ret: '0',
  },
  201,
);
const operador = {
  nom_usr: 'Operador ' + suffix,
  eml_usr: `op.${suffix}@teste.local`,
  senha,
  tp_usr: 'OPERADOR',
};
await call('/usuarios', admin, operador, 201);
const op = await entrar(operador.eml_usr, senha);
await call('/empresas/' + loja.id_emp, op, { pct_com: '0' }, 403, 'PATCH');
await call('/entregadores/' + ent.id_ent, op, { st_atv: true, pct_com: '0' }, 403, 'PATCH');
const cliente = await entrar(dadosLoja.eml_usr, senha);
const moto = await entrar(`percentual.${suffix}@teste.local`, senha);
const inicio = new Date().toISOString();
for (const e of [ent, fixo])
  await call(
    '/caixa-diario/abrir',
    admin,
    { id_ent: e.id_ent, dt_ab: inicio, vlr_ab: '0', obs_ab: '' },
    201,
  );
const socket = io(base, { auth: { token: admin }, transports: ['websocket'], reconnection: false });
const despachar = (p, e) =>
  new Promise((resolve, reject) =>
    socket
      .timeout(10000)
      .emit(
        'pedido:despachar',
        { id_ped: p.id_ped, id_ent: e.id_ent, versao: p.versao },
        (erro, r) => (erro || !r?.ok ? reject(Error(r?.mensagem)) : resolve(r.pedido)),
      ),
  );
try {
  await new Promise((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
  let p = await call(
    '/pedidos',
    cliente,
    {
      id_bai: bairro.id_bai,
      chave_idem: randomUUID(),
      nom_dest: 'Cliente da comissão',
      tel_dest: '5589999990002',
      log_dest: 'Rua de teste',
      num_dest: '20',
      tp_end: 'ENTREGA',
      st_ret: false,
      st_pag: 'A_RECEBER',
      vlr_cobrar: '100',
      tp_pag_prev: 'DINHEIRO',
    },
    201,
  );
  p = await despachar(p, ent);
  assert.equal(Number(p.vlr_ganho_ent), 8, 'taxa 10 menos 20%');
  p = await despachar(p, fixo);
  assert.equal(Number(p.vlr_ganho_ent), 7, 'sem porcentagem vale o ganho do bairro');
  p = await despachar(p, ent);
  const motivo = 'Teste de mudança de taxa';
  p = await call(
    '/pedidos/' + p.id_ped,
    admin,
    { versao: p.versao, motivo, vlr_tx: '20', vlr_ganho_ent: '8' },
    200,
    'PATCH',
  );
  assert.equal(Number(p.vlr_ganho_ent), 16, 'taxa nova refaz o ganho');
  p = await call(
    '/pedidos/' + p.id_ped,
    admin,
    { versao: p.versao, motivo, vlr_tx: '10', vlr_ganho_ent: '16' },
    200,
    'PATCH',
  );
  for (const st_ped of ['ACEITO', 'EM_ENTREGA', 'CONCLUIDO'])
    p = await call('/pedidos/status', moto, {
      id_ped: p.id_ped,
      versao: p.versao,
      st_ped,
      ...(st_ped === 'CONCLUIDO' ? { tp_rec: 'DINHEIRO' } : {}),
    });
  assert.equal(Number(p.vlr_com_emp), 10, '10% de 100');
  // Mudar a porcentagem depois não altera a entrega concluída.
  await call('/empresas/' + loja.id_emp, admin, { pct_com: '50' }, 200, 'PATCH');
  await call('/entregadores/' + ent.id_ent, admin, { st_atv: true, pct_com: '50' }, 200, 'PATCH');
  await new Promise((r) => setTimeout(r, 50));
  const fim = new Date().toISOString();
  const relatorio = async (tipo) =>
    (
      await call(
        '/relatorios?' + new URLSearchParams({ inicio, fim, tipo, id_emp: loja.id_emp }),
        admin,
      )
    ).linhas[0];
  const doEnt = await relatorio('entregadores');
  assert.deepEqual([doEnt.taxa, doEnt.comissao, doEnt.repasse].map(Number), [10, 2, 8]);
  assert.equal(Number(doEnt.percentual), 50, 'mostra a porcentagem do cadastro');
  const daLoja = await relatorio('empresas');
  assert.deepEqual(
    [daLoja.recebido, daLoja.taxa, daLoja.comissao, daLoja.repasse].map(Number),
    [100, 10, 10, 80],
  );
  const portal = await call('/portal/resumo?' + new URLSearchParams({ inicio, fim }), cliente);
  assert.equal(Number(portal.a_receber), 80);
  assert.equal(Number(portal.comissao_periodo), 10);
  const repasse = await call(
    '/repasses',
    admin,
    { id_emp: loja.id_emp, dt_ini: inicio, dt_fim: fim },
    201,
  );
  assert.equal(Number(repasse.vlr_rep), 80);
  console.log(
    'OK: comissão do entregador e da empresa no despacho, conclusão, relatórios e repasse.',
  );
} finally {
  socket.disconnect();
}
