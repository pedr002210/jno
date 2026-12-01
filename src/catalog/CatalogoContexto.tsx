import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { indexar, type ProdutoIndexado } from './busca';
import { fonteAtiva } from './fonte';
import type { Catalogo, Produto } from './tipos';

type EstadoCatalogo =
  | { estado: 'carregando' }
  | { estado: 'erro'; mensagem: string }
  | { estado: 'pronto'; catalogo: Catalogo; indice: ProdutoIndexado[]; porCodigo: Map<string, Produto> };

type ValorCatalogo = EstadoCatalogo & { tentarDeNovo: () => void };

const Contexto = createContext<ValorCatalogo | null>(null);

export function CatalogoProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoCatalogo>({ estado: 'carregando' });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    fonteAtiva
      .carregar()
      .then((catalogo) => {
        if (!ativo) return;
        setEstado({
          estado: 'pronto',
          catalogo,
          indice: indexar(catalogo.produtos),
          porCodigo: new Map(catalogo.produtos.map((p) => [p.codigo, p])),
        });
      })
      .catch((erro: unknown) => {
        if (!ativo) return;
        setEstado({ estado: 'erro', mensagem: erro instanceof Error ? erro.message : 'Não foi possível carregar os produtos.' });
      });
    return () => {
      ativo = false;
    };
  }, [tentativa]);

  const tentarDeNovo = useCallback(() => {
    // O arquivo de produtos é carregado pela página; recarregar é a forma mais segura de tentar de novo.
    if (window.DISTRICELL_CATALOGO === undefined) window.location.reload();
    else setTentativa((t) => t + 1);
  }, []);

  const valor = useMemo(() => ({ ...estado, tentarDeNovo }), [estado, tentarDeNovo]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useCatalogo(): ValorCatalogo {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useCatalogo precisa estar dentro de CatalogoProvider');
  return valor;
}
