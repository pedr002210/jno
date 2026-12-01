import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useCatalogo } from '../catalog/CatalogoContexto';
import type { Produto } from '../catalog/tipos';
import { navegar } from '../lib/rota';
import {
  adicionarItem,
  CHAVE_ARMAZENAMENTO,
  definirQuantidade as definirQtd,
  desserializar,
  removerItem,
  resumir,
  serializar,
  type ItemCarrinho,
  type ResumoCarrinho,
} from './carrinho';

export interface AvisoAdicao {
  id: number;
  produto: Produto;
  quantidade: number;
}

interface ValorCarrinho {
  itens: ItemCarrinho[];
  /** Linhas com preço do catálogo atual. Vazio enquanto o catálogo carrega. */
  resumo: ResumoCarrinho;
  /** Soma das quantidades (disponível mesmo antes do catálogo carregar). */
  totalUnidades: number;
  quantidadeNoCarrinho: (codigo: string) => number;
  adicionar: (produto: Produto, quantidade: number) => void;
  definirQuantidade: (codigo: string, quantidade: number) => void;
  remover: (codigo: string) => void;
  limpar: () => void;
  gavetaAberta: boolean;
  abrirGaveta: () => void;
  fecharGaveta: () => void;
  /** Fecha a gaveta e vai para outra página, sem deixar uma volta extra no histórico. */
  irPara: (destino: string) => void;
  /** Depois de clicar em "Finalizar", o carrinho mostra as opções de manter ou limpar. */
  pedidoAberto: boolean;
  marcarPedidoAberto: () => void;
  manterItens: () => void;
  aviso: AvisoAdicao | null;
  fecharAviso: () => void;
  /** Itens removidos por não existirem mais no catálogo (mensagem para o cliente). */
  removidosIndisponiveis: number;
  dispensarRemovidos: () => void;
  /** O navegador bloqueou o armazenamento local (modo privado, por exemplo). */
  semArmazenamento: boolean;
}

const Contexto = createContext<ValorCarrinho | null>(null);

function lerSalvo(): ItemCarrinho[] {
  try {
    return desserializar(window.localStorage.getItem(CHAVE_ARMAZENAMENTO));
  } catch {
    return [];
  }
}

export function CarrinhoProvider({ children }: { children: ReactNode }) {
  const catalogo = useCatalogo();
  const [itens, setItens] = useState<ItemCarrinho[]>(lerSalvo);
  const [gavetaAberta, setGavetaAberta] = useState(false);
  const [pedidoAberto, setPedidoAberto] = useState(false);
  const [aviso, setAviso] = useState<AvisoAdicao | null>(null);
  const [removidosIndisponiveis, setRemovidos] = useState(0);
  const [semArmazenamento, setSemArmazenamento] = useState(false);
  const contadorAviso = useRef(0);
  const gavetaAbertaRef = useRef(false);

  // Salva a cada alteração.
  useEffect(() => {
    try {
      window.localStorage.setItem(CHAVE_ARMAZENAMENTO, serializar(itens));
      setSemArmazenamento(false);
    } catch {
      setSemArmazenamento(true);
    }
  }, [itens]);

  // Mantém o carrinho igual entre abas abertas.
  useEffect(() => {
    const aoMudar = (e: StorageEvent) => {
      if (e.key === CHAVE_ARMAZENAMENTO) setItens(desserializar(e.newValue));
    };
    window.addEventListener('storage', aoMudar);
    return () => window.removeEventListener('storage', aoMudar);
  }, []);

  const porCodigo = catalogo.estado === 'pronto' ? catalogo.porCodigo : null;
  const resumo = useMemo<ResumoCarrinho>(
    () => (porCodigo ? resumir(itens, porCodigo) : { linhas: [], totalCentavos: 0, totalUnidades: 0, indisponiveis: [] }),
    [itens, porCodigo],
  );

  // Remove itens que não existem mais no catálogo (só depois que o catálogo carregou).
  useEffect(() => {
    if (!porCodigo || resumo.indisponiveis.length === 0) return;
    const fora = new Set(resumo.indisponiveis);
    setItens((atual) => atual.filter((i) => !fora.has(i.codigo)));
    setRemovidos((n) => n + fora.size);
  }, [porCodigo, resumo.indisponiveis]);

  // Gaveta do carrinho integrada ao histórico: o "voltar" do celular fecha o carrinho em vez de sair da página.
  const fecharSemHistorico = useCallback(() => {
    if (!gavetaAbertaRef.current) return;
    gavetaAbertaRef.current = false;
    setGavetaAberta(false);
  }, []);

  const abrirGaveta = useCallback(() => {
    setAviso(null);
    if (gavetaAbertaRef.current) return;
    gavetaAbertaRef.current = true;
    try {
      window.history.pushState({ districellGaveta: true }, '', window.location.href);
    } catch {
      // Sem histórico disponível: a gaveta funciona do mesmo jeito.
    }
    setGavetaAberta(true);
  }, []);

  const fecharGaveta = useCallback(() => {
    if (!gavetaAbertaRef.current) return;
    if ((window.history.state as { districellGaveta?: boolean } | null)?.districellGaveta) window.history.back();
    else fecharSemHistorico();
  }, [fecharSemHistorico]);

  const irPara = useCallback(
    (destino: string) => {
      if (destino === window.location.hash) {
        fecharGaveta();
        return;
      }
      const temEntrada = Boolean((window.history.state as { districellGaveta?: boolean } | null)?.districellGaveta);
      fecharSemHistorico();
      navegar(destino, { substituir: temEntrada });
    },
    [fecharGaveta, fecharSemHistorico],
  );

  useEffect(() => {
    // "Voltar" fecha a gaveta; ir para outra página (link dentro do carrinho, por exemplo) também.
    window.addEventListener('popstate', fecharSemHistorico);
    window.addEventListener('hashchange', fecharSemHistorico);
    return () => {
      window.removeEventListener('popstate', fecharSemHistorico);
      window.removeEventListener('hashchange', fecharSemHistorico);
    };
  }, [fecharSemHistorico]);

  const adicionar = useCallback((produto: Produto, quantidade: number) => {
    setItens((atual) => adicionarItem(atual, produto.codigo, quantidade));
    setPedidoAberto(false);
    contadorAviso.current += 1;
    setAviso({ id: contadorAviso.current, produto, quantidade });
  }, []);

  const definirQuantidade = useCallback((codigo: string, quantidade: number) => {
    setItens((atual) => definirQtd(atual, codigo, quantidade));
    setPedidoAberto(false);
  }, []);

  const remover = useCallback((codigo: string) => {
    setItens((atual) => removerItem(atual, codigo));
    setPedidoAberto(false);
  }, []);

  const limpar = useCallback(() => {
    setItens([]);
    setPedidoAberto(false);
  }, []);

  const valor = useMemo<ValorCarrinho>(
    () => ({
      itens,
      resumo,
      totalUnidades: itens.reduce((soma, i) => soma + i.quantidade, 0),
      quantidadeNoCarrinho: (codigo) => itens.find((i) => i.codigo === codigo)?.quantidade ?? 0,
      adicionar,
      definirQuantidade,
      remover,
      limpar,
      gavetaAberta,
      abrirGaveta,
      fecharGaveta,
      irPara,
      pedidoAberto,
      marcarPedidoAberto: () => setPedidoAberto(true),
      manterItens: () => setPedidoAberto(false),
      aviso,
      fecharAviso: () => setAviso(null),
      removidosIndisponiveis,
      dispensarRemovidos: () => setRemovidos(0),
      semArmazenamento,
    }),
    [itens, resumo, adicionar, definirQuantidade, remover, limpar, gavetaAberta, abrirGaveta, fecharGaveta, irPara, pedidoAberto, aviso, removidosIndisponiveis, semArmazenamento],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useCarrinho(): ValorCarrinho {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useCarrinho precisa estar dentro de CarrinhoProvider');
  return valor;
}
