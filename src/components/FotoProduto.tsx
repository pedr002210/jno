import { useEffect, useRef, useState } from 'react';
import { LuX, LuZoomIn } from 'react-icons/lu';
import { temFoto, urlFoto } from '../catalog/fotos';
import type { Produto } from '../catalog/tipos';
import { IconeCategoria } from './IconeCategoria';

/**
 * Miniatura quadrada do produto. Sem foto (ou se a imagem não carregar),
 * mostra o ícone da categoria no mesmo tamanho, para a lista ficar alinhada.
 */
export function MiniaturaProduto({ produto, className = '' }: { produto: Produto; className?: string }) {
  const [falhou, setFalhou] = useState(false);
  const comFoto = temFoto(produto.codigo) && !falhou;
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-xl border border-linha bg-white ${className}`}>
      {comFoto ? (
        <img
          src={urlFoto(produto.codigo, 'miniatura')}
          alt=""
          width={160}
          height={160}
          loading="lazy"
          decoding="async"
          onError={() => setFalhou(true)}
          className="h-full w-full object-contain p-1"
          data-testid="foto-produto"
        />
      ) : (
        <IconeCategoria categoria={produto.categoria} className="h-1/3 w-1/3 text-cinza" />
      )}
    </span>
  );
}

/** Miniatura que amplia a foto ao tocar. Sem foto, é só a miniatura (com o ícone). */
export function FotoProduto({ produto, className = '' }: { produto: Produto; className?: string }) {
  const [aberta, setAberta] = useState(false);
  if (!temFoto(produto.codigo)) return <MiniaturaProduto produto={produto} className={className} />;
  return (
    <>
      <button
        type="button"
        onClick={() => setAberta(true)}
        aria-label={`Ver foto ampliada: ${produto.descricao}`}
        className={`group relative shrink-0 rounded-xl ${className}`}
        data-testid="ampliar-foto"
      >
        <MiniaturaProduto produto={produto} className="h-full w-full transition-colors group-hover:border-destaque" />
        <span
          className="absolute bottom-1 right-1 grid h-5 w-5 place-items-center rounded-md bg-white/90 text-ardosia opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          aria-hidden="true"
        >
          <LuZoomIn className="h-3.5 w-3.5" />
        </span>
      </button>
      {aberta && <JanelaFoto produto={produto} aoFechar={() => setAberta(false)} />}
    </>
  );
}

/** Foto grande numa janela (dialog nativo: Esc fecha e o foco fica preso dentro). */
function JanelaFoto({ produto, aoFechar }: { produto: Produto; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (!dialogo.open) dialogo.showModal();
    const fechou = () => fechar.current();
    dialogo.addEventListener('close', fechou);
    return () => {
      dialogo.removeEventListener('close', fechou);
      if (dialogo.open) dialogo.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={produto.descricao}
      onClick={(e) => {
        // Toque fora da foto (no fundo escuro) fecha.
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className="m-auto w-[min(92vw,32rem)] overflow-visible rounded-2xl bg-white p-0 text-grafite shadow-2xl backdrop:bg-black/70"
      data-testid="janela-foto"
    >
      <div className="relative p-4 sm:p-5">
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Fechar foto"
          className="absolute right-2 top-2 z-10 grid h-11 w-11 place-items-center rounded-full bg-white text-ardosia shadow-md hover:bg-nevoa"
        >
          <LuX className="h-5 w-5" aria-hidden="true" />
        </button>
        <img
          src={urlFoto(produto.codigo, 'grande')}
          alt={produto.descricao}
          width={500}
          height={500}
          className="mx-auto aspect-square w-full max-w-[500px] object-contain"
        />
        <p className="mt-3 text-[15px] font-medium leading-snug [overflow-wrap:anywhere]">{produto.descricao}</p>
        <p className="mt-1 text-[13px] text-cinza">
          Cód. <span className="tabular-nums">{produto.codigo}</span>
          {produto.marca && <span className="ml-3 font-medium text-ardosia">{produto.marca}</span>}
        </p>
      </div>
    </dialog>
  );
}
