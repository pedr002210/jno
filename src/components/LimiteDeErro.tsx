import { Component, type ErrorInfo, type ReactNode } from 'react';
import { EMPRESA } from '../config/empresa';
import { linkWhatsApp } from '../whatsapp/mensagem';

interface Estado {
  erro: Error | null;
}

/** Se algo quebrar na tela, mostra uma saída clara em vez de uma página em branco. */
export class LimiteDeErro extends Component<{ children: ReactNode }, Estado> {
  state: Estado = { erro: null };

  static getDerivedStateFromError(erro: Error): Estado {
    return { erro };
  }

  componentDidCatch(erro: Error, info: ErrorInfo) {
    console.error('Erro na interface:', erro, info.componentStack);
  }

  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <h1 className="text-2xl font-extrabold tracking-tight text-grafite">A página não carregou direito</h1>
        <p className="mt-3 text-ardosia">
          Recarregue a página para tentar de novo. Os itens do seu carrinho continuam salvos neste navegador.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-11 rounded-xl bg-preto px-4 font-bold text-white hover:bg-preto-2"
          >
            Recarregar a página
          </button>
          <a
            href={linkWhatsApp(EMPRESA.whatsapp.numero, `Olá! Tive um problema no site da ${EMPRESA.nome}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center rounded-xl border border-linha-forte bg-white px-4 font-bold text-grafite"
          >
            Falar pelo WhatsApp
          </a>
        </div>
      </div>
    );
  }
}
