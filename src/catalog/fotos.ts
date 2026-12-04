/**
 * Fotos dos produtos.
 *
 * Cada foto fica em public/assets/produtos com o Cód. Interno como nome:
 *   assets/produtos/<codigo>.webp    -> foto grande (até 500 px), usada ao ampliar
 *   assets/produtos/p/<codigo>.webp  -> miniatura (160 px), usada nas listas e no carrinho
 *
 * O build (scripts/build.mjs) confere quais códigos têm foto e publica a lista
 * em window.DISTRICELL_FOTOS, junto com o catálogo. Produto sem foto mostra o
 * ícone da categoria. Para incluir ou trocar fotos, use scripts/fotos.py.
 */

declare global {
  interface Window {
    DISTRICELL_FOTOS?: unknown;
  }
}

let comFoto: Set<string> | null = null;

function codigosComFoto(): Set<string> {
  if (!comFoto) {
    const lista = typeof window === 'undefined' ? undefined : window.DISTRICELL_FOTOS;
    comFoto = new Set(Array.isArray(lista) ? lista.filter((c): c is string => typeof c === 'string') : []);
  }
  return comFoto;
}

export function temFoto(codigo: string): boolean {
  return codigosComFoto().has(codigo);
}

export function urlFoto(codigo: string, tamanho: 'miniatura' | 'grande'): string {
  const nome = encodeURIComponent(codigo);
  return tamanho === 'miniatura' ? `assets/produtos/p/${nome}.webp` : `assets/produtos/${nome}.webp`;
}
