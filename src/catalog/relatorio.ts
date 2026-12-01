/**
 * Relatório de conferência gerado a cada importação.
 * Aponta pontos do cadastro que merecem revisão no Futura. Nada aqui altera os dados:
 * o site publica exatamente o que está na tabela.
 */
import { CATEGORIAS } from './categorias';
import { formatarPreco } from '../lib/dinheiro';
import type { Produto } from './tipos';
import type { ResultadoImportacao } from './importacao';

const PISTAS_DE_MARCA: Array<[string, RegExp]> = [
  ['APPLE', /\b(IPHONE|IPAD|APPLE)\b/],
  ['SAMSUNG', /\b(SAMS|SAM|SAMSUNG|GALAXY)\b/],
  ['MOTOROLA', /\b(MOTO|MOTOROLA)\b/],
  ['XIAOMI', /\b(XIAOMI|XIOMI|REDMI|POCO|MI)\b/],
  ['LG', /\bLG\b/],
  ['REALME', /\bREALME\b/],
  ['INFINIX', /\bINFINIX\b/],
  ['HONOR', /\bHONOR\b/],
];

/** Marca(s) que a descrição sugere, quando a descrição cita um modelo conhecido. */
export function marcasSugeridas(descricao: string): string[] {
  return PISTAS_DE_MARCA.filter(([, regra]) => regra.test(descricao)).map(([marca]) => marca);
}

export function possivelMarcaTrocada(p: Produto): string[] | null {
  if (!p.marca) return null;
  const sugeridas = marcasSugeridas(p.descricao);
  if (sugeridas.length === 0 || sugeridas.includes(p.marca)) return null;
  if (p.marca === 'POCO' && sugeridas.includes('XIAOMI')) return null;
  return sugeridas;
}

function tabela(cabecalho: string[], linhas: string[][]): string {
  const esc = (s: string) => s.replace(/\|/g, '\\|');
  return [
    `| ${cabecalho.join(' | ')} |`,
    `| ${cabecalho.map(() => '---').join(' | ')} |`,
    ...linhas.map((l) => `| ${l.map(esc).join(' | ')} |`),
  ].join('\n');
}

export function gerarRelatorio(resultado: ResultadoImportacao): string {
  const { catalogo } = resultado;
  const produtos = catalogo.produtos;
  const data = new Date(catalogo.geradoEm).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

  const porCategoria = CATEGORIAS.map((c) => [c.nome, String(produtos.filter((p) => p.categoria === c.id).length)]).filter(
    ([, n]) => n !== '0',
  );
  const marcas = new Map<string, number>();
  for (const p of produtos) marcas.set(p.marca || '(sem marca)', (marcas.get(p.marca || '(sem marca)') ?? 0) + 1);
  const porMarca = [...marcas.entries()].sort((a, b) => b[1] - a[1]).map(([m, n]) => [m, String(n)]);

  const semPreco = produtos.filter((p) => p.precoCentavos === 0);
  const outrasUnidades = produtos.filter((p) => p.unidade !== 'UNIDADE');
  const trocadas = produtos
    .map((p) => ({ p, sugeridas: possivelMarcaTrocada(p) }))
    .filter((x): x is { p: Produto; sugeridas: string[] } => x.sugeridas !== null);
  const descricoes = new Map<string, Produto[]>();
  for (const p of produtos) descricoes.set(p.descricao, [...(descricoes.get(p.descricao) ?? []), p]);
  const repetidas = [...descricoes.values()].filter((l) => l.length > 1);
  const outros = produtos.filter((p) => p.categoria === 'outros');

  const partes: string[] = [];
  partes.push(`# Relatório de importação do catálogo`);
  partes.push(`Gerado em ${data} a partir de \`${catalogo.origem}\`.`);
  partes.push(
    [
      `- **Produtos importados:** ${produtos.length} (todas as linhas da tabela)`,
      `- **Preço publicado:** somente a coluna TABELA`,
      `- **Colunas descartadas (não vão para o site):** ${resultado.colunasIgnoradas.join(', ') || 'nenhuma'}`,
      `- **Descrições com espaços extras removidos:** ${resultado.descricoesComEspacosAjustados} (o texto não foi alterado)`,
    ].join('\n'),
  );

  partes.push(`## Produtos por categoria\nA categoria é definida pelo início da descrição (regras em \`src/catalog/categorias.ts\`).\n\n${tabela(['Categoria', 'Produtos'], porCategoria)}`);
  if (outros.length > 0) {
    partes.push(`### Produtos sem categoria definida\n${tabela(['Cód.', 'Descrição'], outros.map((p) => [p.codigo, p.descricao]))}`);
  }
  partes.push(`## Produtos por marca\n${tabela(['Marca', 'Produtos'], porMarca)}`);

  partes.push(
    `## Pontos para revisar no Futura\n` +
      `Estes itens foram publicados exatamente como estão na tabela. Corrija no cadastro e reimporte, se for o caso.`,
  );
  partes.push(
    `### Preço zerado na coluna TABELA (${semPreco.length})\nNo site aparecem como "Preço sob consulta", com um botão para perguntar pelo WhatsApp.\n\n` +
      tabela(['Cód.', 'Descrição', 'Marca'], semPreco.map((p) => [p.codigo, p.descricao, p.marca || '—'])),
  );
  partes.push(
    `### Marca possivelmente trocada (${trocadas.length})\nA descrição cita um modelo de outra marca. Isso afeta o filtro por marca; a busca por texto encontra o produto mesmo assim.\n\n` +
      tabela(
        ['Cód.', 'Descrição', 'Marca no cadastro', 'A descrição sugere'],
        trocadas.map(({ p, sugeridas }) => [p.codigo, p.descricao, p.marca, sugeridas.join(', ')]),
      ),
  );
  partes.push(
    `### Descrições repetidas em códigos diferentes (${repetidas.length})\n` +
      tabela(
        ['Descrição', 'Códigos e preços'],
        repetidas.map((l) => [l[0].descricao, l.map((p) => `${p.codigo} (${formatarPreco(p.precoCentavos)})`).join(', ')]),
      ),
  );
  partes.push(
    `### Vendidos em outra unidade (${outrasUnidades.length})\nO site mostra "Preço por caixa" ou "Preço por dúzia" nesses itens.\n\n` +
      tabela(['Cód.', 'Descrição', 'Unidade'], outrasUnidades.map((p) => [p.codigo, p.descricao, p.unidade])),
  );
  return partes.join('\n\n') + '\n';
}
