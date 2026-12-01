import type { ReactNode } from 'react';
import { LuLayoutGrid, LuMapPin, LuShoppingCart } from 'react-icons/lu';
import { useCarrinho } from '../cart/CarrinhoContexto';
import { formatarPreco } from '../lib/dinheiro';
import { useRota } from '../lib/rota';
import { BuscaCabecalho } from './BuscaCabecalho';
import { Logo } from './Logo';

function LinkNavegacao({ href, ativo, icone, children }: { href: string; ativo: boolean; icone: ReactNode; children: ReactNode }) {
  return (
    <a
      href={href}
      aria-current={ativo ? 'page' : undefined}
      className={`flex flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[11px] font-medium sm:flex-row sm:gap-2 sm:px-3 sm:py-2 sm:text-[15px] ${
        ativo ? 'text-destaque' : 'text-ardosia hover:bg-nevoa hover:text-grafite'
      }`}
    >
      <span className="text-[1.15rem] sm:text-[1.05rem]" aria-hidden="true">
        {icone}
      </span>
      {children}
    </a>
  );
}

export function BotaoCarrinho() {
  const carrinho = useCarrinho();
  const unidades = carrinho.totalUnidades;
  const temPreco = carrinho.resumo.linhas.length > 0;
  return (
    <button
      type="button"
      onClick={carrinho.abrirGaveta}
      data-testid="botao-carrinho"
      aria-label={`Abrir carrinho, ${unidades} ${unidades === 1 ? 'item' : 'itens'}`}
      className="pressiona relative flex h-11 shrink-0 items-center gap-2 rounded-xl bg-laranja px-3 font-bold text-preto hover:bg-laranja-escuro sm:px-4"
    >
      <LuShoppingCart className="h-5 w-5" aria-hidden="true" />
      <span className="hidden sm:inline">Carrinho</span>
      <span
        className="grid h-6 min-w-6 place-items-center rounded-full bg-preto px-1.5 text-[13px] tabular-nums text-white"
        data-testid="contador-carrinho"
      >
        {unidades}
      </span>
      {temPreco && (
        <span className="hidden border-l border-preto/25 pl-2.5 tabular-nums lg:inline" data-testid="total-cabecalho">
          {formatarPreco(carrinho.resumo.totalCentavos)}
        </span>
      )}
    </button>
  );
}

export function Cabecalho() {
  const rota = useRota();
  const mostrarBusca = rota.pagina !== 'inicio';
  return (
    <header className="sticky top-0 z-30 border-b border-linha bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-5 sm:px-6 md:h-[4.75rem]">
        <Logo />
        <div className="hidden min-w-0 flex-1 md:block">{mostrarBusca && <BuscaCabecalho />}</div>
        <div className="flex-1 md:hidden" />
        <nav aria-label="Principal" className="flex items-center gap-0.5 sm:gap-1">
          <LinkNavegacao href="#/catalogo" ativo={rota.pagina === 'catalogo'} icone={<LuLayoutGrid />}>
            Catálogo
          </LinkNavegacao>
          <LinkNavegacao href="#/contato" ativo={rota.pagina === 'contato'} icone={<LuMapPin />}>
            Contato
          </LinkNavegacao>
        </nav>
        <BotaoCarrinho />
      </div>
      {mostrarBusca && (
        <div className="mx-auto max-w-7xl px-4 pb-3 md:hidden">
          <BuscaCabecalho />
        </div>
      )}
    </header>
  );
}
