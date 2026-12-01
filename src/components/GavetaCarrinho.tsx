import { useEffect, useId, useRef } from 'react';
import { LuX } from 'react-icons/lu';
import { useCarrinho } from '../cart/CarrinhoContexto';
import { ConteudoCarrinho } from './ConteudoCarrinho';

/** Carrinho lateral (tela cheia no celular). Fecha com Esc, clique fora ou no X. */
export function GavetaCarrinho() {
  const carrinho = useCarrinho();
  const painel = useRef<HTMLDivElement>(null);
  const idTitulo = useId();
  const aberta = carrinho.gavetaAberta;
  const { fecharGaveta } = carrinho;

  useEffect(() => {
    if (!aberta) return;
    const focoAnterior = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const overflowAnterior = html.style.overflow;
    html.style.overflow = 'hidden';
    painel.current?.focus();

    function teclado(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        fecharGaveta();
        return;
      }
      if (e.key !== 'Tab' || !painel.current) return;
      const focaveis = painel.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focaveis.length === 0) return;
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === painel.current)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    }
    document.addEventListener('keydown', teclado);
    return () => {
      document.removeEventListener('keydown', teclado);
      html.style.overflow = overflowAnterior;
      focoAnterior?.focus?.();
    };
  }, [aberta, fecharGaveta]);

  if (!aberta) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="anima-fundo absolute inset-0 bg-preto/55" onClick={fecharGaveta} aria-hidden="true" />
      <div
        ref={painel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        data-testid="gaveta-carrinho"
        className="anima-gaveta absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl outline-none sm:max-w-md"
      >
        <button
          type="button"
          onClick={fecharGaveta}
          aria-label="Fechar carrinho"
          data-testid="fechar-carrinho"
          className="absolute right-3 top-3.5 z-10 grid h-10 w-10 place-items-center rounded-lg text-ardosia hover:bg-nevoa hover:text-grafite"
        >
          <LuX className="h-5 w-5" aria-hidden="true" />
        </button>
        <ConteudoCarrinho idTitulo={idTitulo} aoContinuar={fecharGaveta} aoBuscarPecas={() => carrinho.irPara('#/catalogo')} />
      </div>
    </div>
  );
}
