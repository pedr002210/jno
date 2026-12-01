import { useEffect } from 'react';
import { CarrinhoProvider, useCarrinho } from './cart/CarrinhoContexto';
import { CatalogoProvider } from './catalog/CatalogoContexto';
import { AvisoAdicionado, BarraCarrinhoMovel } from './components/AvisosCarrinho';
import { Cabecalho } from './components/Cabecalho';
import { GavetaCarrinho } from './components/GavetaCarrinho';
import { LimiteDeErro } from './components/LimiteDeErro';
import { Rodape } from './components/Rodape';
import { EMPRESA } from './config/empresa';
import { useRota, type Pagina } from './lib/rota';
import { PaginaCatalogo } from './pages/PaginaCatalogo';
import { PaginaInicio } from './pages/PaginaInicio';
import { PaginaCarrinho, PaginaContato, PaginaNaoEncontrada } from './pages/PaginasSimples';

const TITULOS: Record<Pagina, string> = {
  inicio: `${EMPRESA.nome} | Peças e componentes para celular em São Paulo`,
  catalogo: `Catálogo de peças | ${EMPRESA.nome}`,
  carrinho: `Carrinho | ${EMPRESA.nome}`,
  contato: `Contato e endereço | ${EMPRESA.nome}`,
  'nao-encontrada': `Página não encontrada | ${EMPRESA.nome}`,
};

function Conteudo() {
  const rota = useRota();
  const carrinho = useCarrinho();
  const temBarraMovel = carrinho.totalUnidades > 0 && rota.pagina !== 'carrinho';

  useEffect(() => {
    document.title = TITULOS[rota.pagina];
    window.scrollTo(0, 0);
  }, [rota.pagina]);

  let pagina;
  switch (rota.pagina) {
    case 'inicio':
      pagina = <PaginaInicio />;
      break;
    case 'catalogo':
      pagina = <PaginaCatalogo />;
      break;
    case 'carrinho':
      pagina = <PaginaCarrinho />;
      break;
    case 'contato':
      pagina = <PaginaContato />;
      break;
    default:
      pagina = <PaginaNaoEncontrada />;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => document.getElementById('conteudo')?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-bold focus:text-grafite"
      >
        Pular para o conteúdo
      </button>
      <Cabecalho />
      <main id="conteudo" tabIndex={-1} className="min-h-[60vh] outline-none">
        {pagina}
      </main>
      <Rodape />
      {temBarraMovel && <div className="h-[76px] bg-preto md:hidden" aria-hidden="true" />}
      <BarraCarrinhoMovel />
      <AvisoAdicionado />
      <GavetaCarrinho />
    </>
  );
}

export function App() {
  return (
    <LimiteDeErro>
      <CatalogoProvider>
        <CarrinhoProvider>
          <Conteudo />
        </CarrinhoProvider>
      </CatalogoProvider>
    </LimiteDeErro>
  );
}
