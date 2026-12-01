/**
 * Logo oficial da Districell (arquivos em public/assets/marca, gerados por marca/gerar-logos.py).
 * "escuro": para fundos claros (cabeçalho). "claro": para fundos pretos (rodapé).
 */
const ARQUIVOS = {
  escuro: 'assets/marca/logo-districell.png',
  claro: 'assets/marca/logo-districell-claro.png',
} as const;

export function ImagemLogo({ variante = 'escuro', className }: { variante?: keyof typeof ARQUIVOS; className?: string }) {
  return <img src={ARQUIVOS[variante]} alt="Districell Eletrônicos" width={228} height={168} className={className} decoding="async" />;
}

export function Logo() {
  return (
    <a href="#/" className="flex shrink-0 items-center rounded-lg" title="Página inicial">
      <ImagemLogo className="h-12 w-auto md:h-[3.75rem]" />
    </a>
  );
}
