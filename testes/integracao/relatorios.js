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
  pass = randomBytes(20).toString('hex');
const doc = (n) => Array.from(randomBytes(n), (b) => b % 10).join('');
const admin = (
  await call('/autenticacao/entrar', undefined, {
    eml_usr: process.env.ADMIN_EMAIL,
    senha: process.env.ADMIN_SENHA,
  })
).token;
const loja = await call(
  '/cadastros/empresa',
  admin,
  {
    nom_usr: 'Relatório ' + suffix,
    eml_usr: `rel.${suffix}@teste.local`,
    senha: pass,
    tp_pes: 'JURIDICA',
    raz_soc: 'Relatório teste',
    nom_fan: 'Relatório ' + suffix,
    doc_emp: doc(14),
    log_emp: 'Rua de teste',
    num_emp: '1',
    bai_emp: 'Centro',
    cid_emp: 'Floriano',
    uf_emp: 'PI',
    tel_emp: '5589999990000',
  },
  201,
);
const ent = await call(
  '/cadastros/entregador',
  admin,
  {
    nom_usr: 'Caixa ' + suffix,
    eml_usr: `cx.${suffix}@teste.local`,
    senha: pass,
    doc_cpf: doc(11),
    pla_moto: 'TST1A23',
    tel_ent: '5589999990001',
  },
  201,
);
const bairro = await call(
  '/bairros',
  admin,
  {
    nom_bai: 'Relatório ' + suffix,
    cid_bai: 'Floriano',
    uf_bai: 'PI',
    vlr_tx_ent: '10',
    vlr_ganho_ent: '7',
    vlr_tx_ret: '0',
    vlr_ganho_ret: '0',
  },
  201,
);
const cliente = (
  await call('/autenticacao/entrar', undefined, {
    eml_usr: `rel.${suffix}@teste.local`,
    senha: pass,
  })
).token;
const moto = (
  await call('/autenticacao/entrar', undefined, {
    eml_usr: `cx.${suffix}@teste.local`,
    senha: pass,
  })
).token;
assert.ok(
  !(await call('/entregadores?caixa_aberto=true', admin)).some((e) => e.id_ent === ent.id_ent),
);
const inicio = new Date().toISOString();
const ab = await call(
  '/caixa-diario/abrir',
  admin,
  { id_ent: ent.id_ent, dt_ab: inicio, vlr_ab: '50', obs_ab: 'Teste automatizado de abertura' },
  201,
);
await call('/caixa-diario/abrir', admin, { id_ent: ent.id_ent, dt_ab: inicio, vlr_ab: '0' }, 409);
assert.ok(
  (await call('/entregadores?caixa_aberto=true', admin)).some((e) => e.id_ent === ent.id_ent),
);
await call('/entregadores/' + ent.id_ent, cliente, undefined, 403, 'DELETE');
await call('/entregadores/' + ent.id_ent, admin, undefined, 409, 'DELETE');
await call(`/caixa-diario/${ab.id_ab}/previa`, cliente, undefined, 403);
const socket = io(base, { auth: { token: admin }, transports: ['websocket'], reconnection: false });
try {
  await new Promise((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
  for (const tp of ['DINHEIRO', 'CARTAO_LOJA', 'CARTAO_LOJA', 'CARTAO_LOJA']) {
    let p = await call(
      '/pedidos',
      cliente,
      {
        id_bai: bairro.id_bai,
        chave_idem: randomUUID(),
        nom_dest: 'Conferência ' + tp,
        tel_dest: '5589999990002',
        log_dest: 'Rua de teste',
        num_dest: '20',
        tp_end: 'ENTREGA',
        st_ret: false,
        st_pag: 'A_RECEBER',
        vlr_cobrar: '100',
        tp_pag_prev: tp,
      },
      201,
    );
    assert.equal(p.st_ped, 'PRONTO');
    p = await new Promise((resolve, reject) =>
      socket
        .timeout(10000)
        .emit(
          'pedido:despachar',
          { id_ped: p.id_ped, id_ent: ent.id_ent, versao: p.versao },
          (e, r) => (e || !r?.ok ? reject(Error(r?.mensagem)) : resolve(r.pedido)),
        ),
    );
    if (tp === 'DINHEIRO') {
      const diaAtivo = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' });
      const estado = await call(
        '/caixa-registro?' + new URLSearchParams({ dia: diaAtivo, id_ent: ent.id_ent }),
        admin,
      );
      assert.equal(estado.pendentes[0].disponivel, false);
      await call(
        `/caixa-diario/${ab.id_ab}/fechar`,
        admin,
        {
          dt_fim: new Date().toISOString(),
          informado: { dinheiro: '0', cartao: '0', vale: '0' },
          parcial: '0',
          observacoes: 'Tentativa durante rota',
        },
        409,
      );
    }
    await call(
      '/pedidos/status',
      moto,
      { id_ped: p.id_ped, versao: p.versao, st_ped: 'CONCLUIDO' },
      409,
    );
    for (const st_ped of ['ACEITO', 'EM_ENTREGA', 'CONCLUIDO'])
      p = await call('/pedidos/status', moto, {
        id_ped: p.id_ped,
        versao: p.versao,
        st_ped,
        ...(st_ped === 'CONCLUIDO' ? { tp_rec: tp } : {}),
      });
  }
  const dia = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' });
  const troco = await call('/trocos', admin, { vlr_trc: '25' }, 201);
  await call('/trocos', moto, { vlr_trc: '25' }, 403);
  const movimento = (tp_mov, dinheiro, cartao = '0') => ({
    id_ab: ab.id_ab,
    ...(tp_mov === 'TROCO_ENTRADA' ? { id_trc: troco.id_trc } : {}),
    chave_idem: randomUUID(),
    tp_mov,
    valores: { dinheiro, cartao },
    obs_mov: 'Movimento de teste financeiro',
  });
  await call('/caixa-registro/movimentos', moto, movimento('TROCO_ENTRADA', '20'), 403);
  await call('/caixa-registro/movimentos', admin, movimento('TROCO_SAIDA', '1000'), 422);
  const entrada = movimento('TROCO_ENTRADA', '20');
  const mov = await call('/caixa-registro/movimentos', admin, entrada, 201);
  assert.equal((await call('/caixa-registro/movimentos', admin, entrada, 201)).id_mov, mov.id_mov);
  await call(
    '/caixa-registro/movimentos',
    admin,
    { ...entrada, obs_mov: 'Alteração indevida' },
    409,
  );
  await call('/caixa-registro/movimentos', admin, movimento('TROCO_SAIDA', '10'), 201);
  await call('/caixa-registro/movimentos', admin, movimento('TROCO_ENTRADA', '10'), 422);
  const hojeTroco = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' });
  const registro = (
    await call('/trocos?' + new URLSearchParams({ inicio: hojeTroco, fim: hojeTroco }), admin)
  ).find((x) => x.id_trc === troco.id_trc);
  assert.equal(registro.contabilizado, '20.00');
  assert.equal(registro.restante, '5.00');
  await call('/trocos/' + troco.id_trc, admin, { vlr_trc: '15' }, 422, 'PUT');
  await call('/trocos/' + troco.id_trc, admin, { vlr_trc: '30' }, 200, 'PUT');
  await call('/caixa-registro/movimentos', admin, movimento('PARCIAL', '30', '20'), 201);
  const painel = await call(
    '/caixa-registro?' + new URLSearchParams({ dia, id_ent: ent.id_ent }),
    admin,
  );
  assert.equal(painel.pendentes.length, 1);
  assert.equal(painel.pendentes[0].disponivel, true);
  assert.equal(painel.pendentes[0].total_sistema, '460.00');
  assert.equal(painel.pendentes[0].total_parcial, '50.00');
  assert.equal(painel.geral.troco, '10.00');
  await call('/caixa-registro?' + new URLSearchParams({ dia }), cliente, undefined, 403);
  await call(
    '/caixa-registro/geral/fechar',
    admin,
    { dia, observacoes: 'Teste de dia ainda em andamento' },
    422,
  );
  const pre = await call(`/caixa-diario/${ab.id_ab}/previa`, moto);
  assert.deepEqual(pre.sistema, { dinheiro: '100.00', cartao: '300.00' });
  assert.equal(pre.resumo.vlr_saldo_rep_adm, '130');
  await call(
    '/caixas/fechar',
    admin,
    { id_ent: ent.id_ent, dt_ini: inicio, dt_fim: pre.dt_fim },
    409,
  );
  const query = new URLSearchParams({
    inicio,
    fim: pre.dt_fim,
    id_emp: loja.id_emp,
    tipo: 'entregadores',
  });
  const rel = await call('/relatorios?' + query, admin);
  assert.equal(rel.linhas.length, 1);
  assert.equal(rel.linhas[0].chamadas, 4);
  assert.deepEqual(
    rel.colunas.map((c) => c.chave),
    ['nome', 'chamadas', 'dev_ch', 'taxa', 'comissao', 'ganho', 'vales', 'repasse', 'percentual'],
  );
  assert.equal(rel.linhas[0].repasse, '28');
  assert.equal(rel.linhas[0].comissao, '12');
  assert.equal(Number(rel.linhas[0].percentual), 30);
  await call('/relatorios?' + query, cliente, undefined, 403);
  query.set('tipo', 'empresas');
  const empresas = await call('/relatorios?' + query, cliente);
  assert.equal(empresas.linhas[0].repasse, '60');
  assert.equal(empresas.linhas[0].direto, '300');
  query.set('tipo', 'chamadas');
  const chamadas = await call('/relatorios?' + query, cliente);
  assert.equal(chamadas.linhas.length, 4);
  assert.equal(chamadas.linhas.find((p) => p.pagamento === 'CARTAO_LOJA').saldo, '-10');
  query.set('id_emp', randomUUID());
  assert.equal((await call('/relatorios?' + query, cliente)).linhas.length, 0);
  const vale = (vlr_val, obs_val) => ({ id_ab: ab.id_ab, vlr_val, obs_val });
  await call('/vales', moto, vale('20'), 403);
  await call('/vales', admin, vale('0'), 422);
  await call('/vales', admin, vale('15', 'Combustível'), 201);
  await call('/vales', admin, vale('5'), 201);
  const errado = await call('/vales', admin, vale('7', 'Engano'), 201);
  assert.equal(errado.id_ent, ent.id_ent);
  await call('/vales/' + errado.id_val, moto, undefined, 403, 'DELETE');
  await call('/vales/' + errado.id_val, admin, undefined, 204, 'DELETE');
  const lista = await call('/vales?id_ab=' + ab.id_ab, moto);
  assert.equal(lista.vales.length, 2);
  await call('/vales?id_ab=' + ab.id_ab, cliente, undefined, 403);
  const doDia = await call(
    '/vales?' + new URLSearchParams({ inicio: dia, fim: dia, id_ent: ent.id_ent }),
    admin,
  );
  assert.equal(doDia.vales.length, 2);
  const comVales = await call(`/caixa-diario/${ab.id_ab}/previa`, admin);
  assert.equal(comVales.total_vales, '20.00');
  assert.equal(comVales.resumo.vlr_saldo_rep_adm, '110', '130 menos 20 de vales');
  const abertura = { vlr_ab: ab.vlr_ab, num_bag: '30', num_maq: '16', obs_ab: '' };
  await call('/caixa-registro/aberturas/' + ab.id_ab, moto, abertura, 403, 'PUT');
  await call('/caixa-registro/aberturas/' + ab.id_ab, admin, abertura, 204, 'PUT');
  const body = {
    dt_fim: pre.dt_fim,
    informado: { dinheiro: '120', cartao: '260', vale: '20' },
    parcial: '50',
    observacoes: '',
  };
  await call(`/caixa-diario/${ab.id_ab}/fechar`, moto, body, 422);
  body.observacoes = 'Diferença de R$ 10,00 registrada pelo teste';
  await call(
    `/caixa-diario/${ab.id_ab}/fechar`,
    moto,
    { ...body, informado: { ...body.informado, vale: '0' } },
    409,
  );
  const cx = await call(`/caixa-diario/${ab.id_ab}/fechar`, moto, body);
  assert.equal(cx.conferencia.diferenca, '-10.00');
  assert.equal(cx.vlr_saldo_rep_adm, '110');
  assert.equal(cx.conferencia.vales.length, 2);
  await call('/vales', admin, vale('1'), 409);
  await call('/caixa-registro/aberturas/' + ab.id_ab, admin, abertura, 409, 'PUT');
  const historico = '/caixa-registro/aberturas?' + new URLSearchParams({ inicio: dia, fim: dia });
  assert.equal((await call(historico, moto)).find((a) => a.id_ab === ab.id_ab).num_bag, '30');
  await call(historico, cliente, undefined, 403);
  await call('/vales/' + lista.vales[0].id_val, admin, undefined, 409, 'DELETE');
  await call('/caixa-registro/movimentos', admin, movimento('TROCO_ENTRADA', '1'), 409);
  assert.equal((await call(`/caixa-diario/${ab.id_ab}/fechar`, moto, body)).id_cx, cx.id_cx);
  await call('/entregadores/' + ent.id_ent, admin, undefined, 409, 'DELETE');
  await call(`/caixas/${cx.id_cx}/quitar`, moto, { ref_comprovante: 'teste' }, 403);
  await call(
    `/caixas/${cx.id_cx}/quitar`,
    admin,
    { ref_comprovante: 'teste-relatorios-' + suffix },
    204,
  );
  query.set('tipo', 'entregadores');
  query.set('id_emp', loja.id_emp);
  query.set('repasse', 'FAZER');
  assert.equal((await call('/relatorios?' + query, admin)).linhas.length, 0);
  query.set('repasse', 'NAO_FAZER');
  assert.equal((await call('/relatorios?' + query, admin)).linhas.length, 1);
  query.delete('id_emp');
  query.set('id_ent', ent.id_ent);
  query.set('fim', new Date().toISOString());
  query.delete('repasse');
  const repasse = async () => (await call('/relatorios?' + query, admin)).linhas[0];
  const comDesconto = await repasse();
  assert.equal(comDesconto.vales, '-30');
  assert.equal(comDesconto.repasse, '-2', '28 de ganho, 20 de vales e 10 de falta no caixa');
  const baixa = (ids, baixado) => ({ ids, baixado });
  const [v1, v2] = lista.vales.map((v) => v.id_val);
  await call('/vales/baixa', moto, baixa([v1], true), 403, 'PATCH');
  await call('/vales/baixa', admin, baixa([v1, v2], true), 204, 'PATCH');
  await call('/vales/baixa', admin, baixa([v1], true), 409, 'PATCH');
  assert.equal((await repasse()).repasse, '18', 'vale com baixa não desconta');
  await call('/vales/baixa', admin, baixa([v1], false), 204, 'PATCH');
  const abertos = await call(
    '/vales?' + new URLSearchParams({ pendentes: 'true', id_ent: ent.id_ent }),
    admin,
  );
  assert.deepEqual(
    abertos.vales.map((v) => [v.tp_val, v.vlr_val]),
    [
      ['FALTA', '10'],
      ['VALE', lista.vales[0].vlr_val],
    ],
  );
  const ab2 = await call(
    '/caixa-diario/abrir',
    admin,
    { id_ent: ent.id_ent, dt_ab: pre.dt_fim, vlr_ab: '101' },
    201,
  );
  const pre2 = await call(`/caixa-diario/${ab2.id_ab}/previa`, admin);
  assert.equal(pre2.total_vales, '0.00', 'falta do caixa anterior não entra no novo');
  const sobra = {
    dt_fim: pre2.dt_fim,
    informado: { dinheiro: '102', cartao: '0', vale: '0' },
    parcial: '0',
    observacoes: 'Entregou um real a mais',
  };
  const cx2 = await call(`/caixa-diario/${ab2.id_ab}/fechar`, admin, sobra);
  await call(`/caixa-diario/${ab2.id_ab}/fechar`, admin, sobra);
  await call(`/caixas/${cx2.id_cx}/quitar`, admin, { ref_comprovante: 'sobra-' + suffix }, 204);
  const [credito, ...outros] = (await call('/vales?id_ab=' + ab2.id_ab, admin)).vales;
  assert.equal(outros.length, 0, 'fechar de novo não duplica o crédito');
  assert.equal(credito.tp_val, 'CREDITO');
  assert.equal(credito.vlr_val, '1');
  const antes = Number((await repasse()).repasse);
  query.set('fim', new Date().toISOString());
  assert.equal(Number((await repasse()).repasse), antes + 1, 'crédito soma no repasse');
  const avulso = { id_ent: ent.id_ent, tp_val: 'VALE', vlr_val: '4', obs_val: 'Avulso', dia };
  await call('/vales/avulso', moto, avulso, 403);
  const semCaixa = await call('/vales/avulso', admin, avulso, 201);
  assert.equal(semCaixa.id_ab, null);
  query.set('fim', new Date().toISOString());
  assert.equal(Number((await repasse()).repasse), antes - 3, 'vale avulso desconta do repasse');
  await call('/vales/' + semCaixa.id_val, admin, undefined, 204, 'DELETE');
  const novo = await call(
    '/pedidos',
    cliente,
    {
      id_bai: bairro.id_bai,
      chave_idem: randomUUID(),
      nom_dest: 'Teste caixa fechado',
      tel_dest: '5589999990002',
      log_dest: 'Rua teste',
      num_dest: '20',
      tp_end: 'ENTREGA',
      st_ret: false,
      st_pag: 'PAGO',
    },
    201,
  );
  const negado = await new Promise((resolve, reject) =>
    socket
      .timeout(10000)
      .emit(
        'pedido:despachar',
        { id_ped: novo.id_ped, id_ent: ent.id_ent, versao: novo.versao },
        (e, r) => (e ? reject(e) : resolve(r)),
      ),
  );
  assert.equal(negado.ok, false);
  assert.match(negado.mensagem, /caixa/);
  await call('/pedidos/status', admin, {
    id_ped: novo.id_ped,
    versao: novo.versao,
    st_ped: 'CANCELADO',
  });
  await call('/entregadores/' + ent.id_ent, admin, undefined, 204, 'DELETE');
  assert.ok(!(await call('/entregadores', admin)).some((e) => e.id_ent === ent.id_ent));
  await call('/autenticacao/eu', moto, undefined, 401);
  await call('/autenticacao/sair', moto, {}, 204);
  await call('/autenticacao/eu', moto, undefined, 401);
  console.log(
    'OK: quatro formas, isolamento de empresa, relatórios, abertura única, fechamento idempotente, diferença, quitação e logout.',
  );
} finally {
  socket.disconnect();
}
