import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { LuMessageCircle, LuRefreshCw, LuSearchX, LuSlidersHorizontal, LuX } from 'react-icons/lu';
import { buscar, ORDENS, SEM_MARCA, type Filtros, type Ordem, type ProdutoIndexado } from '../catalog/busca';
import { useCatalogo } from '../catalog/CatalogoContexto';
import { CATEGORIAS, ehCategoriaValida, nomeCategoria, type CategoriaId } from '../catalog/categorias';
import { LinhaProduto } from '../components/LinhaProduto';
import { EMPRESA } from '../config/empresa';
import { PRODUTOS_POR_PAGINA } from '../config/loja';
import { href, navegar, useRota } from '../lib/rota';
import { linkWhatsApp, mensagemProcura } from '../whatsapp/mensagem';

function lerFiltros(params: URLSearchParams): Filtros {
  const categoria = params.get('categoria');
  const ordem = params.get('ordem');
  return {
    busca: params.get('busca') ?? '',
    categoria: categoria && ehCategoriaValida(categoria) ? categoria : null,
    marcas: (params.get('marca') ?? '')
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean),
    ordem: ORDENS.some((o) => o.id === ordem) ? (ordem as Ordem) : 'relevancia',
  };
}

type Parametro = 'busca' | 'categoria' | 'marca' | 'ordem';

function usarAtualizacao(params: URLSearchParams) {
  return (parcial: Partial<Record<Parametro, string | null>>) => {
    navegar(href('catalogo', { ...Object.fromEntries(params), ...parcial }), { substituir: true });
  };
}

function FiltroMarcas({
  todas,
  contagem,
  selecionadas,
  aoAlternar,
}: {
  todas: Array<[string, number]>;
  contagem: Map<string, number>;
  selecionadas: string[];
  aoAlternar: (marca: string) => void;
}) {
  return (
    <fieldset>
      <legend className="text-[15px] font-bold text-grafite">Marca</legend>
      <ul className="mt-3 space-y-0.5">
        {todas.map(([marca]) => {
          const n = contagem.get(marca) ?? 0;
          const marcada = selecionadas.includes(marca);
          const nome = marca === SEM_MARCA ? 'Sem marca informada' : marca;
          return (
            <li key={marca}>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-[15px] hover:bg-white">
                <input
                  type="checkbox"
                  checked={marcada}
                  onChange={() => aoAlternar(marca)}
                  data-testid="filtro-marca"
                  data-marca={marca}
                  className="h-[18px] w-[18px] shrink-0 accent-destaque"
                />
                <span className={`min-w-0 flex-1 truncate font-medium ${n === 0 && !marcada ? 'text-cinza' : 'text-grafite'}`}>{nome}</span>
                <span className="tabular-nums text-cinza">{n}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

function SemResultados({ busca, temFiltros, aoLimpar }: { busca: string; temFiltros: boolean; aoLimpar: () => void }) {
  return (
    <div className="rounded-2xl border border-linha bg-white p-6 sm:p-10" data-testid="sem-resultados">
      <LuSearchX className="h-10 w-10 text-cinza" aria-hidden="true" />
      <h2 className="mt-4 text-xl font-bold text-grafite">
        Nenhum produto encontrado{busca.trim() ? ` para “${busca.trim()}”` : ''}
      </h2>
      <p className="mt-2 max-w-lg text-ardosia">
        Confira a escrita ou busque só pelo modelo, como “A15” ou “iPhone 11”.
        {temFiltros && ' Os filtros de marca e categoria também podem estar escondendo resultados.'}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        {temFiltros && (
          <button
            type="button"
            onClick={aoLimpar}
            className="h-11 rounded-xl border border-linha-forte bg-white px-4 font-bold text-grafite hover:bg-nevoa"
          >
            Remover filtros
          </button>
        )}
        <a
          href={linkWhatsApp(EMPRESA.whatsapp.numero, mensagemProcura(EMPRESA.nome, busca || 'uma peça'))}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-whats px-4 font-bold text-white hover:bg-whats-escuro"
        >
          <LuMessageCircle className="h-5 w-5" aria-hidden="true" />
          Perguntar pelo WhatsApp
        </a>
      </div>
    </div>
  );
}

function ListaCatalogo({ indice, params }: { indice: ProdutoIndexado[]; params: URLSearchParams }) {
  const filtros = lerFiltros(params);
  const atualizar = usarAtualizacao(params);
  const busca = useDeferredValue(filtros.busca);
  const chaveMarcas = filtros.marcas.join(',');
  const [limite, setLimite] = useState(PRODUTOS_POR_PAGINA);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);

  useEffect(() => {
    if (!filtrosAbertos) return;
    const teclado = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFiltrosAbertos(false);
    };
    document.addEventListener('keydown', teclado);
    return () => document.removeEventListener('keydown', teclado);
  }, [filtrosAbertos]);

  const resultado = useMemo(
    () => buscar(indice, { busca, categoria: filtros.categoria, marcas: chaveMarcas ? chaveMarcas.split(',') : [], ordem: filtros.ordem }),
    [indice, busca, filtros.categoria, chaveMarcas, filtros.ordem],
  );

  useEffect(() => {
    setLimite(PRODUTOS_POR_PAGINA);
  }, [busca, filtros.categoria, chaveMarcas, filtros.ordem]);

  const todasMarcas = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const item of indice) {
      const chave = item.produto.marca || SEM_MARCA;
      mapa.set(chave, (mapa.get(chave) ?? 0) + 1);
    }
    return [...mapa.entries()].sort((a, b) => (a[0] === SEM_MARCA ? 1 : b[0] === SEM_MARCA ? -1 : b[1] - a[1]));
  }, [indice]);

  const alternarMarca = (marca: string) => {
    const atuais = new Set(filtros.marcas);
    if (atuais.has(marca)) atuais.delete(marca);
    else atuais.add(marca);
    atualizar({ marca: [...atuais].join(',') || null });
  };

  const totalTodas = [...resultado.contagemCategorias.values()].reduce((a, b) => a + b, 0);
  const visiveis = resultado.itens.slice(0, limite);
  const temFiltros = filtros.marcas.length > 0 || filtros.categoria !== null;
  const titulo = filtros.categoria ? nomeCategoria(filtros.categoria) : 'Catálogo';
  const n = resultado.itens.length;

  const chipCategoria = (id: CategoriaId | null, nome: string, total: number) => {
    const ativa = filtros.categoria === id;
    return (
      <li key={id ?? 'todas'} className="shrink-0">
        <button
          type="button"
          aria-pressed={ativa}
          onClick={() => atualizar({ categoria: id })}
          data-testid="chip-categoria"
          data-categoria={id ?? ''}
          className={`pressiona inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl border px-4 text-[15px] font-medium ${
            ativa ? 'border-preto bg-preto text-white' : 'border-linha-forte bg-white text-grafite hover:border-destaque'
          }`}
        >
          {nome}
          <span className={`tabular-nums ${ativa ? 'text-laranja' : 'text-cinza'}`}>{total}</span>
        </button>
      </li>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-7 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-grafite sm:text-4xl">{titulo}</h1>
          <p className="mt-1.5 text-[15px] text-ardosia" aria-live="polite" data-testid="contagem-resultados">
            <span className="font-bold tabular-nums text-grafite">{n}</span> {n === 1 ? 'produto' : 'produtos'}
            {busca.trim() && <> para “{busca.trim()}”</>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltrosAbertos(true)}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-linha-forte bg-white px-3.5 font-medium text-grafite md:hidden"
          >
            <LuSlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Marcas{filtros.marcas.length > 0 && ` (${filtros.marcas.length})`}
          </button>
          <label className="flex items-center gap-2 text-[15px] text-ardosia">
            <span className="hidden sm:inline">Ordenar por</span>
            <select
              value={filtros.ordem}
              onChange={(e) => atualizar({ ordem: e.target.value === 'relevancia' ? null : e.target.value })}
              data-testid="ordenar"
              aria-label="Ordenar produtos"
              className="h-11 rounded-xl border border-linha-forte bg-white px-3 font-medium text-grafite"
            >
              {ORDENS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <nav aria-label="Categorias" className="-mx-4 mt-6 md:hidden">
        <ul className="sem-barra flex gap-2 overflow-x-auto px-4 pb-1">
          {chipCategoria(null, 'Todas', totalTodas)}
          {CATEGORIAS.filter((c) => (resultado.contagemCategorias.get(c.id) ?? 0) > 0 || filtros.categoria === c.id).map((c) =>
            chipCategoria(c.id, c.nome, resultado.contagemCategorias.get(c.id) ?? 0),
          )}
        </ul>
      </nav>

      <div className="mt-6 grid gap-8 md:mt-8 md:grid-cols-[13.5rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="hidden md:block">
          <nav aria-label="Categorias">
            <p className="text-[15px] font-bold text-grafite">Categoria</p>
            <ul className="mt-3 space-y-0.5">
              {[{ id: null, nome: 'Todas' } as { id: CategoriaId | null; nome: string }, ...CATEGORIAS]
                .filter((c) => c.id === null || (resultado.contagemCategorias.get(c.id) ?? 0) > 0 || filtros.categoria === c.id)
                .map((c) => {
                  const ativa = filtros.categoria === c.id;
                  const total = c.id === null ? totalTodas : (resultado.contagemCategorias.get(c.id) ?? 0);
                  return (
                    <li key={c.id ?? 'todas'}>
                      <button
                        type="button"
                        aria-pressed={ativa}
                        onClick={() => atualizar({ categoria: c.id })}
                        data-testid="lateral-categoria"
                        data-categoria={c.id ?? ''}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-[15px] ${
                          ativa ? 'bg-preto font-medium text-white' : 'text-grafite hover:bg-white'
                        }`}
                      >
                        <span className="min-w-0">{c.nome}</span>
                        <span className={`tabular-nums ${ativa ? 'text-laranja' : 'text-cinza'}`}>{total}</span>
                      </button>
                    </li>
                  );
                })}
            </ul>
          </nav>
          <div className="mt-8 border-t border-linha pt-6">
            <FiltroMarcas todas={todasMarcas} contagem={resultado.contagemMarcas} selecionadas={filtros.marcas} aoAlternar={alternarMarca} />
          </div>
        </aside>

        <div className="min-w-0">
          {temFiltros && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {filtros.marcas.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => alternarMarca(m)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-destaque-claro px-3 text-sm font-medium text-destaque-escuro hover:bg-destaque hover:text-white"
                  aria-label={`Remover filtro ${m === SEM_MARCA ? 'sem marca' : m}`}
                >
                  {m === SEM_MARCA ? 'Sem marca informada' : m}
                  <LuX className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => atualizar({ marca: null, categoria: null })}
                className="h-9 px-2 text-sm font-medium text-ardosia underline underline-offset-2 hover:text-grafite"
              >
                Limpar filtros
              </button>
            </div>
          )}

          {n === 0 ? (
            <SemResultados busca={busca} temFiltros={temFiltros} aoLimpar={() => atualizar({ marca: null, categoria: null })} />
          ) : (
            <>
              <ul className="@container divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-white" data-testid="lista-produtos">
                {visiveis.map((item) => (
                  <LinhaProduto key={item.produto.codigo} produto={item.produto} nivelTitulo="h2" />
                ))}
              </ul>
              {n > limite && (
                <div className="mt-6 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLimite((l) => l + PRODUTOS_POR_PAGINA)}
                    data-testid="mostrar-mais"
                    className="pressiona h-12 rounded-xl border border-linha-forte bg-white px-6 font-bold text-grafite hover:border-destaque hover:text-destaque"
                  >
                    Mostrar mais {Math.min(PRODUTOS_POR_PAGINA, n - limite)} produtos
                  </button>
                  <p className="text-sm tabular-nums text-cinza">
                    Mostrando {visiveis.length} de {n}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {filtrosAbertos && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Filtrar por marca">
          <div className="anima-fundo absolute inset-0 bg-preto/55" onClick={() => setFiltrosAbertos(false)} aria-hidden="true" />
          <div className="anima-aviso absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-3xl bg-nevoa">
            <div className="flex items-center justify-between px-5 pb-2 pt-4">
              <p className="text-lg font-bold text-grafite">Filtrar por marca</p>
              <button
                type="button"
                onClick={() => setFiltrosAbertos(false)}
                aria-label="Fechar filtros"
                className="grid h-10 w-10 place-items-center rounded-lg text-ardosia hover:bg-white"
              >
                <LuX className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3">
              <FiltroMarcas todas={todasMarcas} contagem={resultado.contagemMarcas} selecionadas={filtros.marcas} aoAlternar={alternarMarca} />
            </div>
            <div className="border-t border-linha bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setFiltrosAbertos(false)}
                className="h-12 w-full rounded-xl bg-preto font-bold text-white"
              >
                Ver {n} {n === 1 ? 'produto' : 'produtos'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function PaginaCatalogo() {
  const catalogo = useCatalogo();
  const rota = useRota();

  if (catalogo.estado === 'carregando') {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6" aria-busy="true">
        <p className="text-ardosia">Carregando o catálogo…</p>
        <ul className="mt-6 divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-white">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="h-[84px] animate-pulse bg-white" />
          ))}
        </ul>
      </div>
    );
  }

  if (catalogo.estado === 'erro') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16" role="alert">
        <h1 className="text-2xl font-extrabold tracking-tight text-grafite">Não foi possível carregar os produtos</h1>
        <p className="mt-3 text-ardosia">{catalogo.mensagem}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={catalogo.tentarDeNovo}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-preto px-4 font-bold text-white hover:bg-preto-2"
          >
            <LuRefreshCw className="h-4 w-4" aria-hidden="true" />
            Tentar de novo
          </button>
          <a
            href={linkWhatsApp(EMPRESA.whatsapp.numero, `Olá! Quero consultar peças na ${EMPRESA.nome}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-whats px-4 font-bold text-white hover:bg-whats-escuro"
          >
            <LuMessageCircle className="h-5 w-5" aria-hidden="true" />
            Consultar pelo WhatsApp
          </a>
        </div>
      </div>
    );
  }

  return <ListaCatalogo indice={catalogo.indice} params={rota.params} />;
}
