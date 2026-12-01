/**
 * Importação da tabela exportada do Futura Sistemas (tabela.html).
 *
 * Regras:
 *  - Todos os produtos são importados; nenhum é inventado, excluído ou alterado.
 *    Só espaços sobrando nas pontas e espaços duplicados são removidos.
 *  - O preço publicado vem EXCLUSIVAMENTE da coluna "TABELA".
 *  - As colunas "Vl. Custo" e "TABELA 2" são lidas apenas para serem descartadas:
 *    nenhum valor delas entra no catálogo público.
 *  - Qualquer linha com problema interrompe a importação com uma mensagem clara,
 *    para que nenhum produto suma do site sem aviso.
 */
import { categorizar } from './categorias';
import { converterPrecoBR } from '../lib/dinheiro';
import type { Catalogo, Produto } from './tipos';

const ENTIDADES: Record<string, string> = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
  aacute: 'á', agrave: 'à', acirc: 'â', atilde: 'ã', auml: 'ä',
  eacute: 'é', egrave: 'è', ecirc: 'ê', iacute: 'í', ocirc: 'ô',
  oacute: 'ó', otilde: 'õ', uacute: 'ú', uuml: 'ü', ccedil: 'ç',
  Aacute: 'Á', Agrave: 'À', Acirc: 'Â', Atilde: 'Ã', Eacute: 'É',
  Ecirc: 'Ê', Iacute: 'Í', Oacute: 'Ó', Ocirc: 'Ô', Otilde: 'Õ',
  Uacute: 'Ú', Ccedil: 'Ç', ordm: 'º', ordf: 'ª', deg: '°',
};

export function decodificarEntidades(texto: string): string {
  return texto.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (inteiro, nome: string) => {
    if (nome[0] === '#') {
      const codigo = nome[1] === 'x' || nome[1] === 'X' ? parseInt(nome.slice(2), 16) : parseInt(nome.slice(1), 10);
      return Number.isFinite(codigo) ? String.fromCodePoint(codigo) : inteiro;
    }
    return ENTIDADES[nome] ?? inteiro;
  });
}

/** Remove espaços nas pontas e espaços repetidos (inclusive &nbsp;). */
export function limparTexto(texto: string): string {
  return texto.replace(/[\s ]+/g, ' ').trim();
}

/**
 * Extrai as linhas de todas as tabelas do HTML como listas de textos.
 * Tolerante a tags internas (<font>, <b>...) e a fechamentos omitidos.
 */
export function extrairLinhasTabela(html: string): string[][] {
  const semComentarios = html.replace(/<!--[\s\S]*?-->/g, '');
  const pedacos = semComentarios.split(/<tr\b[^>]*>/i).slice(1);
  const linhas: string[][] = [];
  const reCelula = /<(td|th)\b[^>]*>([\s\S]*?)(?=<\/?(?:td|th|tr|table|tbody|thead|tfoot)\b|$)/gi;
  for (const pedaco of pedacos) {
    const conteudo = pedaco.split(/<\/tr\s*>/i)[0];
    const celulas: string[] = [];
    for (const m of conteudo.matchAll(reCelula)) {
      const semTags = m[2].replace(/<[^>]*>/g, '');
      celulas.push(limparTexto(decodificarEntidades(semTags)));
    }
    if (celulas.length > 0) linhas.push(celulas);
  }
  return linhas;
}

export function normalizarCabecalho(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

type Campo = 'codigo' | 'codigoBarras' | 'unidade' | 'descricao' | 'marca' | 'tabela';

const NOMES_COLUNAS: Record<Campo, string[]> = {
  codigo: ['cod interno', 'codigo interno', 'codigo'],
  codigoBarras: ['cod de barras', 'codigo de barras', 'cod barras', 'ean'],
  unidade: ['unidade', 'un', 'und'],
  descricao: ['descricao', 'produto'],
  marca: ['marca'],
  tabela: ['tabela'],
};

/** Colunas que existem na tabela mas NUNCA podem ser publicadas. */
export const COLUNAS_PROIBIDAS = ['vl custo', 'tabela 2'];

export interface MapaColunas {
  indices: Record<Campo, number>;
  ignoradas: string[];
}

export function mapearColunas(cabecalho: string[]): MapaColunas {
  const normalizado = cabecalho.map(normalizarCabecalho);
  const indices = {} as Record<Campo, number>;
  for (const campo of Object.keys(NOMES_COLUNAS) as Campo[]) {
    indices[campo] = normalizado.findIndex((n) => NOMES_COLUNAS[campo].includes(n));
  }
  const faltando = (['codigo', 'descricao', 'tabela'] as Campo[]).filter((c) => indices[c] < 0);
  if (faltando.length > 0) {
    throw new Error(
      `Coluna(s) obrigatória(s) não encontrada(s): ${faltando.join(', ')}. ` +
        `Cabeçalho lido: ${cabecalho.join(' | ')}`,
    );
  }
  const usados = new Set(Object.values(indices));
  const ignoradas = cabecalho.filter((_, i) => !usados.has(i));
  return { indices, ignoradas };
}

export interface ResultadoImportacao {
  catalogo: Catalogo;
  /** Ajustes de espaço feitos nas descrições (para o relatório). */
  descricoesComEspacosAjustados: number;
  colunasIgnoradas: string[];
}

export class ErroImportacao extends Error {
  constructor(public readonly problemas: string[]) {
    super(`A importação foi interrompida (${problemas.length} problema(s)):\n- ${problemas.slice(0, 30).join('\n- ')}`);
    this.name = 'ErroImportacao';
  }
}

export function importarTabela(html: string, opcoes: { origem: string; agora?: Date }): ResultadoImportacao {
  const linhas = extrairLinhasTabela(html);
  const indiceCabecalho = linhas.findIndex((l) => l.some((c) => normalizarCabecalho(c) === 'tabela'));
  if (indiceCabecalho < 0) throw new ErroImportacao(['Não encontrei o cabeçalho com a coluna "TABELA".']);

  const cabecalho = linhas[indiceCabecalho];
  const { indices, ignoradas } = mapearColunas(cabecalho);
  const brutas = extrairCelulasBrutas(html, indiceCabecalho);
  const problemas: string[] = [];
  const produtos: Produto[] = [];
  const codigosVistos = new Map<string, number>();
  let ajustadas = 0;

  linhas.slice(indiceCabecalho + 1).forEach((celulas, i) => {
    const numeroLinha = i + 1; // 1ª linha de produto = 1
    if (celulas.every((c) => c === '')) return; // linha totalmente vazia
    if (celulas.length !== cabecalho.length) {
      problemas.push(`Linha ${numeroLinha}: esperava ${cabecalho.length} colunas e encontrei ${celulas.length}.`);
      return;
    }
    const ler = (campo: Campo) => (indices[campo] >= 0 ? celulas[indices[campo]] : '');
    const codigo = ler('codigo');
    const descricao = ler('descricao');
    if (!codigo) problemas.push(`Linha ${numeroLinha}: Cód. Interno vazio.`);
    if (!descricao) problemas.push(`Linha ${numeroLinha} (cód. ${codigo || '?'}): descrição vazia.`);

    let precoCentavos = 0;
    try {
      precoCentavos = converterPrecoBR(ler('tabela'));
    } catch (erro) {
      problemas.push(`Linha ${numeroLinha} (cód. ${codigo}): preço da coluna TABELA inválido (${(erro as Error).message}).`);
    }

    if (codigo) {
      const anterior = codigosVistos.get(codigo);
      if (anterior !== undefined) {
        problemas.push(`Linha ${numeroLinha}: Cód. Interno ${codigo} repetido (já usado na linha ${anterior}).`);
      }
      codigosVistos.set(codigo, numeroLinha);
    }

    const descricaoBruta = brutas[i]?.[indices.descricao];
    if (descricaoBruta !== undefined && descricaoBruta !== descricao) ajustadas++;

    produtos.push({
      codigo,
      codigoBarras: ler('codigoBarras'),
      unidade: ler('unidade') || 'UNIDADE',
      descricao,
      marca: ler('marca'),
      categoria: categorizar(descricao),
      precoCentavos,
    });
  });

  if (problemas.length > 0) throw new ErroImportacao(problemas);
  if (produtos.length === 0) throw new ErroImportacao(['Nenhum produto encontrado na tabela.']);

  return {
    catalogo: {
      versao: 1,
      geradoEm: (opcoes.agora ?? new Date()).toISOString(),
      origem: opcoes.origem,
      totalProdutos: produtos.length,
      produtos,
    },
    descricoesComEspacosAjustados: ajustadas,
    colunasIgnoradas: ignoradas,
  };
}

/** Texto das células sem a limpeza de espaços (só para contar ajustes no relatório). */
function extrairCelulasBrutas(html: string, indiceCabecalho: number): string[][] {
  const pedacos = html.replace(/<!--[\s\S]*?-->/g, '').split(/<tr\b[^>]*>/i).slice(1);
  const reCelula = /<(td|th)\b[^>]*>([\s\S]*?)(?=<\/?(?:td|th|tr|table|tbody|thead|tfoot)\b|$)/gi;
  return pedacos
    .map((p) => [...p.split(/<\/tr\s*>/i)[0].matchAll(reCelula)].map((m) => decodificarEntidades(m[2].replace(/<[^>]*>/g, ''))))
    .filter((l) => l.length > 0)
    .slice(indiceCabecalho + 1);
}

/** Lê um arquivo exportado: UTF-8 quando válido; senão Windows-1252 (padrão de exportações antigas). */
export function decodificarArquivo(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
