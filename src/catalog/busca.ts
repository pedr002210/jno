/**
 * Busca do catálogo: por descrição, marca, modelo, código interno e código de barras.
 *
 * - Ignora acentos, maiúsculas e pontuação ("Câmera" = "camera", "TIPO-C" = "tipo c").
 * - Todas as palavras digitadas precisam aparecer (busca "E"), em qualquer ordem.
 * - Modelos funcionam com ou sem espaço: "a15" = "a 15", "13 pro max" = "13promax".
 * - Abreviações usadas no cadastro também valem: "samsung" encontra "SAMS"/"SAM",
 *   "xiaomi" encontra "REDMI"/"XIOMI", "motorola" encontra "MOTO", "apple" encontra "IPHONE".
 */
import type { CategoriaId } from './categorias';
import type { Produto } from './tipos';

export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Palavras do cadastro que também devem responder pelo nome completo da marca. */
const APELIDOS: Record<string, string> = {
  sams: 'samsung',
  sam: 'samsung',
  galaxy: 'samsung',
  xiomi: 'xiaomi',
  redmi: 'xiaomi',
  poco: 'xiaomi',
  moto: 'motorola',
  iphone: 'apple',
  ipad: 'apple',
};

/** Erros de digitação comuns na busca. */
const CORRECOES: Record<string, string> = {
  sansung: 'samsung',
  samsumg: 'samsung',
  samsug: 'samsung',
  xaomi: 'xiaomi',
  xiaome: 'xiaomi',
  motorolla: 'motorola',
  ifone: 'iphone',
  aifone: 'iphone',
  iphome: 'iphone',
  bateira: 'bateria',
  baterias: 'bateria',
  telas: 'tela',
  tampas: 'tampa',
  placas: 'placa',
  conectores: 'conector',
  gavetas: 'gaveta',
};

// "pro" NÃO entra aqui: faz parte de modelos (IPHONE 13 PRO).
const PALAVRAS_VAZIAS = new Set(['de', 'da', 'do', 'das', 'dos', 'para', 'pra', 'com', 'e', 'o', 'a', 'p']);

export interface ProdutoIndexado {
  produto: Produto;
  /** " palavra1 palavra2 ... " (com espaços nas pontas para casar início de palavra). */
  texto: string;
  /** Texto sem espaços, para casar modelos digitados juntos ("13promax"). */
  compacto: string;
  /** Chave de ordenação por nome. */
  nome: string;
}

export function indexarProduto(produto: Produto): ProdutoIndexado {
  const base = normalizar(`${produto.descricao} ${produto.marca}`);
  const apelidos = base
    .split(' ')
    .map((p) => APELIDOS[p])
    .filter(Boolean);
  const texto = ` ${[base, ...new Set(apelidos)].join(' ')} `;
  return { produto, texto, compacto: base.replace(/ /g, ''), nome: produto.descricao };
}

export function indexar(produtos: Produto[]): ProdutoIndexado[] {
  return produtos.map(indexarProduto);
}

/**
 * Transforma a busca em termos.
 * "Tela p/ Samsung A 15" -> ["tela", "samsung", "a15"]
 */
export function termosDaBusca(busca: string): string[] {
  const palavras = normalizar(busca).split(' ').filter(Boolean).map((p) => CORRECOES[p] ?? p);
  const termos: string[] = [];
  for (let i = 0; i < palavras.length; i++) {
    const atual = palavras[i];
    const proxima = palavras[i + 1];
    // "a 15" -> "a15", "g 54" -> "g54", "s 20" -> "s20"
    if (proxima && /^[a-z]{1,2}$/.test(atual) && /^\d{1,4}[a-z]?$/.test(proxima)) {
      termos.push(atual + proxima);
      i++;
      continue;
    }
    if (PALAVRAS_VAZIAS.has(atual)) continue;
    termos.push(atual);
  }
  return [...new Set(termos)];
}

/** Pontua o quanto um produto atende a um termo (0 = não atende). */
function pontuarTermo(item: ProdutoIndexado, termo: string): number {
  const { produto } = item;
  if (/^\d+$/.test(termo)) {
    if (produto.codigo === termo || produto.codigoBarras === termo) return 100;
    if (termo.length >= 4 && produto.codigoBarras.includes(termo)) return 6;
    if (termo.length >= 3 && produto.codigo.startsWith(termo)) return 5;
  }
  if (item.texto.includes(` ${termo} `)) return 4; // palavra exata
  if (item.texto.includes(` ${termo}`)) return 3; // início de palavra
  // Modelos com letras e números digitados juntos ou separados: "a15", "13promax", "g54"
  if (/\d/.test(termo) && /[a-z]/.test(termo) && termo.length >= 2 && item.compacto.includes(termo)) return 2;
  // Palavras emendadas: "promax", "altofalante"
  if (termo.length >= 5 && item.compacto.includes(termo)) return 1;
  return 0;
}

export function pontuar(item: ProdutoIndexado, termos: string[], buscaCompacta: string): number {
  let total = 0;
  for (const termo of termos) {
    const p = pontuarTermo(item, termo);
    if (p === 0) return 0;
    total += p;
  }
  if (termos.length > 1 && buscaCompacta.length >= 3 && item.compacto.includes(buscaCompacta)) total += 5;
  return total;
}

export type Ordem = 'relevancia' | 'nome' | 'menor-preco' | 'maior-preco';

export const ORDENS: Array<{ id: Ordem; nome: string }> = [
  { id: 'relevancia', nome: 'Mais relevantes' },
  { id: 'nome', nome: 'Nome (A a Z)' },
  { id: 'menor-preco', nome: 'Menor preço' },
  { id: 'maior-preco', nome: 'Maior preço' },
];

export const SEM_MARCA = '__sem-marca__';

export interface Filtros {
  busca: string;
  categoria: CategoriaId | null;
  /** Marcas exatamente como no cadastro; SEM_MARCA representa marca vazia. */
  marcas: string[];
  ordem: Ordem;
}

const colecao = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });

export function compararPorNome(a: ProdutoIndexado, b: ProdutoIndexado): number {
  return colecao.compare(a.nome, b.nome) || colecao.compare(a.produto.codigo, b.produto.codigo);
}

/** Preço sob consulta (0) vai sempre para o fim nas ordenações por preço. */
function compararPreco(a: ProdutoIndexado, b: ProdutoIndexado, sentido: 1 | -1): number {
  const pa = a.produto.precoCentavos;
  const pb = b.produto.precoCentavos;
  if (pa === 0 || pb === 0) return pa === pb ? compararPorNome(a, b) : pa === 0 ? 1 : -1;
  return (pa - pb) * sentido || compararPorNome(a, b);
}

export interface ResultadoBusca {
  itens: ProdutoIndexado[];
  /** Quantos produtos de cada marca existem nos resultados, ignorando o filtro de marca. */
  contagemMarcas: Map<string, number>;
  /** Quantos produtos de cada categoria existem nos resultados, ignorando o filtro de categoria. */
  contagemCategorias: Map<CategoriaId, number>;
}

export function buscar(indice: ProdutoIndexado[], filtros: Filtros): ResultadoBusca {
  const termos = termosDaBusca(filtros.busca);
  const buscaCompacta = termos.join('');
  const pontos = new Map<ProdutoIndexado, number>();
  const correspondentes = termos.length === 0 ? indice : indice.filter((item) => {
    const p = pontuar(item, termos, buscaCompacta);
    if (p > 0) pontos.set(item, p);
    return p > 0;
  });

  const marcas = new Set(filtros.marcas);
  const passaMarca = (item: ProdutoIndexado) =>
    marcas.size === 0 || marcas.has(item.produto.marca === '' ? SEM_MARCA : item.produto.marca);
  const passaCategoria = (item: ProdutoIndexado) => !filtros.categoria || item.produto.categoria === filtros.categoria;

  const contagemMarcas = new Map<string, number>();
  const contagemCategorias = new Map<CategoriaId, number>();
  const itens: ProdutoIndexado[] = [];
  for (const item of correspondentes) {
    const okMarca = passaMarca(item);
    const okCategoria = passaCategoria(item);
    if (okCategoria) {
      const chave = item.produto.marca === '' ? SEM_MARCA : item.produto.marca;
      contagemMarcas.set(chave, (contagemMarcas.get(chave) ?? 0) + 1);
    }
    if (okMarca) {
      contagemCategorias.set(item.produto.categoria, (contagemCategorias.get(item.produto.categoria) ?? 0) + 1);
    }
    if (okMarca && okCategoria) itens.push(item);
  }

  const ordem = filtros.ordem === 'relevancia' && termos.length === 0 ? 'nome' : filtros.ordem;
  itens.sort((a, b) => {
    switch (ordem) {
      case 'relevancia':
        return (pontos.get(b) ?? 0) - (pontos.get(a) ?? 0) || compararPorNome(a, b);
      case 'menor-preco':
        return compararPreco(a, b, 1);
      case 'maior-preco':
        return compararPreco(a, b, -1);
      default:
        return compararPorNome(a, b);
    }
  });

  return { itens, contagemMarcas, contagemCategorias };
}
