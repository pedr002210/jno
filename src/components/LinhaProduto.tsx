import { memo, useEffect, useState } from 'react';
import { LuCheck, LuMessageCircle, LuShoppingCart } from 'react-icons/lu';
import { useCarrinho } from '../cart/CarrinhoContexto';
import type { Produto } from '../catalog/tipos';
import { EMPRESA } from '../config/empresa';
import { formatarPreco } from '../lib/dinheiro';
import { linkWhatsApp, mensagemConsultaPreco } from '../whatsapp/mensagem';
import { FotoProduto } from './FotoProduto';
import { SeletorQuantidade } from './SeletorQuantidade';

const UNIDADES: Record<string, string> = { CAIXA: 'caixa', DUZIA: 'dúzia', PACOTE: 'pacote', KIT: 'kit' };

export function rotuloUnidade(unidade: string): string | null {
  if (!unidade || unidade === 'UNIDADE') return null;
  return UNIDADES[unidade] ?? unidade.toLowerCase();
}

/** Um produto do catálogo, no formato de linha de tabela de preços. */
export const LinhaProduto = memo(function LinhaProduto({ produto, nivelTitulo = 'h3' }: { produto: Produto; nivelTitulo?: 'h2' | 'h3' }) {
  const Titulo = nivelTitulo;
  const carrinho = useCarrinho();
  const [quantidade, setQuantidade] = useState(1);
  const [confirmado, setConfirmado] = useState(false);
  const noCarrinho = carrinho.quantidadeNoCarrinho(produto.codigo);
  const semPreco = produto.precoCentavos <= 0;
  const semEstoque = produto.estoque === 0;
  const unidade = rotuloUnidade(produto.unidade);

  useEffect(() => {
    if (!confirmado) return;
    const t = window.setTimeout(() => setConfirmado(false), 1600);
    return () => window.clearTimeout(t);
  }, [confirmado]);

  function adicionar() {
    carrinho.adicionar(produto, quantidade);
    setQuantidade(1);
    setConfirmado(true);
  }

  return (
    // Celular (lista estreita): foto | descrição e, embaixo, o preço  /  quantidade + botão em linha inteira.
    // Médio (@md, 448px ou mais): foto | descrição | preço  /  quantidade + botão em linha inteira.
    // Largo (@2xl, 672px ou mais): foto | descrição | preço | quantidade + botão, numa linha só.
    <li
      className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 px-4 py-4 sm:px-5 @md:grid-cols-[auto_minmax(0,1fr)_auto] @md:gap-x-4 @md:gap-y-3 @2xl:grid-cols-[auto_minmax(0,1fr)_auto_auto] @2xl:items-center @2xl:gap-x-6"
      data-testid="produto"
      data-codigo={produto.codigo}
    >
      <FotoProduto produto={produto} className="row-span-2 h-16 w-16 @md:row-span-1 @2xl:h-[72px] @2xl:w-[72px]" />

      <div className="min-w-0">
        <Titulo className="text-[15px] font-medium leading-snug text-grafite [overflow-wrap:anywhere]" data-testid="descricao">
          {produto.descricao}
        </Titulo>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-cinza">
          {produto.marca && <span className="font-medium text-ardosia">{produto.marca}</span>}
          <span>
            Cód. <span className="tabular-nums">{produto.codigo}</span>
          </span>
          {unidade && (
            <span className="rounded-md bg-laranja-claro px-1.5 py-0.5 text-[12px] font-medium text-grafite">Preço por {unidade}</span>
          )}
          {noCarrinho > 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-destaque" data-testid="no-carrinho">
              <LuCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {noCarrinho} no carrinho
            </span>
          )}
        </p>
      </div>

      <p className="text-left @md:text-right @2xl:min-w-[7rem]" data-testid="preco">
        {semPreco ? (
          <span className="block text-[15px] font-medium leading-snug text-ardosia @md:max-w-[7.5rem] @2xl:max-w-none">Preço sob consulta</span>
        ) : (
          <span className="whitespace-nowrap text-[1.3rem] font-bold leading-tight tabular-nums tracking-tight text-grafite">
            {formatarPreco(produto.precoCentavos)}
          </span>
        )}
      </p>

      <div className="col-span-2 mt-1 flex items-center gap-2 @md:col-span-3 @md:mt-0 @2xl:col-span-1" data-testid="acoes">
        {semPreco ? (
          <a
            href={linkWhatsApp(EMPRESA.whatsapp.numero, mensagemConsultaPreco(EMPRESA.nome, produto))}
            target="_blank"
            rel="noopener noreferrer"
            className="pressiona inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-whats px-3.5 text-[15px] font-medium text-whats hover:bg-whats-claro @2xl:flex-none"
          >
            <LuMessageCircle className="h-4 w-4" aria-hidden="true" />
            Consultar preço
          </a>
        ) : semEstoque ? (
          <span className="text-[15px] font-medium text-alerta">Sem estoque</span>
        ) : (
          <>
            <SeletorQuantidade valor={quantidade} aoMudar={setQuantidade} rotulo={`Quantidade de ${produto.descricao}`} />
            <button
              type="button"
              onClick={adicionar}
              data-testid="adicionar"
              aria-label={`Adicionar ${produto.descricao} ao carrinho`}
              className={`pressiona inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-[15px] font-bold @2xl:min-w-[8.5rem] @2xl:flex-none ${
                confirmado ? 'bg-preto text-white' : 'bg-laranja text-preto hover:bg-laranja-escuro'
              }`}
            >
              {confirmado ? <LuCheck className="h-4 w-4" aria-hidden="true" /> : <LuShoppingCart className="h-4 w-4" aria-hidden="true" />}
              {confirmado ? 'Adicionado' : 'Adicionar'}
            </button>
          </>
        )}
      </div>
    </li>
  );
});
