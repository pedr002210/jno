import assert from 'node:assert/strict';
import { test } from 'node:test';
import { converterPrecoBR, formatarPreco } from '../../src/lib/dinheiro';

test('formata centavos no padrão brasileiro', () => {
  assert.equal(formatarPreco(2590), 'R$ 25,90');
  assert.equal(formatarPreco(8500), 'R$ 85,00');
  assert.equal(formatarPreco(5), 'R$ 0,05');
  assert.equal(formatarPreco(0), 'R$ 0,00');
  assert.equal(formatarPreco(123456), 'R$ 1.234,56');
  assert.equal(formatarPreco(100000000), 'R$ 1.000.000,00');
});

test('converte os formatos usados na tabela do Futura', () => {
  assert.equal(converterPrecoBR('10'), 1000);
  assert.equal(converterPrecoBR('34,5'), 3450);
  assert.equal(converterPrecoBR('1,99'), 199);
  assert.equal(converterPrecoBR('6,8'), 680);
  assert.equal(converterPrecoBR('0'), 0);
  assert.equal(converterPrecoBR('710'), 71000);
  assert.equal(converterPrecoBR('1.234,56'), 123456);
  assert.equal(converterPrecoBR('R$ 25,90'), 2590);
  assert.equal(converterPrecoBR('12.5'), 1250);
  assert.equal(converterPrecoBR('1.234'), 123400);
  assert.equal(converterPrecoBR('1,995'), 200);
  assert.equal(converterPrecoBR('1,994'), 199);
});

test('recusa valores inválidos', () => {
  for (const valor of ['', '  ', 'abc', '-5', '1,2,3', 'R$']) {
    assert.throws(() => converterPrecoBR(valor), `deveria recusar "${valor}"`);
  }
});

test('soma de subtotais em centavos não acumula erro de arredondamento', () => {
  const total = [1990, 1990, 1990].reduce((a, b) => a + b, 0);
  assert.equal(formatarPreco(total), 'R$ 59,70');
  assert.equal(formatarPreco(1 * 10 + 2 * 20), 'R$ 0,50');
});
