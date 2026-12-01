/**
 * Dados da empresa exibidos no site (contato, rodapé, links).
 * Altere aqui e rode `npm run build` para publicar.
 */
const ENDERECO_MAPS = 'Av. Antonelo da Messina, 642 - Sítio do Piqueri, São Paulo - SP, 02318-000';

export const EMPRESA = {
  nome: 'Districell Eletrônicos',
  descricaoCurta: 'Distribuidora de peças e componentes para celulares',

  endereco: {
    linha1: 'Av. Antonelo da Messina, 642',
    bairro: 'Sítio do Piqueri',
    cidade: 'São Paulo',
    uf: 'SP',
    linha2: 'Sítio do Piqueri, São Paulo – SP',
    cep: '02318-000',
    completo: 'Av. Antonelo da Messina, 642 – Sítio do Piqueri, São Paulo – SP, CEP 02318-000',
    /** Informação do cadastro da empresa no Google. */
    referencia: 'Localizada na PCI Assistência Técnica',
  },

  telefone: {
    exibicao: '(11) 91974-5595',
    link: 'tel:+5511919745595',
  },

  /** Número que recebe os pedidos, só dígitos com DDI 55. */
  whatsapp: {
    numero: '5511919745595',
    exibicao: '+55 11 91974-5595',
  },

  site: {
    url: 'https://districelleletronicos.com.br/',
    exibicao: 'districelleletronicos.com.br',
  },

  /** Só o horário que foi informado. Não acrescente dias ou horários sem confirmação. */
  horario: 'Funcionamento até 18h30',

  mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ENDERECO_MAPS)}`,

  avaliacoesGoogle: {
    quantidade: 5,
    /**
     * Abre a empresa no Google Maps, onde as avaliações aparecem.
     * Para um link direto, copie "Compartilhar" no Perfil da Empresa no Google e cole aqui.
     */
    url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Districell Eletrônicos, ${ENDERECO_MAPS}`)}`,
  },
} as const;
