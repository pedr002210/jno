/**
 * Importa a tabela exportada do Futura Sistemas e gera o catálogo público.
 *
 * Uso:  npm run importar            (lê dados/tabela.html)
 *       npx tsx scripts/importar-tabela.ts caminho/para/tabela.html
 *
 * Saídas:
 *  - src/data/catalogo.json     catálogo público (sem custo e sem TABELA 2)
 *  - relatorio-importacao.md    conferência para revisar no Futura
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodificarArquivo, ErroImportacao, importarTabela } from '../src/catalog/importacao';
import { gerarRelatorio } from '../src/catalog/relatorio';
import { CAMPOS_PUBLICOS_PRODUTO } from '../src/catalog/tipos';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function principal() {
  const arquivo = path.resolve(process.argv[2] ?? path.join(RAIZ, 'dados', 'tabela.html'));
  let bytes: Uint8Array;
  try {
    bytes = await readFile(arquivo);
  } catch {
    console.error(`\n✗ Não encontrei a tabela em: ${arquivo}\n  Exporte a tabela do Futura e salve como dados/tabela.html.\n`);
    process.exit(1);
  }

  const resultado = importarTabela(decodificarArquivo(bytes), { origem: path.basename(arquivo) });
  const { catalogo } = resultado;

  // Defesa extra: só campos públicos podem sair daqui.
  const permitidos = new Set<string>(CAMPOS_PUBLICOS_PRODUTO);
  for (const produto of catalogo.produtos) {
    for (const chave of Object.keys(produto)) {
      if (!permitidos.has(chave)) throw new Error(`Campo não permitido no catálogo público: ${chave}`);
    }
  }

  await writeFile(path.join(RAIZ, 'src', 'data', 'catalogo.json'), JSON.stringify(catalogo, null, 1) + '\n', 'utf8');
  await writeFile(path.join(RAIZ, 'relatorio-importacao.md'), gerarRelatorio(resultado), 'utf8');

  const semPreco = catalogo.produtos.filter((p) => p.precoCentavos === 0).length;
  console.log(`\n✓ ${catalogo.totalProdutos} produtos importados de ${path.basename(arquivo)}`);
  console.log(`  Preço: coluna TABELA. Descartadas: ${resultado.colunasIgnoradas.join(', ') || 'nenhuma'}.`);
  if (semPreco > 0) console.log(`  ${semPreco} produto(s) com TABELA zerada aparecerão como "Preço sob consulta".`);
  console.log(`  Catálogo: src/data/catalogo.json · Conferência: relatorio-importacao.md\n`);
}

principal().catch((erro) => {
  if (erro instanceof ErroImportacao) {
    console.error(`\n✗ ${erro.message}\n\nNada foi alterado no site. Corrija a tabela e rode a importação de novo.\n`);
  } else {
    console.error('\n✗ Erro inesperado na importação:', erro);
  }
  process.exit(1);
});
