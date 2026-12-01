#!/usr/bin/env node
/**
 * Publica o site no GitHub Pages: gera dist/ e envia o conteúdo para o branch gh-pages
 * do mesmo repositório (o GitHub Pages serve esse branch).
 *
 * Uso: npm run publicar-github
 * Requer git com permissão de envio (push) para o repositório configurado como "origin".
 */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const git = (args, cwd = RAIZ) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

const origem = git(['config', '--get', 'remote.origin.url']);
// Texto opcional para o fim da mensagem do commit (ex.: créditos de coautoria).
const rodape = process.env.RODAPE_COMMIT ? `\n\n${process.env.RODAPE_COMMIT}` : '';
let versao = 'sem commit';
try {
  versao = git(['rev-parse', '--short', 'HEAD']);
} catch {
  // repositório ainda sem commits
}

console.log('Gerando o site...');
execFileSync(process.execPath, [path.join(RAIZ, 'scripts', 'build.mjs')], { cwd: RAIZ, stdio: 'inherit' });

const temporaria = mkdtempSync(path.join(os.tmpdir(), 'districell-pages-'));
try {
  cpSync(path.join(RAIZ, 'dist'), temporaria, { recursive: true });
  writeFileSync(path.join(temporaria, '.nojekyll'), ''); // o GitHub Pages serve os arquivos como estão
  git(['init', '-q', '-b', 'gh-pages'], temporaria);
  git(['add', '-A'], temporaria);
  git(
    [
      '-c', `user.name=${git(['config', 'user.name']) || 'Districell'}`,
      '-c', `user.email=${git(['config', 'user.email']) || 'site@districell.invalid'}`,
      'commit', '-q', '-m', `Publica o site (gerado a partir de ${versao})${rodape}`,
    ],
    temporaria,
  );
  console.log(`Enviando para o branch gh-pages de ${origem}...`);
  execFileSync('git', ['push', '--force', origem, 'gh-pages'], { cwd: temporaria, stdio: 'inherit' });
  console.log('\n✓ Site enviado. O GitHub Pages atualiza em cerca de um minuto.\n');
} finally {
  rmSync(temporaria, { recursive: true, force: true });
}
