/**
 * Regras do carrinho (funções puras, sem React).
 *
 * O carrinho guarda só { código, quantidade }. Preço e descrição são sempre lidos
 * do catálogo atual, então o cliente nunca vê um preço antigo salvo no navegador.
 */
import type { Produto } from '../catalog/tipos';

export const QUANTIDADE_MINIMA = 1;
export const QUANTIDADE_MAXIMA = 999;
export const CHAVE_ARMAZENAMENTO = 'districell:carrinho:v1';

export interface ItemCarrinho {
  codigo: string;
  quantidade: number;
}

export interface LinhaCarrinho {
  produto: Produto;
  quantidade: number;
  subtotalCentavos: number;
}

export interface ResumoCarrinho {
  linhas: LinhaCarrinho[];
  totalCentavos: number;
  /** Soma das quantidades. */
  totalUnidades: number;
  /** Códigos salvos que não existem mais no catálogo. */
  indisponiveis: string[];
}

export function limitarQuantidade(valor: number): number {
  if (!Number.isFinite(valor)) return QUANTIDADE_MINIMA;
  return Math.min(QUANTIDADE_MAXIMA, Math.max(QUANTIDADE_MINIMA, Math.floor(valor)));
}

export function adicionarItem(itens: ItemCarrinho[], codigo: string, quantidade: number): ItemCarrinho[] {
  const qtd = limitarQuantidade(quantidade);
  const existente = itens.find((i) => i.codigo === codigo);
  if (existente) {
    return itens.map((i) => (i.codigo === codigo ? { ...i, quantidade: limitarQuantidade(i.quantidade + qtd) } : i));
  }
  return [...itens, { codigo, quantidade: qtd }];
}

export function definirQuantidade(itens: ItemCarrinho[], codigo: string, quantidade: number): ItemCarrinho[] {
  return itens.map((i) => (i.codigo === codigo ? { ...i, quantidade: limitarQuantidade(quantidade) } : i));
}

export function removerItem(itens: ItemCarrinho[], codigo: string): ItemCarrinho[] {
  return itens.filter((i) => i.codigo !== codigo);
}

/** Junta o carrinho salvo com o catálogo atual e calcula subtotais e total. */
export function resumir(itens: ItemCarrinho[], produtosPorCodigo: Map<string, Produto>): ResumoCarrinho {
  const linhas: LinhaCarrinho[] = [];
  const indisponiveis: string[] = [];
  let totalCentavos = 0;
  let totalUnidades = 0;
  for (const item of itens) {
    const produto = produtosPorCodigo.get(item.codigo);
    if (!produto || produto.precoCentavos <= 0 || produto.estoque === 0) {
      indisponiveis.push(item.codigo);
      continue;
    }
    const subtotalCentavos = produto.precoCentavos * item.quantidade;
    linhas.push({ produto, quantidade: item.quantidade, subtotalCentavos });
    totalCentavos += subtotalCentavos;
    totalUnidades += item.quantidade;
  }
  return { linhas, totalCentavos, totalUnidades, indisponiveis };
}

/** Lê o carrinho salvo, descartando qualquer dado inválido ou corrompido. */
export function desserializar(texto: string | null): ItemCarrinho[] {
  if (!texto) return [];
  try {
    const dados: unknown = JSON.parse(texto);
    const lista = (dados as { itens?: unknown })?.itens;
    if (!Array.isArray(lista)) return [];
    const vistos = new Set<string>();
    const itens: ItemCarrinho[] = [];
    for (const bruto of lista) {
      const codigo = (bruto as ItemCarrinho)?.codigo;
      const quantidade = Number((bruto as ItemCarrinho)?.quantidade);
      if (typeof codigo !== 'string' || codigo === '' || vistos.has(codigo) || !Number.isFinite(quantidade)) continue;
      vistos.add(codigo);
      itens.push({ codigo, quantidade: limitarQuantidade(quantidade) });
    }
    return itens;
  } catch {
    return [];
  }
}

export function serializar(itens: ItemCarrinho[]): string {
  return JSON.stringify({ versao: 1, itens });
}
