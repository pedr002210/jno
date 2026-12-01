#!/usr/bin/env node
/**
 * Gera site-districell.html: o site inteiro num único arquivo (catálogo, logo e fontes dentro),
 * que abre com dois cliques, sem descompactar nada e sem servidor.
 *
 * Uso: npm run build && npm run arquivo-unico
 *
 * Para publicar na internet, prefira a pasta dist/ (carrega mais rápido nas visitas seguintes).
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(RAIZ, 'dist');
const SAIDA = path.join(RAIZ, 'site-districell.html');

const embutir = async (arquivo, tipo) => `data:${tipo};base64,${(await readFile(path.join(DIST, arquivo))).toString('base64')}`;
// Dentro de <script> e <style> o navegador encerra o bloco ao ver "</script" ou "</style".
const seguroScript = (js) => js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const seguroEstilo = (css) => css.replace(/<\/style/gi, '<\\/style');

const html = await readFile(path.join(DIST, 'index.html'), 'utf8');
const arquivoCss = html.match(/<link rel="stylesheet" href="([^"]+)"/)?.[1];
const arquivoJs = html.match(/<script defer src="(assets\/app-[^"]+\.js)"/)?.[1];
if (!arquivoCss || !arquivoJs) throw new Error('dist/index.html fora do esperado: rode npm run build antes.');

let css = await readFile(path.join(DIST, arquivoCss), 'utf8');
const fontes = [...new Set([...css.matchAll(/url\(\s*["']?\.\/fonts\/([\w.-]+\.woff)["']?\s*\)/g)].map((m) => m[1]))];
for (const fonte of fontes) {
  const uri = await embutir(`assets/fonts/${fonte}`, 'font/woff');
  css = css.replace(new RegExp(`url\\(\\s*["']?\\./fonts/${fonte.replace(/[.]/g, '\\.')}["']?\\s*\\)`, 'g'), `url("${uri}")`);
}

let js = await readFile(path.join(DIST, arquivoJs), 'utf8');
for (const logo of ['assets/marca/logo-districell-claro.png', 'assets/marca/logo-districell.png']) {
  if (!js.includes(logo)) throw new Error(`Logo não encontrado no código: ${logo}`);
  js = js.split(logo).join(await embutir(logo, 'image/png'));
}
const catalogo = await readFile(path.join(DIST, 'catalogo.js'), 'utf8');
const icone = await embutir('favicon.png', 'image/png');

const unico = html
  .replace(/\s*<link rel="preload"[^>]*>/g, '')
  .replace(/\s*<link rel="apple-touch-icon"[^>]*>/g, '')
  .replace(/\s*<link rel="icon"[^>]*sizes="192x192"[^>]*>/g, '')
  .replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="${icone}" type="image/png" />`)
  .replace(/<link rel="stylesheet" href="[^"]+" \/>/, () => `<style>${seguroEstilo(css)}</style>`)
  .replace(/\s*<script defer src="[^"]+"><\/script>/g, '')
  .replace('</body>', () => `<script>${seguroScript(catalogo)}</script>\n<script>${seguroScript(js)}</script>\n</body>`);

await writeFile(SAIDA, unico, 'utf8');
console.log(`✓ ${path.basename(SAIDA)} gerado (${Math.round(Buffer.byteLength(unico) / 1024)} KB, ${fontes.length} fontes embutidas)`);
