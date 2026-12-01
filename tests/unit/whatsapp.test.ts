import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resumir } from '../../src/cart/carrinho';
import type { Produto } from '../../src/catalog/tipos';
import { linkWhatsApp, mensagemPedido } from '../../src/whatsapp/mensagem';

const produto = (codigo: string, descricao: string, precoCentavos: number, unidade = 'UNIDADE'): Produto => ({
  codigo,
  codigoBarras: '',
  unidade,
  descricao,
  marca: '',
  categoria: 'outros',
  precoCentavos,
});

test('monta a mensagem no formato combinado (exemplo do pedido)', () => {
  const catalogo = new Map([
    ['1', produto('1', 'Tela Samsung A15', 8500)],
    ['2', produto('2', 'Conector de carga Moto G54', 1200)],
  ]);
  const r = resumir(
    [
      { codigo: '1', quantidade: 2 },
      { codigo: '2', quantidade: 3 },
    ],
    catalogo,
  );
  const esperado = [
    'Olá! Gostaria de fazer um pedido na Districell Eletrônicos.',
    '',
    '*Meu pedido:*',
    '',
    '1. Tela Samsung A15',
    '   Cód.: 1',
    '   Quantidade: 2',
    '   Valor unitário: R$ 85,00',
    '   Subtotal: R$ 170,00',
    '',
    '2. Conector de carga Moto G54',
    '   Cód.: 2',
    '   Quantidade: 3',
    '   Valor unitário: R$ 12,00',
    '   Subtotal: R$ 36,00',
    '',
    '*Total do pedido: R$ 206,00*',
    '',
    'Aguardo confirmação da disponibilidade. Obrigado!',
  ].join('\n');
  assert.equal(mensagemPedido('Districell Eletrônicos', r.linhas, r.totalCentavos), esperado);
});

test('indica a unidade quando não é UNIDADE', () => {
  const catalogo = new Map([['9', produto('9', 'FONE TESTE', 2490, 'CAIXA')]]);
  const r = resumir([{ codigo: '9', quantidade: 2 }], catalogo);
  assert.match(mensagemPedido('Loja', r.linhas, r.totalCentavos), /Quantidade: 2 \(CAIXA\)/);
});

test('gera o link do WhatsApp com a mensagem codificada', () => {
  const mensagem = 'Olá! Pedido: TELA C/ ARO & 100% — R$ 10,00\nLinha 2 #3 ?x=1';
  const link = linkWhatsApp('+55 11 91974-5595', mensagem);
  assert.ok(link.startsWith('https://wa.me/5511919745595?text='));
  const texto = new URL(link).searchParams.get('text');
  assert.equal(texto, mensagem);
  assert.ok(!/[\s#&]/.test(link.split('?text=')[1]), 'nada pode ficar sem codificar');
  assert.equal(linkWhatsApp('5511919745595'), 'https://wa.me/5511919745595');
});
