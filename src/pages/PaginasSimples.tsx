import { useId } from 'react';
import { ConteudoCarrinho } from '../components/ConteudoCarrinho';
import { SecaoContato } from '../components/SecaoContato';
import { navegar } from '../lib/rota';

export function PaginaCarrinho() {
  const idTitulo = useId();
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-col overflow-hidden rounded-2xl border border-linha bg-white">
        <ConteudoCarrinho idTitulo={idTitulo} aoContinuar={() => navegar('#/catalogo')} aoBuscarPecas={() => navegar('#/catalogo')} />
      </div>
    </div>
  );
}

export function PaginaContato() {
  return <SecaoContato comoTitulo="h1" />;
}

export function PaginaNaoEncontrada() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-3xl font-extrabold tracking-tight text-grafite">Página não encontrada</h1>
      <p className="mt-3 text-ardosia">O endereço pode ter mudado. Volte ao início ou busque a peça no catálogo.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href="#/catalogo" className="inline-flex h-11 items-center rounded-xl bg-preto px-4 font-bold text-white hover:bg-preto-2">
          Ir para o catálogo
        </a>
        <a href="#/" className="inline-flex h-11 items-center rounded-xl border border-linha-forte bg-white px-4 font-bold text-grafite">
          Página inicial
        </a>
      </div>
    </div>
  );
}
