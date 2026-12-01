/**
 * Confere o catálogo publicado contra a tabela original do Futura.
 *
 * Uso: npm run verificar   (depois de npm run build)
 *
 * Verifica:
 *  1. Todos os produtos da tabela estão no catálogo (mesmos códigos, nenhum a mais).
 *  2. Descrição, marca, unidade e código de barras batem com a tabela.
 *  3. O preço de TODOS os produtos é exatamente o da coluna TABELA.
 *  4. Custo e TABELA 2 não aparecem em nenhum arquivo do site gerado (dist/).
 */
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { decodificarArquivo, extrairLinhasTabela, normalizarCabecalho } from '../src/catalog/importacao';
import { CAMPOS_PUBLICOS_PRODUTO, type Catalogo } from '../src/catalog/tipos';
import { converterPrecoBR } from '../src/lib/dinheiro';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const falhas: string[] = [];
const ok = (texto: string) => console.log(`  ✓ ${texto}`);
const falha = (texto: string) => {
  falhas.push(texto);
  console.log(`  ✗ ${texto}`);
};

async function listar(pasta: string): Promise<string[]> {
  const saida: string[] = [];
  for (const e of await readdir(pasta, { withFileTypes: true })) {
    const c = path.join(pasta, e.name);
    if (e.isDirectory()) saida.push(...(await listar(c)));
    else saida.push(c);
  }
  return saida;
}

async function principal() {
  const arquivoTabela = path.resolve(process.argv[2] ?? path.join(RAIZ, 'dados', 'tabela.html'));
  console.log(`\nConferindo o catálogo contra ${path.basename(arquivoTabela)}\n`);

  const linhas = extrairLinhasTabela(decodificarArquivo(await readFile(arquivoTabela)));
  const iCab = linhas.findIndex((l) => l.some((c) => normalizarCabecalho(c) === 'tabela'));
  const cab = linhas[iCab].map(normalizarCabecalho);
  const col = (nome: string) => cab.indexOf(nome);
  const [cCod, cBarras, cUn, cDesc, cMarca, cCusto, cTab, cTab2] = [
    'cod interno', 'cod de barras', 'unidade', 'descricao', 'marca', 'vl custo', 'tabela', 'tabela 2',
  ].map(col);
  const linhasProduto = linhas.slice(iCab + 1).filter((l) => l.some((c) => c !== ''));

  const catalogo: Catalogo = JSON.parse(await readFile(path.join(RAIZ, 'src', 'data', 'catalogo.json'), 'utf8'));
  const porCodigo = new Map(catalogo.produtos.map((p) => [p.codigo, p]));

  // 1. Quantidade e códigos
  if (catalogo.produtos.length === linhasProduto.length && porCodigo.size === linhasProduto.length) {
    ok(`${linhasProduto.length} linhas na tabela e ${catalogo.produtos.length} produtos no catálogo`);
  } else {
    falha(`tabela tem ${linhasProduto.length} linhas e o catálogo tem ${catalogo.produtos.length} produtos`);
  }

  // 2 e 3. Conteúdo e preço de cada produto
  let divergencias = 0;
  let precosConferidos = 0;
  let custoDiferente = 0;
  let tabela2Diferente = 0;
  for (const l of linhasProduto) {
    const p = porCodigo.get(l[cCod]);
    if (!p) {
      falha(`produto ${l[cCod]} (${l[cDesc]}) não está no catálogo`);
      continue;
    }
    const esperado = {
      descricao: l[cDesc],
      marca: l[cMarca] ?? '',
      unidade: l[cUn] || 'UNIDADE',
      codigoBarras: l[cBarras] ?? '',
    };
    for (const [campo, valor] of Object.entries(esperado)) {
      if (p[campo as keyof typeof esperado] !== valor) {
        divergencias++;
        if (divergencias <= 10) falha(`produto ${p.codigo}: ${campo} "${p[campo as keyof typeof esperado]}" ≠ tabela "${valor}"`);
      }
    }
    const tabela = converterPrecoBR(l[cTab]);
    if (p.precoCentavos !== tabela) falha(`produto ${p.codigo}: preço ${p.precoCentavos} ≠ TABELA ${tabela}`);
    else precosConferidos++;
    if (cCusto >= 0 && converterPrecoBR(l[cCusto]) !== tabela) custoDiferente++;
    if (cTab2 >= 0 && converterPrecoBR(l[cTab2]) !== tabela) tabela2Diferente++;
  }
  if (divergencias === 0) ok('descrição, marca, unidade e código de barras iguais aos da tabela');
  if (precosConferidos === linhasProduto.length) {
    ok(`os ${precosConferidos} preços são exatamente os da coluna TABELA`);
    console.log(`    (em ${custoDiferente} produtos o custo é diferente da TABELA e em ${tabela2Diferente} a TABELA 2 é diferente: nenhum desses valores foi usado)`);
  }

  // 4. Site gerado
  const dist = path.join(RAIZ, 'dist');
  if (!existsSync(dist)) {
    console.log('\n  (dist/ não existe: rode npm run build para conferir também o site gerado)');
  } else {
    const permitidos = new Set<string>(CAMPOS_PUBLICOS_PRODUTO);
    const contexto: { window: { DISTRICELL_CATALOGO?: Catalogo } } = { window: {} };
    vm.runInNewContext(await readFile(path.join(dist, 'catalogo.js'), 'utf8'), contexto);
    const publicado = contexto.window.DISTRICELL_CATALOGO;
    if (!publicado || JSON.stringify(publicado) !== JSON.stringify(catalogo)) falha('dist/catalogo.js é diferente de src/data/catalogo.json (rode npm run build)');
    else ok('dist/catalogo.js é igual ao catálogo importado');

    const camposExtras = new Set<string>();
    for (const p of publicado?.produtos ?? []) for (const k of Object.keys(p)) if (!permitidos.has(k)) camposExtras.add(k);
    if (camposExtras.size === 0) ok(`produtos publicados só têm os campos públicos (${[...permitidos].join(', ')})`);
    else falha(`campos não permitidos publicados: ${[...camposExtras].join(', ')}`);

    const proibido = /vl\.?\s*custo|\bcusto\b|tabela\s*2|tabela2/i;
    const arquivos = await listar(dist);
    const comTabela = arquivos.filter((a) => /tabela/i.test(path.basename(a)));
    if (comTabela.length > 0) falha(`arquivo de tabela dentro de dist/: ${comTabela.join(', ')}`);
    const textos = arquivos.filter((a) => /\.(html|js|css|json|txt|svg)$/.test(a) || path.basename(a) === '.htaccess');
    const vazamentos: string[] = [];
    for (const a of textos) {
      const conteudo = await readFile(a, 'utf8');
      const m = conteudo.match(proibido);
      if (m) vazamentos.push(`${path.relative(RAIZ, a)} ("${m[0]}")`);
    }
    if (vazamentos.length === 0 && comTabela.length === 0) ok(`nenhum dos ${arquivos.length} arquivos de dist/ menciona custo ou TABELA 2`);
    else for (const v of vazamentos) falha(`menção proibida em ${v}`);
  }

  if (falhas.length > 0) {
    console.log(`\n✗ ${falhas.length} problema(s) encontrado(s).\n`);
    process.exit(1);
  }
  console.log('\n✓ Catálogo conferido.\n');
}

principal().catch((erro) => {
  console.error('\n✗ Não foi possível conferir:', erro);
  process.exit(1);
});
