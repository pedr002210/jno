import { useState } from 'react';
import { LuMinus, LuPlus } from 'react-icons/lu';
import { limitarQuantidade, QUANTIDADE_MAXIMA, QUANTIDADE_MINIMA } from '../cart/carrinho';

interface Props {
  valor: number;
  aoMudar: (quantidade: number) => void;
  /** Ex.: "Quantidade de TELA SAMS A15" (para leitores de tela). */
  rotulo: string;
  compacto?: boolean;
}

/** Campo de quantidade com botões − e +. Aplica a mudança na hora (o total recalcula sozinho). */
export function SeletorQuantidade({ valor, aoMudar, rotulo, compacto = false }: Props) {
  // Enquanto o cliente digita, mostra o que ele digitou; no resto do tempo, a quantidade real.
  const [rascunho, setRascunho] = useState<string | null>(null);
  const texto = rascunho ?? String(valor);

  const tamanhoBotao = compacto ? 'h-9 w-9' : 'h-10 w-9 sm:w-10';
  const tamanhoCampo = compacto ? 'h-9 w-10' : 'h-10 w-11';

  return (
    <div className="inline-flex shrink-0 items-center rounded-xl border border-linha-forte bg-white" role="group" aria-label={rotulo}>
      <button
        type="button"
        onClick={() => aoMudar(limitarQuantidade(valor - 1))}
        disabled={valor <= QUANTIDADE_MINIMA}
        aria-label="Diminuir quantidade"
        className={`pressiona grid ${tamanhoBotao} place-items-center rounded-l-xl text-ardosia hover:bg-nevoa hover:text-grafite disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent`}
      >
        <LuMinus className="h-4 w-4" aria-hidden="true" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        aria-label="Quantidade"
        value={texto}
        onChange={(e) => {
          const digitos = e.target.value.replace(/\D/g, '').slice(0, 3);
          setRascunho(digitos);
          const numero = parseInt(digitos, 10);
          if (numero >= QUANTIDADE_MINIMA) aoMudar(limitarQuantidade(numero));
        }}
        onBlur={() => setRascunho(null)}
        onFocus={(e) => e.target.select()}
        className={`${tamanhoCampo} border-x border-linha text-center text-[15px] font-medium tabular-nums text-grafite focus-visible:outline-2 focus-visible:-outline-offset-2`}
      />
      <button
        type="button"
        onClick={() => aoMudar(limitarQuantidade(valor + 1))}
        disabled={valor >= QUANTIDADE_MAXIMA}
        aria-label="Aumentar quantidade"
        className={`pressiona grid ${tamanhoBotao} place-items-center rounded-r-xl text-ardosia hover:bg-nevoa hover:text-grafite disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent`}
      >
        <LuPlus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
