import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buscar, indexar, normalizar, SEM_MARCA, termosDaBusca, type Filtros } from '../../src/catalog/busca';
import type { Catalogo } from '../../src/catalog/tipos';
import { BUSCAS_SUGERIDAS } from '../../src/config/loja';

const catalogo: Catalogo = JSON.parse(readFileSync(new URL('../../src/data/catalogo.json', import.meta.url), 'utf8'));
const indice = indexar(catalogo.produtos);
const filtros = (parcial: Partial<Filtros>): Filtros => ({ busca: '', categoria: null, marcas: [], ordem: 'relevancia', ...parcial });
const achar = (busca: string, extra: Partial<Filtros> = {}) => buscar(indice, filtros({ busca, ...extra })).itens.map((i) => i.produto);

test('normaliza acentos, maiúsculas e pontuação', () => {
  assert.equal(normalizar('Botão TIPO-C c/ Aro'), 'botao tipo c c aro');
  assert.deepEqual(termosDaBusca('Tela p/ Samsung A 15'), ['tela', 'samsung', 'a15']);
  assert.deepEqual(termosDaBusca('iPhone 13 Pro Max'), ['iphone', '13', 'pro', 'max']);
});

test('sem busca, mostra todos os produtos', () => {
  assert.equal(achar('').length, catalogo.produtos.length);
});

test('busca por descrição', () => {
  const r = achar('alcool isopropilico');
  assert.ok(r.length >= 2);
  assert.ok(r.every((p) => p.descricao.includes('ALCOOL ISOPROPILICO')));
});

test('busca por código interno e por código de barras (completo ou parcial)', () => {
  for (const produto of catalogo.produtos.slice(0, 200)) {
    assert.equal(achar(produto.codigo)[0]?.codigo, produto.codigo, `código ${produto.codigo}`);
    if (produto.codigoBarras) assert.equal(achar(produto.codigoBarras)[0]?.codigo, produto.codigo, `barras ${produto.codigoBarras}`);
  }
  const p = catalogo.produtos[0];
  assert.ok(achar(p.codigoBarras.slice(0, -1)).some((x) => x.codigo === p.codigo));
});

test('busca por marca', () => {
  const r = achar('motorola');
  assert.ok(r.length >= 209);
  assert.ok(r.every((p) => p.marca === 'MOTOROLA' || /\bMOTO\b|MOTOROLA/.test(p.descricao)));
});

test('busca por modelo, com ou sem espaço e com abreviações do cadastro', () => {
  const a15 = achar('tela a15');
  assert.ok(a15.length > 0 && a15.every((p) => p.descricao.startsWith('TELA') && p.descricao.includes('A15')));
  assert.deepEqual(achar('tela a 15').map((p) => p.codigo), a15.map((p) => p.codigo));
  assert.deepEqual(achar('A15 tela').map((p) => p.codigo), a15.map((p) => p.codigo));
  assert.deepEqual(achar('13promax').map((p) => p.codigo).sort(), achar('13 pro max').map((p) => p.codigo).sort());
  assert.ok(achar('sansung a03').length > 0, 'erro de digitação comum');
  assert.ok(achar('samsung a03').some((p) => p.descricao.includes('SAMS A03')), '"samsung" encontra "SAMS"');
  assert.ok(achar('moto g54').every((p) => p.descricao.includes('G54')));
  assert.ok(achar('baterias').length === achar('bateria').length);
});

test('busca sem resultado retorna lista vazia', () => {
  assert.equal(achar('xyzzy inexistente 123456').length, 0);
});

test('filtro por marca (inclusive sem marca) e por categoria', () => {
  const samsung = achar('', { marcas: ['SAMSUNG'] });
  assert.equal(samsung.length, catalogo.produtos.filter((p) => p.marca === 'SAMSUNG').length);
  const semMarca = achar('', { marcas: [SEM_MARCA] });
  assert.equal(semMarca.length, catalogo.produtos.filter((p) => p.marca === '').length);
  const duas = achar('', { marcas: ['LG', 'REALME'] });
  assert.ok(duas.every((p) => p.marca === 'LG' || p.marca === 'REALME'));
  const baterias = achar('', { categoria: 'baterias' });
  assert.ok(baterias.length > 0 && baterias.every((p) => p.categoria === 'baterias'));
});

test('contagens por marca e categoria acompanham a busca', () => {
  const r = buscar(indice, filtros({ busca: 'iphone 11' }));
  const somaCategorias = [...r.contagemCategorias.values()].reduce((a, b) => a + b, 0);
  assert.equal(somaCategorias, r.itens.length);
  const somaMarcas = [...r.contagemMarcas.values()].reduce((a, b) => a + b, 0);
  assert.equal(somaMarcas, r.itens.length);
});

test('ordenação por nome e por preço', () => {
  const nomes = achar('', { ordem: 'nome' }).map((p) => p.descricao);
  const colecao = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });
  for (let i = 1; i < nomes.length; i++) assert.ok(colecao.compare(nomes[i - 1], nomes[i]) <= 0, `${nomes[i - 1]} > ${nomes[i]}`);

  const menor = achar('', { ordem: 'menor-preco' }).filter((p) => p.precoCentavos > 0).map((p) => p.precoCentavos);
  for (let i = 1; i < menor.length; i++) assert.ok(menor[i - 1] <= menor[i]);
  const maior = achar('', { ordem: 'maior-preco' }).filter((p) => p.precoCentavos > 0).map((p) => p.precoCentavos);
  for (let i = 1; i < maior.length; i++) assert.ok(maior[i - 1] >= maior[i]);

  const todosMenor = achar('', { ordem: 'menor-preco' });
  assert.equal(todosMenor[todosMenor.length - 1].precoCentavos, 0, 'preço sob consulta vai para o fim');
});

test('a busca é rápida com o catálogo inteiro', () => {
  const inicio = performance.now();
  for (const q of ['tela', 'a15', 'iphone 13 pro max', 'bateria samsung', '2010000009888', 'xyz']) buscar(indice, filtros({ busca: q }));
  const ms = performance.now() - inicio;
  assert.ok(ms < 200, `6 buscas levaram ${ms.toFixed(1)} ms`);
});

test('as sugestões da página inicial retornam produtos', () => {
  for (const sugestao of BUSCAS_SUGERIDAS) assert.ok(achar(sugestao).length > 0, sugestao);
});
