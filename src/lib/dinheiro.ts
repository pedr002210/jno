/**
 * Valores monetários são sempre tratados em CENTAVOS (números inteiros)
 * para evitar erros de arredondamento de ponto flutuante.
 */

/** Formata centavos no padrão brasileiro: 2590 -> "R$ 25,90". */
export function formatarPreco(centavos: number): string {
  if (!Number.isFinite(centavos)) return 'R$ 0,00';
  const negativo = centavos < 0;
  const absoluto = Math.round(Math.abs(centavos));
  const reais = Math.floor(absoluto / 100);
  const resto = absoluto % 100;
  const reaisComMilhar = String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negativo ? '-' : ''}R$ ${reaisComMilhar},${String(resto).padStart(2, '0')}`;
}

/**
 * Converte um valor escrito no padrão brasileiro em centavos.
 * Aceita: "10", "34,5", "25,90", "1.234,56", "R$ 1.234,56", "12.5".
 * Lança erro para textos vazios, negativos ou não numéricos.
 */
export function converterPrecoBR(texto: string): number {
  const limpo = texto.replace(/R\$/gi, '').replace(/\s| /g, '');
  if (limpo === '') throw new Error('valor vazio');
  if (!/^\d[\d.,]*$/.test(limpo)) throw new Error(`valor inválido: "${texto}"`);

  let inteiro: string;
  let decimais: string;
  if (limpo.includes(',')) {
    // Vírgula é o separador decimal; pontos são separadores de milhar.
    const partes = limpo.split(',');
    if (partes.length !== 2) throw new Error(`valor inválido: "${texto}"`);
    inteiro = partes[0].replace(/\./g, '');
    decimais = partes[1];
  } else if (limpo.includes('.')) {
    // Sem vírgula: "1.234" é milhar; "12.5" é decimal.
    const partes = limpo.split('.');
    const ultimo = partes[partes.length - 1];
    if (partes.length === 2 && ultimo.length !== 3) {
      inteiro = partes[0];
      decimais = ultimo;
    } else {
      inteiro = partes.join('');
      decimais = '';
    }
  } else {
    inteiro = limpo;
    decimais = '';
  }
  if (!/^\d+$/.test(inteiro) || !/^\d*$/.test(decimais)) throw new Error(`valor inválido: "${texto}"`);

  const doisDigitos = Number((decimais + '00').slice(0, 2));
  const arredonda = decimais.length > 2 && Number(decimais[2]) >= 5 ? 1 : 0;
  return Number(inteiro) * 100 + doisDigitos + arredonda;
}
