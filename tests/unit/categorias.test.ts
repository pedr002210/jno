import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { categorizar } from '../../src/catalog/categorias';
import { validarCatalogo } from '../../src/catalog/fonte';
import type { Catalogo } from '../../src/catalog/tipos';

test('classifica pelo início da descrição', () => {
  assert.equal(categorizar('TELA SAMS A15 4G 5G - M15 IN C/ ARO'), 'telas');
  assert.equal(categorizar('EDGE 70 FUSION OR. OLED S/A'), 'telas');
  assert.equal(categorizar('BATERIA IPHONE 11 FOXCONN'), 'baterias');
  assert.equal(categorizar('PLACA SUB DE CARGA MOTO G54'), 'placas-de-carga');
  assert.equal(categorizar('CARCAÇA IPHONE 12 PRO MAX DOURADA'), 'tampas');
  assert.equal(categorizar('FLEX LCD TESTE'), 'flex');
  assert.equal(categorizar('KIT LENTE CAMERA IPHONE 11'), 'cameras');
  assert.equal(categorizar('KIT ESPATULA 4 PEÇAS METAL'), 'ferramentas');
  assert.equal(categorizar('AURICULARMOTO G54'), 'audio');
  assert.equal(categorizar('BOTÃO HOME IPHONE 6S'), 'botoes');
  assert.equal(categorizar('PRODUTO NOVO SEM REGRA'), 'outros');
});

test('todos os produtos do catálogo atual têm categoria', () => {
  const catalogo: Catalogo = JSON.parse(readFileSync(new URL('../../src/data/catalogo.json', import.meta.url), 'utf8'));
  const semCategoria = catalogo.produtos.filter((p) => p.categoria === 'outros');
  assert.deepEqual(semCategoria.map((p) => p.descricao), []);
});

test('o site recusa catálogos malformados e ignora produtos inválidos', () => {
  assert.throws(() => validarCatalogo(null));
  assert.throws(() => validarCatalogo({ produtos: 'x' }));
  assert.throws(() => validarCatalogo({ produtos: [{ codigo: '' }] }));
  const ok = validarCatalogo({
    produtos: [
      { codigo: '1', descricao: 'TELA X', precoCentavos: 1000, categoria: 'inventada' },
      { codigo: '1', descricao: 'DUPLICADO', precoCentavos: 5 },
      { codigo: '2', descricao: 'SEM PRECO' },
      { codigo: '3', descricao: 'NEGATIVO', precoCentavos: -1 },
    ],
  });
  assert.equal(ok.produtos.length, 1);
  assert.equal(ok.produtos[0].categoria, 'telas');
  assert.equal(ok.produtos[0].unidade, 'UNIDADE');
});
