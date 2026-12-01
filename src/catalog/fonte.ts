/**
 * Fonte de dados do catálogo.
 *
 * O site não sabe de onde os produtos vêm: ele pede um `Catalogo` para a
 * `fonteAtiva`. Hoje a fonte é o arquivo `catalogo.js`, gerado a partir da
 * tabela.html exportada do Futura (npm run atualizar).
 *
 * PARA INTEGRAR COM O FUTURA SISTEMAS NO FUTURO
 * Crie uma nova fonte que implemente `FonteCatalogo` (por exemplo, lendo um
 * endpoint que exporte produtos, preços e estoque), converta os dados para o
 * formato `Produto` (sem custo e sem TABELA 2) e troque `fonteAtiva` abaixo.
 * Nenhuma tela do site precisa mudar.
 */
import { ehCategoriaValida, categorizar } from './categorias';
import type { Catalogo, Produto } from './tipos';

export interface FonteCatalogo {
  nome: string;
  carregar(): Promise<Catalogo>;
}

declare global {
  interface Window {
    DISTRICELL_CATALOGO?: unknown;
  }
}

export class ErroCatalogo extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroCatalogo';
  }
}

/** Confere a estrutura recebida e descarta produtos malformados. */
export function validarCatalogo(dados: unknown): Catalogo {
  if (!dados || typeof dados !== 'object') throw new ErroCatalogo('Catálogo vazio ou ilegível.');
  const bruto = dados as Partial<Catalogo>;
  if (!Array.isArray(bruto.produtos)) throw new ErroCatalogo('Catálogo sem lista de produtos.');
  const produtos: Produto[] = [];
  const vistos = new Set<string>();
  for (const item of bruto.produtos as unknown[]) {
    const p = item as Partial<Produto>;
    if (
      typeof p?.codigo !== 'string' ||
      p.codigo === '' ||
      vistos.has(p.codigo) ||
      typeof p.descricao !== 'string' ||
      typeof p.precoCentavos !== 'number' ||
      !Number.isFinite(p.precoCentavos) ||
      p.precoCentavos < 0
    ) {
      continue;
    }
    vistos.add(p.codigo);
    produtos.push({
      codigo: p.codigo,
      codigoBarras: typeof p.codigoBarras === 'string' ? p.codigoBarras : '',
      unidade: typeof p.unidade === 'string' && p.unidade ? p.unidade : 'UNIDADE',
      descricao: p.descricao,
      marca: typeof p.marca === 'string' ? p.marca : '',
      categoria: typeof p.categoria === 'string' && ehCategoriaValida(p.categoria) ? p.categoria : categorizar(p.descricao),
      precoCentavos: Math.round(p.precoCentavos),
      ...(typeof p.estoque === 'number' ? { estoque: p.estoque } : {}),
    });
  }
  if (produtos.length === 0) throw new ErroCatalogo('Nenhum produto válido no catálogo.');
  return {
    versao: 1,
    geradoEm: typeof bruto.geradoEm === 'string' ? bruto.geradoEm : '',
    origem: typeof bruto.origem === 'string' ? bruto.origem : '',
    totalProdutos: produtos.length,
    produtos,
  };
}

/** Fonte atual: catalogo.js carregado pela página (funciona até abrindo o arquivo direto do disco). */
export const fonteArquivoEstatico: FonteCatalogo = {
  nome: 'Tabela exportada do Futura (catalogo.js)',
  async carregar() {
    const dados = window.DISTRICELL_CATALOGO;
    if (dados === undefined) {
      throw new ErroCatalogo('O arquivo de produtos (catalogo.js) não carregou. Verifique a conexão e tente de novo.');
    }
    return validarCatalogo(dados);
  },
};

export const fonteAtiva: FonteCatalogo = fonteArquivoEstatico;
