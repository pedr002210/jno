/**
 * Rotas por hash (#/catalogo?busca=a15). Funcionam em qualquer hospedagem
 * estática, sem configuração no servidor, e até abrindo o index.html direto.
 */
import { useMemo, useSyncExternalStore } from 'react';

export type Pagina = 'inicio' | 'catalogo' | 'carrinho' | 'contato' | 'nao-encontrada';

export interface Rota {
  pagina: Pagina;
  params: URLSearchParams;
}

const CAMINHOS: Record<string, Pagina> = {
  '/': 'inicio',
  '/catalogo': 'catalogo',
  '/carrinho': 'carrinho',
  '/contato': 'contato',
};

export function lerRota(hash: string): Rota {
  const semHash = hash.replace(/^#/, '');
  const [caminhoBruto, consulta = ''] = semHash.split('?');
  const caminho = '/' + (caminhoBruto ?? '').replace(/^\/+|\/+$/g, '');
  return { pagina: CAMINHOS[caminho] ?? 'nao-encontrada', params: new URLSearchParams(consulta) };
}

const EVENTO = 'districell:rota';

export function href(pagina: Exclude<Pagina, 'nao-encontrada'>, params?: Record<string, string | undefined | null>): string {
  const caminho = pagina === 'inicio' ? '/' : `/${pagina}`;
  const busca = new URLSearchParams();
  for (const [chave, valor] of Object.entries(params ?? {})) {
    if (valor) busca.set(chave, valor);
  }
  const qs = busca.toString();
  return `#${caminho}${qs ? `?${qs}` : ''}`;
}

/** Navega para um endereço "#/...". Com `substituir`, não cria entrada no histórico. */
export function navegar(destino: string, opcoes: { substituir?: boolean } = {}): void {
  if (destino === window.location.hash) return;
  if (opcoes.substituir) {
    window.history.replaceState(window.history.state, '', destino);
    window.dispatchEvent(new Event(EVENTO));
  } else {
    window.location.hash = destino;
  }
}

function assinar(aviso: () => void): () => void {
  window.addEventListener('hashchange', aviso);
  window.addEventListener(EVENTO, aviso);
  return () => {
    window.removeEventListener('hashchange', aviso);
    window.removeEventListener(EVENTO, aviso);
  };
}

export function useRota(): Rota {
  const hash = useSyncExternalStore(assinar, () => window.location.hash);
  return useMemo(() => lerRota(hash), [hash]);
}
