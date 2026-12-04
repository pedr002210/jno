#!/usr/bin/env node
/**
 * Gera o site pronto para publicar em dist/.
 *
 *   npm run build   -> dist/ otimizado (envie o CONTEÚDO de dist/ para a hospedagem)
 *   npm run dev     -> dist/ + servidor local em http://localhost:5173 que reconstrói ao salvar
 *
 * Etapas: CSS (Tailwind CSS v4) -> JavaScript (esbuild, React + TypeScript) ->
 * catálogo público (catalogo.js) -> index.html -> arquivos de public/.
 */
import { createHash } from 'node:crypto';
import { watch } from 'node:fs';
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';
import { compile } from 'tailwindcss';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(RAIZ, 'src');
const PUBLICO = path.join(RAIZ, 'public');
const DIST = path.join(RAIZ, 'dist');
const DEV = process.argv.includes('--dev');
const PORTA = Number(process.env.PORT ?? 5173);
const require = createRequire(import.meta.url);

const ALVOS_JS = ['es2020', 'chrome100', 'safari15', 'firefox100', 'edge100'];
const ALVOS_CSS = ['chrome100', 'safari15', 'firefox100', 'edge100'];

const resumo = (conteudo) => createHash('sha256').update(conteudo).digest('hex').slice(0, 10);

async function listar(pasta, extensoes) {
  const saida = [];
  for (const entrada of await readdir(pasta, { withFileTypes: true })) {
    const caminho = path.join(pasta, entrada.name);
    if (entrada.isDirectory()) saida.push(...(await listar(caminho, extensoes)));
    else if (extensoes.some((e) => entrada.name.endsWith(e))) saida.push(caminho);
  }
  return saida;
}

/** Carrega um módulo TypeScript do projeto (configurações e listas de campos). */
async function carregarModuloTs(arquivo) {
  const r = await build({ entryPoints: [arquivo], bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent' });
  return import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`);
}

async function construirCss() {
  const arquivoCss = path.join(SRC, 'styles.css');
  const compilador = await compile(await readFile(arquivoCss, 'utf8'), {
    base: SRC,
    from: arquivoCss,
    async loadStylesheet(id, base) {
      const arquivo =
        id === 'tailwindcss'
          ? require.resolve('tailwindcss/index.css')
          : id.startsWith('tailwindcss/')
            ? require.resolve(id)
            : path.resolve(base, id);
      return { path: arquivo, base: path.dirname(arquivo), content: await readFile(arquivo, 'utf8') };
    },
  });
  // Classes usadas: cada palavra dos arquivos de src/ é uma candidata (o Tailwind ignora o que não for classe).
  const candidatas = new Set();
  for (const arquivo of await listar(SRC, ['.ts', '.tsx', '.html'])) {
    for (const palavra of (await readFile(arquivo, 'utf8')).split(/[\s"'`{}<>;=]+/)) {
      if (palavra) candidatas.add(palavra);
    }
  }
  const css = compilador.build([...candidatas]);
  const { code } = await transform(css, { loader: 'css', minify: !DEV, target: ALVOS_CSS, logLevel: 'silent' });
  return code;
}

async function construirJs() {
  const r = await build({
    entryPoints: [path.join(SRC, 'main.tsx')],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ALVOS_JS,
    jsx: 'automatic',
    minify: !DEV,
    sourcemap: DEV ? 'inline' : false,
    legalComments: 'none',
    write: false,
    define: { 'process.env.NODE_ENV': JSON.stringify(DEV ? 'development' : 'production') },
    logLevel: 'warning',
  });
  return r.outputFiles[0].text;
}

/** Gera catalogo.js. Para o build se houver qualquer campo fora da lista pública (ex.: custo). */
async function construirCatalogo(tipos) {
  const dados = JSON.parse(await readFile(path.join(SRC, 'data', 'catalogo.json'), 'utf8'));
  const camposCatalogo = new Set(tipos.CAMPOS_PUBLICOS_CATALOGO);
  const camposProduto = new Set(tipos.CAMPOS_PUBLICOS_PRODUTO);
  for (const chave of Object.keys(dados)) {
    if (!camposCatalogo.has(chave)) throw new Error(`catalogo.json tem um campo não permitido: "${chave}"`);
  }
  if (!Array.isArray(dados.produtos) || dados.produtos.length === 0) throw new Error('catalogo.json não tem produtos.');
  for (const produto of dados.produtos) {
    for (const chave of Object.keys(produto)) {
      if (!camposProduto.has(chave)) throw new Error(`Produto ${produto.codigo} tem um campo não permitido: "${chave}"`);
    }
  }
  const fotos = await listarFotos(new Set(dados.produtos.map((p) => p.codigo)));
  return `window.DISTRICELL_CATALOGO=${JSON.stringify(dados)};\nwindow.DISTRICELL_FOTOS=${JSON.stringify(fotos)};\n`;
}

/**
 * Códigos dos produtos do catálogo que têm foto em public/assets/produtos.
 * A foto vale quando existem as duas versões: <codigo>.webp (grande) e p/<codigo>.webp (miniatura).
 * Fotos de códigos que ainda não estão no catálogo ficam guardadas e aparecem quando o produto entrar.
 */
async function listarFotos(codigosDoCatalogo) {
  const pasta = path.join(PUBLICO, 'assets', 'produtos');
  const nomes = async (p) => (await readdir(p).catch(() => [])).filter((n) => /^\d+\.webp$/.test(n));
  const miniaturas = new Set(await nomes(path.join(pasta, 'p')));
  return (await nomes(pasta))
    .filter((n) => miniaturas.has(n))
    .map((n) => n.slice(0, -'.webp'.length))
    .filter((c) => codigosDoCatalogo.has(c))
    .sort((a, b) => Number(a) - Number(b));
}

function escaparHtml(texto) {
  return String(texto).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

function dadosEstruturados(EMPRESA) {
  const dados = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: EMPRESA.nome,
    description: EMPRESA.descricaoCurta,
    url: EMPRESA.site.url,
    telephone: `+${EMPRESA.whatsapp.numero.replace(/^(\d{2})(\d{2})(\d{5})(\d{4})$/, '$1-$2-$3-$4')}`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${EMPRESA.endereco.linha1} - ${EMPRESA.endereco.bairro}`,
      addressLocality: EMPRESA.endereco.cidade,
      addressRegion: EMPRESA.endereco.uf,
      postalCode: EMPRESA.endereco.cep,
      addressCountry: 'BR',
    },
  };
  return JSON.stringify(dados).replace(/</g, '\\u003c');
}

async function construir() {
  const inicio = Date.now();
  const [{ EMPRESA }, tipos] = await Promise.all([
    carregarModuloTs(path.join(SRC, 'config', 'empresa.ts')),
    carregarModuloTs(path.join(SRC, 'catalog', 'tipos.ts')),
  ]);
  const [css, js, catalogo] = await Promise.all([construirCss(), construirJs(), construirCatalogo(tipos)]);

  await rm(DIST, { recursive: true, force: true });
  await mkdir(path.join(DIST, 'assets'), { recursive: true });
  await cp(PUBLICO, DIST, { recursive: true });

  const arquivoCss = `assets/app-${resumo(css)}.css`;
  const arquivoJs = `assets/app-${resumo(js)}.js`;
  await writeFile(path.join(DIST, arquivoCss), css);
  await writeFile(path.join(DIST, arquivoJs), js);
  await writeFile(path.join(DIST, 'catalogo.js'), catalogo);

  const html = (await readFile(path.join(SRC, 'index.html'), 'utf8'))
    .replace('{{CSS}}', arquivoCss)
    .replace('{{JS}}', arquivoJs)
    .replace('{{CATALOGO}}', `catalogo.js?v=${resumo(catalogo)}`)
    .replace('{{JSONLD}}', dadosEstruturados(EMPRESA))
    .replace('{{NOME}}', escaparHtml(EMPRESA.nome))
    .replace('{{TEL}}', escaparHtml(EMPRESA.telefone.link))
    .replace('{{TEL_EXIBICAO}}', escaparHtml(EMPRESA.telefone.exibicao))
    .replace('{{ENDERECO}}', escaparHtml(EMPRESA.endereco.completo));
  await writeFile(path.join(DIST, 'index.html'), html);

  const kb = (texto) => `${(Buffer.byteLength(texto) / 1024).toFixed(0)} KB`;
  console.log(
    `✓ Site gerado em dist/ (${Date.now() - inicio} ms): JS ${kb(js)}, CSS ${kb(css)}, catálogo ${kb(catalogo)}, ` +
      `${(catalogo.match(/DISTRICELL_FOTOS=(\[.*\]);/)?.[1].match(/"/g)?.length ?? 0) / 2} produtos com foto`,
  );
}

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
};

function servir() {
  createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      let arquivo = path.join(DIST, decodeURIComponent(url.pathname));
      if (!arquivo.startsWith(DIST)) throw new Error('fora de dist');
      if ((await stat(arquivo)).isDirectory()) arquivo = path.join(arquivo, 'index.html');
      res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arquivo)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(await readFile(arquivo));
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Não encontrado');
    }
  }).listen(PORTA, () => console.log(`\n  Site rodando em http://localhost:${PORTA}  (Ctrl+C para parar)\n`));
}

try {
  await construir();
} catch (erro) {
  console.error('\n✗ O build falhou:', erro.message ?? erro);
  if (!DEV) process.exit(1);
}

if (DEV) {
  servir();
  let agendado;
  const reconstruir = () => {
    clearTimeout(agendado);
    agendado = setTimeout(() => construir().catch((e) => console.error('✗', e.message ?? e)), 120);
  };
  watch(SRC, { recursive: true }, reconstruir);
  watch(PUBLICO, { recursive: true }, reconstruir);
}
