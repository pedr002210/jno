/**
 * Monta a mensagem do pedido e o link do WhatsApp.
 * Formato: https://wa.me/<número só com dígitos>?text=<mensagem codificada>
 */
import { formatarPreco } from '../lib/dinheiro';
import type { LinhaCarrinho } from '../cart/carrinho';
import type { Produto } from '../catalog/tipos';

export function linkWhatsApp(numero: string, mensagem?: string): string {
  const digitos = numero.replace(/\D/g, '');
  return mensagem ? `https://wa.me/${digitos}?text=${encodeURIComponent(mensagem)}` : `https://wa.me/${digitos}`;
}

function rotuloUnidade(unidade: string): string {
  return unidade && unidade !== 'UNIDADE' ? ` (${unidade})` : '';
}

/** Mensagem do pedido no formato combinado com a Districell. */
export function mensagemPedido(nomeLoja: string, linhas: LinhaCarrinho[], totalCentavos: number): string {
  const itens = linhas.map((l, i) =>
    [
      `${i + 1}. ${l.produto.descricao}`,
      `   Cód.: ${l.produto.codigo}`,
      `   Quantidade: ${l.quantidade}${rotuloUnidade(l.produto.unidade)}`,
      `   Valor unitário: ${formatarPreco(l.produto.precoCentavos)}`,
      `   Subtotal: ${formatarPreco(l.subtotalCentavos)}`,
    ].join('\n'),
  );
  return [
    `Olá! Gostaria de fazer um pedido na ${nomeLoja}.`,
    '',
    '*Meu pedido:*',
    '',
    itens.join('\n\n'),
    '',
    `*Total do pedido: ${formatarPreco(totalCentavos)}*`,
    '',
    'Aguardo confirmação da disponibilidade. Obrigado!',
  ].join('\n');
}

/** Pergunta de preço para produto com TABELA zerada. */
export function mensagemConsultaPreco(nomeLoja: string, produto: Produto): string {
  return `Olá! Gostaria de saber o preço e a disponibilidade deste produto na ${nomeLoja}:\n\n${produto.descricao}\nCód.: ${produto.codigo}`;
}

/** Quando a busca não encontra nada. */
export function mensagemProcura(nomeLoja: string, busca: string): string {
  return `Olá! Não encontrei no site da ${nomeLoja} o que estou procurando: ${busca.trim()}. Vocês têm?`;
}
