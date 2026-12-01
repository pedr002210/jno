import { useEffect } from 'react';
import { LuCheck, LuShoppingCart, LuX } from 'react-icons/lu';
import { useCarrinho } from '../cart/CarrinhoContexto';
import { formatarPreco } from '../lib/dinheiro';
import { useRota } from '../lib/rota';

/**
 * Barra fixa no celular com o total, para o carrinho estar sempre a um toque.
 * Logo depois de adicionar um produto, ela mostra a confirmação (sem cobrir a lista).
 */
export function BarraCarrinhoMovel() {
  const carrinho = useCarrinho();
  const rota = useRota();
  const visivel = carrinho.totalUnidades > 0 && !carrinho.gavetaAberta && rota.pagina !== 'carrinho';
  if (!visivel) return null;
  const { totalCentavos, linhas } = carrinho.resumo;
  const aviso = carrinho.aviso;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-linha bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-6px_20px_rgba(11,36,71,0.08)] backdrop-blur md:hidden">
      {aviso && (
        <p key={aviso.id} className="anima-aviso mb-2 flex items-center gap-1.5 text-[13px] text-grafite" data-testid="aviso-barra">
          <LuCheck className="h-4 w-4 shrink-0 text-whats" aria-hidden="true" />
          <span className="shrink-0 font-bold">Adicionado:</span>
          <span className="truncate">
            {aviso.quantidade}× {aviso.produto.descricao}
          </span>
        </p>
      )}
      <button
        type="button"
        onClick={carrinho.abrirGaveta}
        data-testid="barra-carrinho"
        className="flex h-12 w-full items-center justify-between gap-3 rounded-xl bg-preto px-4 text-white"
      >
        <span className="flex items-center gap-2.5">
          <LuShoppingCart className="h-5 w-5 text-laranja" aria-hidden="true" />
          <span className="font-medium tabular-nums">
            {carrinho.totalUnidades} {carrinho.totalUnidades === 1 ? 'item' : 'itens'}
          </span>
        </span>
        <span className="flex items-center gap-3">
          {linhas.length > 0 && <span className="font-bold tabular-nums">{formatarPreco(totalCentavos)}</span>}
          <span className="rounded-lg bg-laranja px-2.5 py-1 text-sm font-bold text-preto">Ver carrinho</span>
        </span>
      </button>
    </div>
  );
}

/** Confirmação depois de adicionar um produto: cartão flutuante no computador, anúncio para leitores de tela sempre. */
export function AvisoAdicionado() {
  const carrinho = useCarrinho();
  const { aviso, fecharAviso } = carrinho;

  useEffect(() => {
    if (!aviso) return;
    const t = window.setTimeout(fecharAviso, 4000);
    return () => window.clearTimeout(t);
  }, [aviso, fecharAviso]);

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {aviso ? `Adicionado ao carrinho: ${aviso.quantidade} de ${aviso.produto.descricao}` : ''}
      </p>
      {aviso && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 hidden justify-center px-4 md:flex">
          <div
            key={aviso.id}
            data-testid="aviso-adicionado"
            className="anima-aviso pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-preto p-3 pl-4 text-white shadow-xl"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-laranja text-preto">
              <LuCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="min-w-0 flex-1 text-sm">
              <span className="block font-bold">Adicionado ao carrinho</span>
              <span className="block truncate text-preto-texto">
                {aviso.quantidade}× {aviso.produto.descricao}
              </span>
            </p>
            <button
              type="button"
              onClick={carrinho.abrirGaveta}
              className="h-9 shrink-0 rounded-lg bg-white/10 px-3 text-sm font-bold text-laranja hover:bg-white/15"
            >
              Ver carrinho
            </button>
            <button
              type="button"
              onClick={fecharAviso}
              aria-label="Fechar aviso"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-preto-texto hover:bg-white/10"
            >
              <LuX className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
