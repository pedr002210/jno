import { useId, useMemo, useState } from 'react';
import { LuSearch } from 'react-icons/lu';
import { useCatalogo } from '../catalog/CatalogoContexto';
import { CATEGORIAS, type CategoriaId } from '../catalog/categorias';
import type { Produto } from '../catalog/tipos';
import { IconeCategoria } from '../components/IconeCategoria';
import { LinhaProduto } from '../components/LinhaProduto';
import { SecaoContato } from '../components/SecaoContato';
import { TrilhasBusca, TrilhasCanto } from '../components/TrilhasPlaca';
import { BUSCAS_SUGERIDAS, CODIGOS_EM_DESTAQUE } from '../config/loja';
import { href, navegar } from '../lib/rota';

const PASSOS = [
  { titulo: 'Encontre a peça', texto: 'Busque pelo modelo do aparelho, pelo nome da peça ou pelo código.' },
  { titulo: 'Monte o pedido', texto: 'Escolha a quantidade e adicione quantos produtos precisar.' },
  { titulo: 'Envie pelo WhatsApp', texto: 'O pedido chega pronto para a Districell confirmar a disponibilidade.' },
];

function ComoComprar() {
  return (
    <aside
      aria-labelledby="titulo-passos"
      className="entrada entrada-5 relative z-10 rounded-2xl border border-preto-3 bg-preto-2 p-6 sm:p-7"
    >
      <p id="titulo-passos" className="text-[15px] font-bold text-preto-texto">
        Como comprar
      </p>
      <ol className="relative mt-5 space-y-6">
        <span className="absolute bottom-5 left-[17px] top-5 w-0.5 bg-laranja/35" aria-hidden="true" />
        {PASSOS.map((passo, i) => (
          <li key={passo.titulo} className="relative flex gap-4">
            <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-laranja bg-preto-2 text-[15px] font-bold tabular-nums text-laranja">
              {i + 1}
            </span>
            <div>
              <p className="font-bold text-white">{passo.titulo}</p>
              <p className="mt-0.5 text-[15px] leading-snug text-preto-texto">{passo.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </aside>
  );
}

function BuscaDestaque() {
  const id = useId();
  const [valor, setValor] = useState('');
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navegar(href('catalogo', { busca: valor.trim() }));
      }}
      className="chip-busca entrada entrada-3 mt-10 flex h-16 max-w-2xl items-center gap-2 rounded-2xl bg-white p-1.5 pl-4 shadow-[0_0_0_1px_rgba(248,108,0,0.6),0_24px_60px_-20px_rgba(0,0,0,0.7)]"
    >
      <TrilhasBusca />
      <LuSearch className="h-6 w-6 shrink-0 text-cinza" aria-hidden="true" />
      <label htmlFor={id} className="sr-only">
        Buscar produtos por modelo, peça ou código
      </label>
      <input
        id={id}
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        placeholder="Modelo, peça ou código"
        data-testid="busca-inicio"
        className="h-full min-w-0 flex-1 rounded-lg bg-transparent text-[17px] text-grafite placeholder:text-cinza"
      />
      <button type="submit" className="pressiona h-[52px] shrink-0 rounded-xl bg-laranja px-4 text-[17px] font-bold text-preto hover:bg-laranja-escuro sm:px-6">
        Buscar
      </button>
    </form>
  );
}

export function PaginaInicio() {
  const catalogo = useCatalogo();
  const pronto = catalogo.estado === 'pronto' ? catalogo : null;

  const contagem = useMemo(() => {
    const categorias = new Map<CategoriaId, number>();
    const marcas = new Map<string, number>();
    for (const p of pronto?.catalogo.produtos ?? []) {
      categorias.set(p.categoria, (categorias.get(p.categoria) ?? 0) + 1);
      if (p.marca) marcas.set(p.marca, (marcas.get(p.marca) ?? 0) + 1);
    }
    return {
      categorias: CATEGORIAS.filter((c) => (categorias.get(c.id) ?? 0) > 0)
        .map((c) => ({ ...c, total: categorias.get(c.id) ?? 0 }))
        .sort((a, b) => b.total - a.total),
      marcas: [...marcas.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [pronto]);

  const destaques = useMemo(
    () => CODIGOS_EM_DESTAQUE.map((c) => pronto?.porCodigo.get(c)).filter((p): p is Produto => Boolean(p)),
    [pronto],
  );

  const total = pronto?.catalogo.totalProdutos;

  return (
    <>
      <section className="sobre-preto relative overflow-hidden bg-preto text-white">
        <TrilhasCanto />
        <div className="relative mx-auto grid min-h-[calc(100svh-65px)] max-w-7xl content-center gap-10 px-4 py-12 sm:px-6 md:min-h-[calc(100svh-77px)] md:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] lg:items-center lg:gap-16">
          <div className="min-w-0">
          <h1 className="entrada max-w-[13ch] text-[2.5rem] font-extrabold leading-[1.02] tracking-[-0.025em] sm:text-6xl lg:text-[4.5rem]">
            Peças e componentes para celular
          </h1>
          <p className="entrada entrada-2 mt-5 max-w-[34rem] text-lg leading-relaxed text-preto-texto sm:text-xl">
            {total ? `${total} itens com preço.` : 'Telas, baterias, placas de carga e mais.'} Encontre a peça pelo modelo, monte o
            pedido e envie direto para o WhatsApp da Districell.
          </p>
          <BuscaDestaque />
          <div className="entrada entrada-4 sem-barra -mx-4 mt-8 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            <span className="mr-1 shrink-0 text-[15px] text-preto-texto">Experimente:</span>
            {BUSCAS_SUGERIDAS.map((b) => (
              <a
                key={b}
                href={href('catalogo', { busca: b })}
                className="ergue inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-[15px] font-medium text-white hover:border-laranja hover:text-laranja md:min-h-10"
              >
                {b}
              </a>
            ))}
          </div>
          </div>
          <div className="hidden lg:block">
            <ComoComprar />
          </div>
        </div>
      </section>

      <section aria-labelledby="titulo-passos-lista" className="border-b border-linha bg-white lg:hidden">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <p id="titulo-passos-lista" className="text-[15px] font-bold text-ardosia">
            Como comprar
          </p>
          <ol className="mt-4 grid gap-6 sm:grid-cols-3 sm:gap-8">
            {PASSOS.map((passo, i) => (
              <li key={passo.titulo} className="flex gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-preto text-[15px] font-bold tabular-nums text-laranja">
                  {i + 1}
                </span>
                <div>
                  <p className="font-bold text-grafite">{passo.titulo}</p>
                  <p className="mt-0.5 text-[15px] leading-snug text-ardosia">{passo.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {destaques.length > 0 && (
        <section aria-labelledby="titulo-destaques" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
          <h2 id="titulo-destaques" className="text-3xl font-extrabold tracking-tight text-grafite sm:text-4xl">
            Em destaque
          </h2>
          <ul className="@container mt-6 divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-white">
            {destaques.map((p) => (
              <LinhaProduto key={p.codigo} produto={p} />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="titulo-categorias" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="titulo-categorias" className="text-3xl font-extrabold tracking-tight text-grafite sm:text-4xl">
            Peças por categoria
          </h2>
          <a href="#/catalogo" className="inline-flex min-h-11 items-center font-medium text-destaque underline-offset-4 hover:underline">
            Ver o catálogo completo
          </a>
        </div>
        {catalogo.estado === 'carregando' && <p className="mt-6 text-ardosia">Carregando categorias…</p>}
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {contagem.categorias.map((c, i) => {
            const principal = i === 0;
            const n = contagem.categorias.length;
            // A 2ª categoria ocupa duas colunas quando isso evita uma casa vazia na grade.
            const largaNoCelular = i === 1 && (n - 1) % 2 === 1;
            const segundaLarga = i === 1 ? `${largaNoCelular ? 'col-span-2 sm:col-span-1' : ''} ${(n + 3) % 4 === 3 ? 'lg:col-span-2' : ''}` : '';
            return (
              <li key={c.id} className={principal ? 'col-span-2 sm:row-span-2 lg:col-span-2' : segundaLarga}>
                <a
                  href={href('catalogo', { categoria: c.id })}
                  data-testid="categoria-inicio"
                  className={`ergue group flex h-full gap-4 rounded-xl border p-4 sm:p-5 ${
                    principal
                      ? 'sobre-preto flex-row items-center border-preto bg-preto text-white hover:bg-preto-2 sm:flex-col sm:items-start sm:justify-between'
                      : `border-linha bg-white hover:border-destaque ${
                          largaNoCelular ? 'items-center' : 'flex-col items-start min-[400px]:flex-row min-[400px]:items-center'
                        }`
                  }`}
                >
                  <span
                    className={`grid shrink-0 place-items-center rounded-xl ${
                      principal ? 'h-12 w-12 bg-laranja text-preto sm:h-14 sm:w-14' : 'h-11 w-11 bg-nevoa text-destaque group-hover:bg-destaque-claro'
                    }`}
                  >
                    <IconeCategoria categoria={c.id} className={principal ? 'h-6 w-6 sm:h-7 sm:w-7' : 'h-5 w-5'} />
                  </span>
                  <span className="min-w-0">
                    <span className={`block font-bold leading-tight ${principal ? 'text-xl sm:text-3xl' : 'text-[15px] text-grafite sm:text-base'}`}>
                      {c.nome}
                    </span>
                    <span className={`mt-1 block text-sm tabular-nums ${principal ? 'text-preto-texto' : 'text-cinza'}`}>
                      {c.total} {c.total === 1 ? 'produto' : 'produtos'}
                      {principal && c.id === 'telas' && <span className="hidden sm:inline">, com e sem aro, OLED e incell</span>}
                    </span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      {contagem.marcas.length > 0 && (
        <section aria-labelledby="titulo-marcas" className="border-y border-linha bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <h2 id="titulo-marcas" className="text-3xl font-extrabold tracking-tight text-grafite sm:text-4xl">
                Peças por marca
            </h2>
            <ul className="mt-6 flex flex-wrap gap-2.5">
              {contagem.marcas.map(([marca, n]) => (
                <li key={marca}>
                  <a
                    href={href('catalogo', { marca })}
                    className="ergue inline-flex h-11 items-center gap-2.5 rounded-xl border border-linha bg-white px-4 font-bold text-grafite hover:border-destaque hover:text-destaque"
                  >
                    {marca}
                    <span className="text-sm font-medium tabular-nums text-cinza">{n}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <SecaoContato />
    </>
  );
}
