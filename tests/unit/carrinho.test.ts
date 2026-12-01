import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  adicionarItem,
  definirQuantidade,
  desserializar,
  QUANTIDADE_MAXIMA,
  removerItem,
  resumir,
  serializar,
  type ItemCarrinho,
} from '../../src/cart/carrinho';
import type { Produto } from '../../src/catalog/tipos';

const p = (codigo: string, precoCentavos: number, extra: Partial<Produto> = {}): Produto => ({
  codigo,
  codigoBarras: '',
  unidade: 'UNIDADE',
  descricao: `PRODUTO ${codigo}`,
  marca: '',
  categoria: 'outros',
  precoCentavos,
  ...extra,
});
const catalogo = new Map([
  ['A', p('A', 8500)],
  ['B', p('B', 1200)],
  ['C', p('C', 1990)],
  ['Z', p('Z', 0)],
]);

test('adiciona vários produtos e soma quantidades do mesmo produto', () => {
  let itens: ItemCarrinho[] = [];
  itens = adicionarItem(itens, 'A', 2);
  itens = adicionarItem(itens, 'B', 3);
  itens = adicionarItem(itens, 'A', 1);
  assert.deepEqual(itens, [
    { codigo: 'A', quantidade: 3 },
    { codigo: 'B', quantidade: 3 },
  ]);
});

test('calcula subtotais e total (exemplo do pedido)', () => {
  const r = resumir(
    [
      { codigo: 'A', quantidade: 2 },
      { codigo: 'B', quantidade: 3 },
    ],
    catalogo,
  );
  assert.deepEqual(
    r.linhas.map((l) => l.subtotalCentavos),
    [17000, 3600],
  );
  assert.equal(r.totalCentavos, 20600);
  assert.equal(r.totalUnidades, 5);
});

test('recalcula ao mudar quantidade e ao remover', () => {
  let itens: ItemCarrinho[] = [
    { codigo: 'A', quantidade: 2 },
    { codigo: 'C', quantidade: 1 },
  ];
  itens = definirQuantidade(itens, 'C', 4);
  assert.equal(resumir(itens, catalogo).totalCentavos, 2 * 8500 + 4 * 1990);
  itens = removerItem(itens, 'A');
  assert.equal(resumir(itens, catalogo).totalCentavos, 4 * 1990);
  assert.equal(resumir([], catalogo).totalCentavos, 0);
});

test('limita a quantidade entre 1 e o máximo', () => {
  assert.equal(definirQuantidade([{ codigo: 'A', quantidade: 2 }], 'A', 0)[0].quantidade, 1);
  assert.equal(definirQuantidade([{ codigo: 'A', quantidade: 2 }], 'A', -5)[0].quantidade, 1);
  assert.equal(definirQuantidade([{ codigo: 'A', quantidade: 2 }], 'A', 5000)[0].quantidade, QUANTIDADE_MAXIMA);
  assert.equal(adicionarItem([{ codigo: 'A', quantidade: 998 }], 'A', 10)[0].quantidade, QUANTIDADE_MAXIMA);
  assert.equal(definirQuantidade([{ codigo: 'A', quantidade: 2 }], 'A', 2.7)[0].quantidade, 2);
});

test('ignora itens que saíram do catálogo ou estão sem preço', () => {
  const r = resumir(
    [
      { codigo: 'A', quantidade: 1 },
      { codigo: 'SUMIU', quantidade: 2 },
      { codigo: 'Z', quantidade: 1 },
    ],
    catalogo,
  );
  assert.equal(r.linhas.length, 1);
  assert.deepEqual(r.indisponiveis, ['SUMIU', 'Z']);
  assert.equal(r.totalCentavos, 8500);
});

test('usa sempre o preço atual do catálogo, não um preço salvo', () => {
  const itens = desserializar(JSON.stringify({ itens: [{ codigo: 'A', quantidade: 1, precoCentavos: 1 }] }));
  assert.equal(resumir(itens, catalogo).totalCentavos, 8500);
});

test('salva e restaura o carrinho; descarta dados corrompidos', () => {
  const itens = [
    { codigo: 'A', quantidade: 2 },
    { codigo: 'B', quantidade: 1 },
  ];
  assert.deepEqual(desserializar(serializar(itens)), itens);
  assert.deepEqual(desserializar(null), []);
  assert.deepEqual(desserializar('{quebrado'), []);
  assert.deepEqual(desserializar('{"itens": "x"}'), []);
  assert.deepEqual(
    desserializar(JSON.stringify({ itens: [{ codigo: 'A', quantidade: 'abc' }, { codigo: 5 }, { codigo: 'B', quantidade: 2 }, { codigo: 'B', quantidade: 9 }] })),
    [{ codigo: 'B', quantidade: 2 }],
  );
});
