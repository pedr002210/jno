/**
 * Trilhas de placa saindo do "chip" de busca (decoração da página inicial).
 * Desenho original: linhas com dobras de 45° terminando em contatos, como numa placa de celular.
 * Coordenadas: o chip ocupa y = 8..72 (centro em 40) e termina em x = 0.
 */
const TRILHAS_AMBAR = [
  'M0 14 H48 L96 -34',
  'M0 25 H150 L200 -25 H470 L500 -55',
  'M0 36 H330 L366 0 H640 L680 -40 H1200',
  'M0 47 H263',
  'M273 47 H760 L800 87 H1200',
  'M0 58 H300 L360 118 H555',
  'M0 69 H270 L350 149 H880 L900 169',
];

/** Trilhas de "outra camada" da placa, mais apagadas. */
const TRILHAS_COBALTO = [
  'M560 -90 V-62 L590 -32 H1080 L1120 8 H1200',
  'M610 170 V140 L650 100 H1000 L1030 70 H1200',
  'M980 -90 V-44 L1010 -14 V-3',
];

const CONTATOS: Array<[number, number]> = [
  [96, -34],
  [500, -55],
  [268, 47],
  [560, 118],
  [1010, 2],
];

export function TrilhasBusca() {
  return (
    <svg
      className="pointer-events-none absolute left-full top-1/2 hidden h-[260px] w-[1200px] -translate-y-1/2 md:block"
      viewBox="0 -90 1200 260"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {TRILHAS_COBALTO.map((d) => (
        <path key={d} d={d} pathLength={1} className="trilha" stroke="#55555d" strokeOpacity="0.7" strokeWidth="2" strokeLinejoin="round" />
      ))}
      {TRILHAS_AMBAR.map((d) => (
        <path key={d} d={d} pathLength={1} className="trilha" stroke="#f86c00" strokeOpacity="0.62" strokeWidth="2" strokeLinejoin="round" />
      ))}
      {CONTATOS.map(([x, y]) => (
        <circle key={`${x}-${y}`} className="contato-trilha" cx={x} cy={y} r="5.5" fill="#121212" stroke="#f86c00" strokeOpacity="0.9" strokeWidth="2" />
      ))}
    </svg>
  );
}

/** Versão pequena para o celular, no canto da faixa de destaque. */
export function TrilhasCanto() {
  return (
    <svg
      className="pointer-events-none absolute right-0 top-0 h-[180px] w-[220px] md:hidden"
      viewBox="0 0 220 180"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M220 34 H150 L120 64 H97" stroke="#f86c00" strokeOpacity="0.4" strokeWidth="2" strokeLinejoin="round" />
      <path d="M220 58 H176 L140 94 V125" stroke="#f86c00" strokeOpacity="0.3" strokeWidth="2" strokeLinejoin="round" />
      <path d="M190 0 V18 L170 38" stroke="#55555d" strokeOpacity="0.7" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="92" cy="64" r="5" fill="#121212" stroke="#f86c00" strokeOpacity="0.6" strokeWidth="2" />
      <circle cx="140" cy="130" r="5" fill="#121212" stroke="#f86c00" strokeOpacity="0.5" strokeWidth="2" />
    </svg>
  );
}
