import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodificarArquivo, ErroImportacao, extrairLinhasTabela, importarTabela } from '../../src/catalog/importacao';
import { CAMPOS_PUBLICOS_PRODUTO } from '../../src/catalog/tipos';

/** Tabela no mesmo formato da exportação do Futura (dados fictícios de teste). */
function tabela(linhas: string[][], cabecalho = ['Cód. Interno', 'Cód. de Barras', 'Unidade', 'Descrição', 'Marca', 'Vl. Custo', 'TABELA', 'TABELA 2']) {
  const th = cabecalho.map((c) => `<th bgcolor="#F0F0F0"><font face="Segoe UI" size="4">${c}</font></th>`).join('');
  const trs = linhas.map((l) => `<tr>${l.map((c, i) => `<td class="column${i}">${c}</td>`).join('')}</tr>`).join('\r\n');
  return `\r\n<table border="1">\r\n<tr>${th}</tr>\r\n${trs}\r\n</table>`;
}

const AGORA = new Date('2026-12-01T12:00:00Z');

test('importa usando só a coluna TABELA e descarta custo e TABELA 2', () => {
  const html = tabela([
    ['100', '7890000000001', 'UNIDADE', ' TELA TESTE A1  C/ ARO', 'SAMSUNG', '2', '10', '0'],
    ['200', '7890000000002', 'CAIXA', 'CABO TESTE', '&nbsp;', '16', '23,5', '27'],
  ]);
  const { catalogo, colunasIgnoradas, descricoesComEspacosAjustados } = importarTabela(html, { origem: 'teste.html', agora: AGORA });

  assert.equal(catalogo.totalProdutos, 2);
  assert.deepEqual(colunasIgnoradas, ['Vl. Custo', 'TABELA 2']);
  assert.equal(descricoesComEspacosAjustados, 1);
  assert.deepEqual(catalogo.produtos[0], {
    codigo: '100',
    codigoBarras: '7890000000001',
    unidade: 'UNIDADE',
    descricao: 'TELA TESTE A1 C/ ARO',
    marca: 'SAMSUNG',
    categoria: 'telas',
    precoCentavos: 1000,
  });
  assert.equal(catalogo.produtos[1].precoCentavos, 2350);
  assert.equal(catalogo.produtos[1].marca, '');
  assert.equal(catalogo.produtos[1].unidade, 'CAIXA');

  const permitidos = new Set<string>(CAMPOS_PUBLICOS_PRODUTO);
  const json = JSON.stringify(catalogo);
  for (const produto of catalogo.produtos) {
    for (const chave of Object.keys(produto)) assert.ok(permitidos.has(chave), `campo inesperado: ${chave}`);
  }
  assert.ok(!/custo/i.test(json), 'o catálogo público não pode mencionar custo');
  assert.ok(!json.includes('2700'), 'o valor da TABELA 2 não pode aparecer');
  assert.ok(!json.includes('1600'), 'o valor de custo não pode aparecer');
});

test('acha as colunas pelo nome, mesmo em outra ordem', () => {
  const html = tabela([['VENTOSA TESTE', '5', '1', '9', '300']], ['Descrição', 'TABELA', 'TABELA 2', 'Vl. Custo', 'Cód. Interno']);
  const { catalogo } = importarTabela(html, { origem: 't', agora: AGORA });
  assert.equal(catalogo.produtos[0].codigo, '300');
  assert.equal(catalogo.produtos[0].precoCentavos, 500);
  assert.equal(catalogo.produtos[0].categoria, 'ferramentas');
});

test('interrompe a importação se faltar a coluna TABELA', () => {
  const html = tabela([['1', '2', 'UNIDADE', 'X', 'Y', '1', '2']], ['Cód. Interno', 'Cód. de Barras', 'Unidade', 'Descrição', 'Marca', 'Vl. Custo', 'TABELA 2']);
  assert.throws(() => importarTabela(html, { origem: 't' }), ErroImportacao);
});

test('interrompe a importação com preço inválido ou código repetido (nada é descartado em silêncio)', () => {
  const precoRuim = tabela([['1', '', 'UNIDADE', 'TELA A', 'X', '1', 'abc', '0']]);
  assert.throws(() => importarTabela(precoRuim, { origem: 't' }), /TABELA inválido/);
  const repetido = tabela([
    ['1', '', 'UNIDADE', 'TELA A', 'X', '1', '10', '0'],
    ['1', '', 'UNIDADE', 'TELA B', 'X', '1', '12', '0'],
  ]);
  assert.throws(() => importarTabela(repetido, { origem: 't' }), /repetido/);
});

test('extrai células com tags internas e entidades HTML', () => {
  const linhas = extrairLinhasTabela('<table><tr><td><b>A&amp;B</b></td><td>C&#227;o&nbsp;</td><td>Bot&atilde;o</td></tr></table>');
  assert.deepEqual(linhas, [['A&B', 'Cão', 'Botão']]);
});

test('lê arquivos em UTF-8 e em Windows-1252', () => {
  const utf8 = new TextEncoder().encode('Descrição');
  assert.equal(decodificarArquivo(utf8), 'Descrição');
  const latin1 = Uint8Array.from([0x44, 0x65, 0x73, 0x63, 0x72, 0x69, 0xe7, 0xe3, 0x6f]);
  assert.equal(decodificarArquivo(latin1), 'Descrição');
});
