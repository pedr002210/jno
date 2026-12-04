import { useState } from 'react';
import { LuCircleCheck, LuMessageCircle, LuSearch, LuTrash2, LuTriangleAlert } from 'react-icons/lu';
import { useCarrinho } from '../cart/CarrinhoContexto';
import { useCatalogo } from '../catalog/CatalogoContexto';
import { EMPRESA } from '../config/empresa';
import { formatarPreco } from '../lib/dinheiro';
import { linkWhatsApp, mensagemPedido } from '../whatsapp/mensagem';
import { MiniaturaProduto } from './FotoProduto';
import { rotuloUnidade } from './LinhaProduto';
import { SeletorQuantidade } from './SeletorQuantidade';

/** Lista do carrinho com totais e finalização pelo WhatsApp (usada na gaveta e na página). */
export function ConteudoCarrinho({
  aoContinuar,
  aoBuscarPecas,
  idTitulo,
}: {
  /** "Continuar comprando": fecha a gaveta ou volta ao catálogo. */
  aoContinuar: () => void;
  /** "Buscar peças" no carrinho vazio. */
  aoBuscarPecas: () => void;
  idTitulo: string;
}) {
  const carrinho = useCarrinho();
  const catalogo = useCatalogo();
  const [confirmarLimpeza, setConfirmarLimpeza] = useState(false);
  const { linhas, totalCentavos, totalUnidades } = carrinho.resumo;
  const carregando = catalogo.estado === 'carregando' && carrinho.itens.length > 0;
  const semCatalogo = catalogo.estado === 'erro' && carrinho.itens.length > 0;
  const linkPedido = linkWhatsApp(EMPRESA.whatsapp.numero, mensagemPedido(EMPRESA.nome, linhas, totalCentavos));

  const titulo = (
    <div>
      <h2 id={idTitulo} className="text-xl font-bold tracking-tight text-grafite">
        Seu carrinho
      </h2>
      {linhas.length > 0 && (
        <p className="mt-0.5 text-sm text-cinza" data-testid="resumo-quantidades">
          {linhas.length} {linhas.length === 1 ? 'produto' : 'produtos'}, {totalUnidades} {totalUnidades === 1 ? 'unidade' : 'unidades'}
        </p>
      )}
    </div>
  );

  const avisos = (
    <>
      {carrinho.removidosIndisponiveis > 0 && (
        <div role="status" className="mx-5 mt-4 flex gap-3 rounded-xl bg-laranja-claro p-3 text-sm text-grafite">
          <LuTriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-laranja-escuro" aria-hidden="true" />
          <p>
            {carrinho.removidosIndisponiveis === 1
              ? 'Um item salvo no seu carrinho saiu do catálogo e foi removido.'
              : `${carrinho.removidosIndisponiveis} itens salvos no seu carrinho saíram do catálogo e foram removidos.`}{' '}
            <button type="button" onClick={carrinho.dispensarRemovidos} className="font-medium text-destaque underline underline-offset-2">
              Entendi
            </button>
          </p>
        </div>
      )}
      {carrinho.semArmazenamento && (
        <p role="status" className="mx-5 mt-4 rounded-xl bg-nevoa p-3 text-sm text-ardosia">
          Este navegador não permite salvar o carrinho. Finalize o pedido antes de fechar a página.
        </p>
      )}
    </>
  );

  if (carregando) {
    return (
      <div className="flex flex-1 flex-col">
        <div className="border-b border-linha px-5 py-4">{titulo}</div>
        <p className="p-5 text-ardosia">Carregando os preços…</p>
      </div>
    );
  }

  if (semCatalogo) {
    return (
      <div className="flex flex-1 flex-col">
        <div className="border-b border-linha px-5 py-4">{titulo}</div>
        <div className="flex flex-col items-start gap-4 p-5" role="alert">
          <p className="text-ardosia">
            Não foi possível carregar os preços agora. Seus {carrinho.totalUnidades} itens continuam salvos neste navegador.
          </p>
          <button
            type="button"
            onClick={catalogo.tentarDeNovo}
            className="h-11 rounded-xl bg-preto px-4 font-bold text-white hover:bg-preto-2"
          >
            Tentar de novo
          </button>
        </div>
      </div>
    );
  }

  if (linhas.length === 0) {
    return (
      <div className="flex flex-1 flex-col">
        <div className="border-b border-linha px-5 py-4">{titulo}</div>
        {avisos}
        <div className="flex flex-1 flex-col items-start gap-4 p-5" data-testid="carrinho-vazio">
          <p className="text-[17px] font-medium text-grafite">Seu carrinho está vazio.</p>
          <p className="text-ardosia">Busque a peça pelo modelo e toque em Adicionar. Você pode juntar vários produtos antes de enviar o pedido.</p>
          <a
            href="#/catalogo"
            data-testid="buscar-pecas"
            onClick={(e) => {
              e.preventDefault();
              aoBuscarPecas();
            }}
            className="pressiona inline-flex h-11 items-center gap-2 rounded-xl bg-preto px-4 font-bold text-white hover:bg-preto-2"
          >
            <LuSearch className="h-4 w-4" aria-hidden="true" />
            Buscar peças
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-start justify-between gap-4 border-b border-linha px-5 py-4">{titulo}</div>
      {avisos}

      <ul className="min-h-0 flex-1 divide-y divide-linha overflow-y-auto overscroll-contain" data-testid="itens-carrinho">
        {linhas.map(({ produto, quantidade, subtotalCentavos }) => {
          const unidade = rotuloUnidade(produto.unidade) ?? 'unidade';
          return (
            <li key={produto.codigo} className="px-5 py-4" data-testid="item-carrinho" data-codigo={produto.codigo}>
              <div className="flex items-start gap-3">
                <MiniaturaProduto produto={produto} className="h-12 w-12" />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium leading-snug text-grafite [overflow-wrap:anywhere]">{produto.descricao}</p>
                  <p className="mt-1 flex flex-wrap gap-x-3 text-[13px] text-cinza">
                    <span>
                      Cód. <span className="tabular-nums">{produto.codigo}</span>
                    </span>
                    <span className="tabular-nums" data-testid="preco-unitario">
                      {formatarPreco(produto.precoCentavos)} por {unidade}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => carrinho.remover(produto.codigo)}
                  aria-label={`Remover ${produto.descricao} do carrinho`}
                  data-testid="remover"
                  className="-mr-2 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-lg text-cinza hover:bg-alerta-claro hover:text-alerta"
                >
                  <LuTrash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <SeletorQuantidade
                  compacto
                  valor={quantidade}
                  aoMudar={(n) => carrinho.definirQuantidade(produto.codigo, n)}
                  rotulo={`Quantidade de ${produto.descricao}`}
                />
                <p className="text-right">
                  <span className="block text-[12px] text-cinza">Subtotal</span>
                  <span className="text-[17px] font-bold tabular-nums text-grafite" data-testid="subtotal">
                    {formatarPreco(subtotalCentavos)}
                  </span>
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-linha bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-[15px] font-medium text-ardosia">Total do pedido</span>
          <span className="text-2xl font-extrabold tabular-nums tracking-tight text-grafite" data-testid="total-pedido">
            {formatarPreco(totalCentavos)}
          </span>
        </div>

        {carrinho.pedidoAberto ? (
          <div className="mt-4 rounded-xl bg-whats-claro p-4" role="status" data-testid="pedido-aberto">
            <p className="flex items-center gap-2 font-bold text-whats-escuro">
              <LuCircleCheck className="h-5 w-5" aria-hidden="true" />
              Pedido aberto no WhatsApp
            </p>
            <p className="mt-1.5 text-sm text-grafite">
              Envie a mensagem na conversa com a Districell. A loja confirma a disponibilidade por lá. Se o WhatsApp não abriu,{' '}
              <a href={linkPedido} target="_blank" rel="noopener noreferrer" className="font-medium text-destaque underline underline-offset-2">
                abra a conversa de novo
              </a>
              .
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={carrinho.manterItens}
                className="h-11 rounded-xl border border-linha-forte bg-white font-medium text-grafite hover:bg-nevoa"
              >
                Manter itens
              </button>
              <button
                type="button"
                onClick={carrinho.limpar}
                data-testid="limpar-apos-pedido"
                className="h-11 rounded-xl bg-preto font-medium text-white hover:bg-preto-2"
              >
                Limpar carrinho
              </button>
            </div>
          </div>
        ) : (
          <>
            <a
              href={linkPedido}
              target="_blank"
              rel="noopener noreferrer"
              onClick={carrinho.marcarPedidoAberto}
              data-testid="finalizar"
              className="pressiona mt-4 flex h-13 w-full items-center justify-center gap-2.5 rounded-xl bg-whats px-4 text-[17px] font-bold text-white hover:bg-whats-escuro"
            >
              <LuMessageCircle className="h-5 w-5" aria-hidden="true" />
              Finalizar pedido no WhatsApp
            </a>
            <p className="mt-2.5 text-[13px] leading-snug text-cinza">
              O pedido vai pronto para o WhatsApp da Districell, no {EMPRESA.telefone.exibicao}. Nada é cobrado pelo site.
            </p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <button type="button" onClick={aoContinuar} className="h-10 rounded-lg px-1 font-medium text-destaque hover:underline">
                Continuar comprando
              </button>
              {confirmarLimpeza ? (
                <span className="flex items-center gap-2 text-sm">
                  <span className="text-ardosia">Tirar tudo?</span>
                  <button
                    type="button"
                    onClick={() => {
                      carrinho.limpar();
                      setConfirmarLimpeza(false);
                    }}
                    data-testid="confirmar-limpar"
                    className="h-9 rounded-lg bg-alerta px-3 font-medium text-white"
                  >
                    Limpar
                  </button>
                  <button type="button" onClick={() => setConfirmarLimpeza(false)} className="h-9 rounded-lg px-2 font-medium text-ardosia">
                    Cancelar
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmarLimpeza(true)}
                  data-testid="limpar-carrinho"
                  className="h-10 rounded-lg px-1 text-sm font-medium text-ardosia hover:text-alerta"
                >
                  Limpar carrinho
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
