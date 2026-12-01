/**
 * Categorias do catálogo.
 *
 * A tabela do Futura não tem uma coluna de categoria, então a categoria é
 * derivada do INÍCIO da descrição de cada produto (ex.: "TELA ...", "BATERIA ...").
 * As regras ficam aqui para serem fáceis de ajustar. Se no futuro o Futura
 * fornecer o grupo/seção do produto, basta preencher o campo `categoria`
 * diretamente na importação.
 */

export const CATEGORIAS = [
  { id: 'telas', nome: 'Telas' },
  { id: 'baterias', nome: 'Baterias' },
  { id: 'placas-de-carga', nome: 'Placas de carga' },
  { id: 'tampas', nome: 'Tampas e carcaças' },
  { id: 'flex', nome: 'Flex e FPC' },
  { id: 'conectores', nome: 'Docks e conectores' },
  { id: 'cameras', nome: 'Câmeras e lentes' },
  { id: 'gavetas', nome: 'Gavetas de chip' },
  { id: 'audio', nome: 'Alto-falantes e auriculares' },
  { id: 'botoes', nome: 'Botões e teclas' },
  { id: 'acessorios', nome: 'Carregadores, cabos e acessórios' },
  { id: 'ferramentas', nome: 'Ferramentas e insumos' },
  { id: 'outros', nome: 'Outros' },
] as const;

export type CategoriaId = (typeof CATEGORIAS)[number]['id'];

const IDS = new Set<string>(CATEGORIAS.map((c) => c.id));

export function ehCategoriaValida(id: string): id is CategoriaId {
  return IDS.has(id);
}

export function nomeCategoria(id: string): string {
  return CATEGORIAS.find((c) => c.id === id)?.nome ?? 'Outros';
}

/** Regras em ordem de prioridade: a primeira que casar define a categoria. */
const REGRAS: Array<[CategoriaId, RegExp]> = [
  ['telas', /^tela\b/],
  ['telas', /^(?!flex\b).*\boled\b/],
  ['baterias', /^bateria\b/],
  ['placas-de-carga', /^placa\b/],
  ['tampas', /^(tampa|carcaca)\b/],
  ['flex', /^(flex|fpc|nfc)\b/],
  ['conectores', /^(dock|conector)\b/],
  ['cameras', /^(kit lente|lente|camera)\b/],
  ['gavetas', /^gaveta\b/],
  ['audio', /^(alto falante|auricular)/],
  ['botoes', /^(botao|tecla)\b/],
  ['acessorios', /^(carregador|cabo|fonte|fone|headphone|suporte)\b/],
  ['ferramentas', /^(cola|alcool|chave|kit chave|kit espatula|pinca|ventosa|pacote|caixa organizadora)\b/],
];

function normalizarParaRegra(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function categorizar(descricao: string): CategoriaId {
  const texto = normalizarParaRegra(descricao);
  for (const [categoria, regra] of REGRAS) {
    if (regra.test(texto)) return categoria;
  }
  return 'outros';
}
