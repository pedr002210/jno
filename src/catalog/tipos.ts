import type { CategoriaId } from './categorias';

/**
 * Produto como ele é publicado no site.
 *
 * IMPORTANTE: este é o ÚNICO formato de produto enviado ao navegador.
 * Custo (Vl. Custo) e TABELA 2 nunca fazem parte dele: são descartados
 * na importação (scripts/importar-tabela.ts).
 */
export interface Produto {
  /** Cód. Interno do Futura. Único por produto. */
  codigo: string;
  /** Cód. de Barras (pode ser vazio). */
  codigoBarras: string;
  /** Unidade de venda (UNIDADE, CAIXA, DUZIA...). */
  unidade: string;
  /** Descrição exatamente como no cadastro (apenas espaços extras removidos). */
  descricao: string;
  /** Marca exatamente como no cadastro ('' quando não informada). */
  marca: string;
  /** Categoria derivada da descrição (ver categorias.ts). */
  categoria: CategoriaId;
  /** Preço da coluna TABELA, em centavos. 0 = preço sob consulta. */
  precoCentavos: number;
  /**
   * Reservado para a futura integração com o Futura Sistemas.
   * Ausente na tabela atual; quando informado, 0 indica produto sem estoque.
   */
  estoque?: number;
}

/** Arquivo de catálogo público (src/data/catalogo.json → dist/catalogo.js). */
export interface Catalogo {
  versao: 1;
  /** Data/hora (ISO) em que o catálogo foi gerado. */
  geradoEm: string;
  /** De onde vieram os dados (ex.: "tabela.html"). */
  origem: string;
  totalProdutos: number;
  produtos: Produto[];
}

/** Únicas chaves permitidas em um produto publicado. Usado nas verificações de segurança. */
export const CAMPOS_PUBLICOS_PRODUTO = [
  'codigo',
  'codigoBarras',
  'unidade',
  'descricao',
  'marca',
  'categoria',
  'precoCentavos',
  'estoque',
] as const;

export const CAMPOS_PUBLICOS_CATALOGO = ['versao', 'geradoEm', 'origem', 'totalProdutos', 'produtos'] as const;
