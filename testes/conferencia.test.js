import test from 'node:test';
import assert from 'node:assert/strict';
import { conferirCaixa } from '../servidor/caixa/conferencia.js';
const zero = { dinheiro: '0', cartao: '0', vale: '0' };
test('conferência soma dinheiro, cartão e vale contra o sistema com troco − parcial', () => {
  const r = conferirCaixa(
    { dinheiro: '100', cartao: '50' },
    { dinheiro: '110', cartao: '50', vale: '20' },
    '50',
    '20',
  );
  assert.equal(r.total_sistema, '200.00');
  assert.equal(r.total_informado, '180.00');
  assert.equal(r.total_esperado, '180.00');
  assert.equal(r.diferenca, '0.00');
});
test('diferença negativa e precisão de centavos são preservadas', () => {
  const r = conferirCaixa({ dinheiro: '115.80', cartao: '0' }, zero, '0.30', '0');
  assert.equal(r.diferenca, '-116.10');
});
