import { useEffect, useId, useState } from 'react';
import { LuSearch, LuX } from 'react-icons/lu';
import { href, navegar, useRota } from '../lib/rota';

/**
 * Busca do topo. Filtra o catálogo enquanto o cliente digita; em outras páginas,
 * leva direto para o catálogo com os resultados.
 */
export function BuscaCabecalho() {
  const id = useId();
  const rota = useRota();
  const noCatalogo = rota.pagina === 'catalogo';
  const buscaNaUrl = noCatalogo ? (rota.params.get('busca') ?? '') : '';
  const [valor, setValor] = useState(buscaNaUrl);

  useEffect(() => {
    setValor(buscaNaUrl);
  }, [buscaNaUrl]);

  function mudar(texto: string) {
    setValor(texto);
    const atuais = noCatalogo ? Object.fromEntries(rota.params) : {};
    navegar(href('catalogo', { ...atuais, busca: texto }), { substituir: noCatalogo });
  }

  return (
    <form
      role="search"
      className="relative"
      onSubmit={(e) => {
        e.preventDefault();
        if (!noCatalogo) mudar(valor);
        // Fecha o teclado do celular para mostrar os resultados.
        const campo = document.getElementById(id);
        if (campo && window.matchMedia('(pointer: coarse)').matches) campo.blur();
      }}
    >
      <label htmlFor={id} className="sr-only">
        Buscar produtos
      </label>
      <LuSearch className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-cinza" aria-hidden="true" />
      <input
        id={id}
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        value={valor}
        onChange={(e) => mudar(e.target.value)}
        placeholder="Busque por modelo, peça ou código"
        className="h-11 w-full rounded-xl border border-linha-forte bg-nevoa pl-11 pr-11 text-[15px] text-grafite placeholder:text-cinza focus:border-destaque focus:bg-white"
      />
      {valor && (
        <button
          type="button"
          onClick={() => {
            mudar('');
            document.getElementById(id)?.focus();
          }}
          aria-label="Limpar busca"
          className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-cinza hover:bg-linha hover:text-grafite"
        >
          <LuX className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
