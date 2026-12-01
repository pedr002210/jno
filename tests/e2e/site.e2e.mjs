/**
 * Teste de ponta a ponta no navegador (Playwright), cobrindo a lista de verificação do projeto.
 *
 * Uso:  npm run build && npm run test:e2e
 * Na primeira vez: npx playwright install chromium
 * (Para usar o Chrome já instalado: CHROME_PATH=/caminho/do/chrome npm run test:e2e)
 *
 * Se dados/tabela.html existir, os preços da tela também são comparados direto com a coluna TABELA.
 * As capturas de tela ficam em tests/e2e/capturas/.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(RAIZ, 'dist');
const CAPTURAS = path.join(RAIZ, 'tests', 'e2e', 'capturas');
const ARQUIVO_TABELA = path.join(RAIZ, 'dados', 'tabela.html');
const WHATSAPP = '5511919745595';
const CAMPOS_PUBLICOS = ['codigo', 'codigoBarras', 'unidade', 'descricao', 'marca', 'categoria', 'precoCentavos', 'estoque'];

const brl = (c) => `R$ ${String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${String(c % 100).padStart(2, '0')}`;
const centavos = (v) => {
  const [i, d = ''] = v.replace(/\s/g, '').split(',');
  return Number(i.replace(/\./g, '')) * 100 + Number((d + '00').slice(0, 2));
};
const textoParaCentavos = (t) => centavos(t.replace('R$', '').trim());

/** Leitura simples e independente da tabela do Futura. */
function lerTabela(html) {
  const limpar = (s) => s.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const linhas = html
    .split(/<tr\b[^>]*>/i)
    .slice(1)
    .map((tr) => [...tr.split(/<\/tr>/i)[0].matchAll(/<(td|th)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => limpar(m[2])));
  const cab = linhas[0];
  const [iCod, iTab, iCusto, iTab2] = ['Cód. Interno', 'TABELA', 'Vl. Custo', 'TABELA 2'].map((n) => cab.indexOf(n));
  return new Map(linhas.slice(1).map((l) => [l[iCod], { tabela: centavos(l[iTab]), custo: centavos(l[iCusto]), tabela2: centavos(l[iTab2]) }]));
}

function iniciarServidor() {
  const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.txt': 'text/plain' };
  const servidor = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      let arquivo = path.join(DIST, decodeURIComponent(url.pathname));
      if (!arquivo.startsWith(DIST)) throw new Error();
      if ((await stat(arquivo)).isDirectory()) arquivo = path.join(arquivo, 'index.html');
      res.writeHead(200, { 'Content-Type': tipos[path.extname(arquivo)] ?? 'application/octet-stream' });
      res.end(await readFile(arquivo));
    } catch {
      res.writeHead(404).end('404');
    }
  });
  return new Promise((ok) => servidor.listen(0, '127.0.0.1', () => ok(servidor)));
}

const resultados = [];
async function verificar(item, nome, fn) {
  try {
    const detalhe = await fn();
    resultados.push({ item, ok: true });
    console.log(`  ✓ [${item}] ${nome}${detalhe ? ` (${detalhe})` : ''}`);
  } catch (erro) {
    resultados.push({ item, ok: false });
    console.log(`  ✗ [${item}] ${nome}\n      ${String(erro.message).split('\n').join('\n      ')}`);
  }
}

const errosConsole = [];
function vigiar(page, rotulo) {
  page.on('pageerror', (e) => errosConsole.push(`[${rotulo}] ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errosConsole.push(`[${rotulo}] ${m.text()}`);
  });
  return page;
}

/** Simula os sites externos (WhatsApp, Google, site oficial), já que o teste roda sem internet. */
async function simularExternos(contexto) {
  await contexto.route(/^https:\/\/(wa\.me|www\.google\.com|districelleletronicos\.com\.br)\//, (rota) =>
    rota.fulfill({ status: 200, contentType: 'text/html', body: '<p>externo simulado</p>' }),
  );
}

const VIEWPORTS = {
  'celular-360': { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  celular: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  tablet: { viewport: { width: 768, height: 1024 }, hasTouch: true },
  computador: { viewport: { width: 1366, height: 800 } },
};

async function principal() {
  if (!existsSync(path.join(DIST, 'index.html'))) throw new Error('Rode npm run build antes do teste.');
  mkdirSync(CAPTURAS, { recursive: true });
  const tabela = existsSync(ARQUIVO_TABELA) ? lerTabela(await readFile(ARQUIVO_TABELA, 'utf8')) : null;
  const servidor = await iniciarServidor();
  const BASE = `http://127.0.0.1:${servidor.address().port}/`;
  const navegador = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  console.log(`\nTestando ${BASE}${tabela ? ' (comparando com dados/tabela.html)' : ''}\n`);

  const ctx = await navegador.newContext(VIEWPORTS.computador);
  await simularExternos(ctx);
  const page = vigiar(await ctx.newPage(), 'computador');
  await page.goto(`${BASE}#/catalogo?ordem=nome`);
  await page.waitForSelector('[data-testid=produto]');
  const catalogo = await page.evaluate(() => window.DISTRICELL_CATALOGO);
  const porCodigo = new Map(catalogo.produtos.map((p) => [p.codigo, p]));

  // 1. Importação completa
  await verificar(1, 'todos os produtos da tabela foram importados e aparecem no site', async () => {
    assert.equal(catalogo.produtos.length, tabela ? tabela.size : catalogo.totalProdutos);
    if (tabela) for (const codigo of tabela.keys()) assert.ok(porCodigo.has(codigo), `faltando o código ${codigo}`);
    assert.match(await page.getByTestId('contagem-resultados').innerText(), new RegExp(`^${catalogo.produtos.length} produtos`));
    while (await page.getByTestId('mostrar-mais').count()) await page.getByTestId('mostrar-mais').click();
    const linhas = await page.getByTestId('produto').count();
    assert.equal(linhas, catalogo.produtos.length, 'todas as linhas devem aparecer na lista');
    return `${linhas} produtos listados`;
  });

  // 2. Preços só da TABELA
  await verificar(2, 'todos os preços exibidos vêm da coluna TABELA', async () => {
    const exibidos = await page.$$eval('[data-testid=produto]', (els) =>
      els.map((el) => [el.dataset.codigo, el.querySelector('[data-testid=preco]').innerText.trim()]),
    );
    let comparados = 0;
    for (const [codigo, texto] of exibidos) {
      const esperado = tabela ? tabela.get(codigo).tabela : porCodigo.get(codigo).precoCentavos;
      assert.equal(texto, esperado === 0 ? 'Preço sob consulta' : brl(esperado), `produto ${codigo}`);
      comparados++;
    }
    return `${comparados} preços conferidos${tabela ? ' direto na coluna TABELA' : ''}`;
  });

  // 3. Custo e TABELA 2 inacessíveis
  await verificar(3, 'custo e TABELA 2 não chegam ao navegador', async () => {
    for (const p of catalogo.produtos) for (const k of Object.keys(p)) assert.ok(CAMPOS_PUBLICOS.includes(k), `campo ${k} no produto ${p.codigo}`);
    const recursos = await page.evaluate(() => [location.href.split('#')[0], ...performance.getEntriesByType('resource').map((r) => r.name)]);
    const proibido = /vl\.?\s*custo|\bcusto\b|tabela\s*2|tabela2/i;
    for (const url of recursos.filter((u) => u.startsWith(BASE))) {
      const texto = await (await page.request.get(url)).text();
      assert.ok(!proibido.test(texto), `menção proibida em ${url}`);
    }
    for (const caminho of ['tabela.html', 'dados/tabela.html', 'src/data/catalogo.json']) {
      assert.equal((await page.request.get(BASE + caminho)).status(), 404, `${caminho} não pode estar publicado`);
    }
    if (tabela) {
      let diferentes = 0;
      for (const [codigo, v] of tabela) {
        const publicado = porCodigo.get(codigo);
        if (v.custo !== v.tabela) {
          diferentes++;
          assert.notEqual(publicado.precoCentavos, v.custo);
        }
        assert.equal(publicado.precoCentavos, v.tabela);
      }
      return `${recursos.length} arquivos varridos; ${diferentes} produtos com custo diferente da TABELA conferidos`;
    }
    return `${recursos.length} arquivos varridos`;
  });

  // 4. Pesquisa
  await verificar(4, 'a pesquisa encontra os produtos (descrição, marca, modelo, códigos)', async () => {
    const busca = page.locator('input[type=search]:visible').first();
    const contar = async () => Number((await page.getByTestId('contagem-resultados').innerText()).split(' ')[0]);
    const descricoes = async () => page.$$eval('[data-testid=produto] [data-testid=descricao]', (els) => els.map((e) => e.innerText));

    await busca.fill('tela a15');
    await page.waitForTimeout(150);
    assert.ok((await contar()) > 0);
    assert.ok((await descricoes()).every((d) => d.startsWith('TELA') && d.includes('A15')));

    const amostra = catalogo.produtos[17];
    await busca.fill(amostra.codigo);
    await page.waitForTimeout(150);
    assert.equal((await descricoes())[0], amostra.descricao, 'busca por código interno');
    await busca.fill(amostra.codigoBarras);
    await page.waitForTimeout(150);
    assert.equal((await descricoes())[0], amostra.descricao, 'busca por código de barras');

    await busca.fill('iphone 13 pro max');
    await page.waitForTimeout(150);
    assert.ok((await descricoes()).every((d) => d.includes('IPHONE 13 PRO MAX')), 'busca por modelo');

    await busca.fill('');
    await page.locator('[data-testid=filtro-marca][data-marca=SAMSUNG]:visible').check();
    await page.waitForTimeout(150);
    assert.equal(await contar(), catalogo.produtos.filter((p) => p.marca === 'SAMSUNG').length, 'filtro por marca');
    await page.locator('[data-testid=filtro-marca][data-marca=SAMSUNG]:visible').uncheck();

    await page.locator('[data-testid=lateral-categoria][data-categoria=baterias]').click();
    await page.waitForTimeout(150);
    assert.equal(await contar(), catalogo.produtos.filter((p) => p.categoria === 'baterias').length, 'filtro por categoria');
    await page.locator('[data-testid=lateral-categoria][data-categoria=""]').click();

    await page.getByTestId('ordenar').selectOption('menor-preco');
    await page.waitForTimeout(150);
    const precos = await page.$$eval('[data-testid=produto] [data-testid=preco]', (els) => els.map((e) => e.innerText.trim()));
    const valores = precos.filter((p) => p.startsWith('R$')).map(textoParaCentavos);
    assert.deepEqual(valores, [...valores].sort((a, b) => a - b), 'ordenação por menor preço');
    await page.getByTestId('ordenar').selectOption('nome');

    await busca.fill('zzzz inexistente');
    await page.waitForTimeout(150);
    assert.ok(await page.getByTestId('sem-resultados').isVisible(), 'mensagem de nenhum resultado');
    await busca.fill('');

    await page.goto(`${BASE}#/`);
    await page.getByTestId('busca-inicio').fill('bateria iphone 11');
    await page.getByTestId('busca-inicio').press('Enter');
    await page.waitForSelector('[data-testid=produto]');
    assert.ok(page.url().includes('#/catalogo?busca=bateria'), 'busca da página inicial leva ao catálogo');
    assert.ok((await descricoes()).every((d) => d.startsWith('BATERIA IPHONE 11')));
    return 'descrição, modelo, marca, código interno, código de barras, filtros e ordenação';
  });

  // 5 e 6. Carrinho e cálculos
  const adicionar = async (busca, quantidade, { digitar = false } = {}) => {
    await page.goto(`${BASE}#/catalogo?busca=${encodeURIComponent(busca)}`);
    const linha = page.getByTestId('produto').first();
    await linha.waitFor();
    const codigo = await linha.getAttribute('data-codigo');
    if (digitar) await linha.getByLabel('Quantidade', { exact: true }).fill(String(quantidade));
    else for (let i = 1; i < quantidade; i++) await linha.getByLabel('Aumentar quantidade').click();
    await linha.getByTestId('adicionar').click();
    return codigo;
  };
  const lerCarrinho = async () => {
    const linhas = await page.$$eval('[data-testid=item-carrinho]', (els) =>
      els.map((el) => ({
        codigo: el.dataset.codigo,
        unitario: el.querySelector('[data-testid=preco-unitario]').innerText,
        quantidade: Number(el.querySelector('input').value),
        subtotal: el.querySelector('[data-testid=subtotal]').innerText,
      })),
    );
    const total = await page.getByTestId('total-pedido').innerText();
    return { linhas, total };
  };
  const conferirContas = async () => {
    const { linhas, total } = await lerCarrinho();
    let soma = 0;
    for (const l of linhas) {
      const preco = tabela ? tabela.get(l.codigo).tabela : porCodigo.get(l.codigo).precoCentavos;
      assert.equal(textoParaCentavos(l.unitario.split(' por ')[0]), preco, `preço unitário de ${l.codigo}`);
      assert.equal(textoParaCentavos(l.subtotal), preco * l.quantidade, `subtotal de ${l.codigo}`);
      soma += preco * l.quantidade;
    }
    assert.equal(textoParaCentavos(total), soma, 'total do pedido');
    return { linhas, soma };
  };

  const codigos = [];
  await verificar(5, 'é possível adicionar vários produtos diferentes ao carrinho', async () => {
    codigos.push(await adicionar('tela a15', 3));
    codigos.push(await adicionar(catalogo.produtos[17].codigo, 4, { digitar: true }));
    codigos.push(await adicionar('bateria iphone 11', 1));
    await adicionar('bateria iphone 11', 2); // o mesmo produto de novo soma a quantidade
    assert.equal(await page.getByTestId('contador-carrinho').innerText(), '10');
    await page.getByTestId('botao-carrinho').click();
    const { linhas } = await lerCarrinho();
    assert.deepEqual(linhas.map((l) => [l.codigo, l.quantidade]), [[codigos[0], 3], [codigos[1], 4], [codigos[2], 3]]);
    return `${linhas.length} produtos, 10 unidades`;
  });

  await verificar(6, 'quantidades, subtotais e total são calculados corretamente', async () => {
    await conferirContas();
    const primeira = page.getByTestId('item-carrinho').first();
    await primeira.getByLabel('Aumentar quantidade').click();
    await conferirContas();
    await page.getByTestId('item-carrinho').nth(1).getByLabel('Quantidade', { exact: true }).fill('7');
    await conferirContas();
    await primeira.getByLabel('Diminuir quantidade').click();
    await conferirContas();
    await page.getByTestId('item-carrinho').nth(2).getByTestId('remover').click();
    const depois = await conferirContas();
    assert.equal(depois.linhas.length, 2);
    await page.keyboard.press('Escape');
    await page.getByTestId('gaveta-carrinho').waitFor({ state: 'detached', timeout: 3000 });
    const urlAntes = page.url();
    await page.getByTestId('botao-carrinho').click();
    await page.getByTestId('gaveta-carrinho').waitFor();
    await page.goBack();
    await page.getByTestId('gaveta-carrinho').waitFor({ state: 'detached', timeout: 3000 });
    assert.equal(page.url(), urlAntes, 'o botão voltar fecha o carrinho e continua na mesma página');

    // Persistência: recarregar e "fechar o navegador" (novo contexto com o mesmo armazenamento)
    await page.reload();
    await page.getByTestId('botao-carrinho').click();
    const recarregado = await conferirContas();
    assert.equal(recarregado.soma, depois.soma, 'carrinho mantido depois de recarregar');
    const estado = await ctx.storageState();
    const ctx2 = await navegador.newContext({ ...VIEWPORTS.computador, storageState: estado });
    const page2 = vigiar(await ctx2.newPage(), 'reaberto');
    await page2.goto(`${BASE}#/carrinho`);
    const total2 = await page2.getByTestId('total-pedido').innerText();
    assert.equal(textoParaCentavos(total2), depois.soma, 'carrinho mantido ao reabrir o navegador');
    await ctx2.close();
    return `total ${brl(depois.soma)} mantido após recarregar e reabrir`;
  });

  await verificar(7, 'Finalizar pedido abre o WhatsApp com a mensagem completa', async () => {
    const { linhas, soma } = await conferirContas();
    const href = await page.getByTestId('finalizar').getAttribute('href');
    assert.ok(href.startsWith(`https://wa.me/${WHATSAPP}?text=`), href);
    const mensagem = new URL(href).searchParams.get('text');
    const blocos = linhas.map((l, i) => {
      const p = porCodigo.get(l.codigo);
      const un = p.unidade !== 'UNIDADE' ? ` (${p.unidade})` : '';
      return `${i + 1}. ${p.descricao}\n   Cód.: ${p.codigo}\n   Quantidade: ${l.quantidade}${un}\n   Valor unitário: ${brl(p.precoCentavos)}\n   Subtotal: ${brl(p.precoCentavos * l.quantidade)}`;
    });
    const esperado = `Olá! Gostaria de fazer um pedido na Districell Eletrônicos.\n\n*Meu pedido:*\n\n${blocos.join('\n\n')}\n\n*Total do pedido: ${brl(soma)}*\n\nAguardo confirmação da disponibilidade. Obrigado!`;
    assert.equal(mensagem, esperado);

    const [popup] = await Promise.all([ctx.waitForEvent('page'), page.getByTestId('finalizar').click()]);
    await popup.waitForLoadState();
    assert.equal(decodeURIComponent(popup.url()), decodeURIComponent(href), 'abre a conversa com a mensagem');
    await popup.close();
    assert.ok(await page.getByTestId('pedido-aberto').isVisible(), 'mostra as opções depois de abrir o WhatsApp');
    assert.equal((await lerCarrinho()).linhas.length, 2, 'o carrinho não é limpo sozinho');
    await page.getByTestId('limpar-apos-pedido').click();
    assert.ok(await page.getByTestId('carrinho-vazio').isVisible(), 'cliente decide limpar');
    const salvo = await page.evaluate(() => localStorage.getItem('districell:carrinho:v1'));
    assert.deepEqual(JSON.parse(salvo).itens, []);
    // Carrinho vazio: "Buscar peças" fecha a gaveta e leva ao catálogo (sem voltar sozinho depois).
    await page.goto(`${BASE}#/contato`);
    await page.getByTestId('botao-carrinho').click();
    await page.getByTestId('buscar-pecas').click();
    await page.getByTestId('gaveta-carrinho').waitFor({ state: 'detached', timeout: 3000 });
    await page.waitForTimeout(400);
    assert.ok(page.url().endsWith('#/catalogo'), `deveria estar no catálogo, está em ${page.url()}`);
    await page.goBack();
    await page.waitForTimeout(200);
    assert.ok(page.url().endsWith('#/contato'), 'voltar retorna para a página anterior');
    return `${mensagem.split('\n').length} linhas na mensagem`;
  });

  await verificar(8, 'links de telefone, WhatsApp, site, mapa e avaliações funcionam', async () => {
    await page.goto(`${BASE}#/contato`);
    assert.equal(await page.getByTestId('contato-ligar').getAttribute('href'), 'tel:+5511919745595');
    assert.ok((await page.getByTestId('contato-whatsapp').getAttribute('href')).startsWith(`https://wa.me/${WHATSAPP}`));
    const mapa = await page.getByTestId('contato-mapa').getAttribute('href');
    assert.ok(mapa.startsWith('https://www.google.com/maps/search/?api=1&query='));
    assert.equal(new URL(mapa).searchParams.get('query'), 'Av. Antonelo da Messina, 642 - Sítio do Piqueri, São Paulo - SP, 02318-000');
    assert.equal(await page.getByTestId('contato-site').getAttribute('href'), 'https://districelleletronicos.com.br/');
    assert.ok((await page.getByTestId('contato-avaliacoes').innerText()).includes('5 avaliações'));
    for (const id of ['contato-whatsapp', 'contato-mapa', 'contato-site', 'contato-avaliacoes']) {
      const link = page.getByTestId(id);
      assert.equal(await link.getAttribute('target'), '_blank');
      assert.match(await link.getAttribute('rel'), /noopener/);
      const [aba] = await Promise.all([ctx.waitForEvent('page'), link.click()]);
      await aba.waitForLoadState();
      assert.equal(decodeURIComponent(aba.url()), decodeURIComponent(await link.getAttribute('href')));
      await aba.close();
    }
    const rodape = await page.getByTestId('rodape').innerText();
    for (const trecho of ['Av. Antonelo da Messina, 642', '(11) 91974-5595', '+55 11 91974-5595', 'districelleletronicos.com.br', 'Funcionamento até 18h30', '5 avaliações no Google', 'Todos os direitos reservados', 'PCI Assistência Técnica']) {
      assert.ok(rodape.includes(trecho), `rodapé sem "${trecho}"`);
    }
    return 'tel:, wa.me, Google Maps, avaliações e site oficial';
  });

  await verificar(9, 'o site funciona no celular, no tablet e no computador', async () => {
    const detalhes = [];
    for (const [nome, opcoes] of Object.entries(VIEWPORTS)) {
      const c = await navegador.newContext(opcoes);
      await simularExternos(c);
      const p = vigiar(await c.newPage(), nome);
      for (const [rotulo, rota] of [['inicio', '#/'], ['catalogo', '#/catalogo?busca=iphone%2011'], ['contato', '#/contato'], ['carrinho', '#/carrinho']]) {
        await p.goto(BASE + rota);
        await p.waitForTimeout(250);
        const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(sobra <= 0, `${nome}/${rotulo}: rolagem horizontal de ${sobra}px`);
        if (rotulo === 'catalogo') {
          // A descrição precisa ter espaço para ser lida (nada de uma letra por linha).
          const larguras = await p.$$eval('[data-testid=produto]', (els) =>
            els.slice(0, 5).map((el) => [el.querySelector('[data-testid=descricao]').getBoundingClientRect().width, el.getBoundingClientRect().width]),
          );
          for (const [descricao, linha] of larguras) assert.ok(descricao >= Math.min(260, linha * 0.5), `${nome}: descrição com só ${Math.round(descricao)}px`);
          // Nada pode ficar cortado dentro da linha (preço, quantidade e botão inteiros e visíveis).
          const cortes = await p.$$eval('[data-testid=produto]', (els) =>
            els.slice(0, 8).flatMap((el) => {
              const limite = el.getBoundingClientRect().right - 8;
              return [...el.querySelectorAll('[data-testid=preco] span, [data-testid=acoes] > *')]
                .filter((f) => f.getBoundingClientRect().right > limite || f.scrollWidth > f.clientWidth + 1)
                .map((f) => `${el.dataset.codigo}: ${f.textContent.trim().slice(0, 20)}`);
            }),
          );
          assert.deepEqual(cortes, [], `${nome}: elementos cortados`);
        }
        await p.screenshot({ path: path.join(CAPTURAS, `${nome}-${rotulo}.png`), fullPage: rotulo !== 'catalogo' });
      }
      await p.goto(`${BASE}#/catalogo?busca=tela%20a15`);
      const linha = p.getByTestId('produto').first();
      if (opcoes.hasTouch) await linha.getByTestId('adicionar').tap();
      else await linha.getByTestId('adicionar').click();
      if (nome.startsWith('celular')) {
        assert.ok(await p.getByTestId('barra-carrinho').isVisible(), 'barra do carrinho no celular');
        await p.screenshot({ path: path.join(CAPTURAS, `${nome}-adicionado.png`) });
        await p.getByTestId('barra-carrinho').tap();
      } else {
        await p.getByTestId('botao-carrinho').click();
      }
      const gaveta = p.getByTestId('gaveta-carrinho');
      await gaveta.waitFor();
      await p.waitForTimeout(350); // espera a animação de entrada terminar
      const largura = Math.round((await gaveta.boundingBox()).width);
      if (nome.startsWith('celular')) assert.equal(largura, opcoes.viewport.width, 'carrinho em tela cheia no celular');
      else assert.ok(largura <= 448, 'carrinho lateral');
      await p.screenshot({ path: path.join(CAPTURAS, `${nome}-carrinho.png`) });
      const botoesSemNome = await p.$$eval('button, a[href]', (els) =>
        els.filter((e) => !(e.innerText.trim() || e.getAttribute('aria-label') || e.querySelector('img[alt]:not([alt=""])'))).map((e) => e.outerHTML.slice(0, 80)),
      );
      assert.deepEqual(botoesSemNome, [], 'botões e links precisam de nome');
      detalhes.push(`${nome} ${opcoes.viewport.width}px`);
      await c.close();
    }

    // Abrir o index.html direto do disco (duplo clique) também funciona
    const c = await navegador.newContext(VIEWPORTS.computador);
    const p = await c.newPage();
    await p.goto(`${pathToFileURL(path.join(DIST, 'index.html')).href}#/catalogo`);
    await p.waitForSelector('[data-testid=produto]');
    assert.match(await p.getByTestId('contagem-resultados').innerText(), new RegExp(`^${catalogo.produtos.length} `));
    await c.close();
    detalhes.push('index.html aberto direto do disco');
    return detalhes.join(', ');
  });

  await verificar('–', 'erros são tratados (catálogo fora do ar, carrinho corrompido, produto que saiu da tabela)', async () => {
    const c1 = await navegador.newContext(VIEWPORTS.computador);
    await c1.route(/catalogo\.js/, (rota) => rota.abort());
    const p1 = await c1.newPage();
    await p1.goto(`${BASE}#/catalogo`);
    await p1.getByText('Não foi possível carregar os produtos').waitFor({ timeout: 5000 });
    assert.ok(await p1.getByRole('button', { name: 'Tentar de novo' }).isVisible());
    await c1.close();

    const c2 = await navegador.newContext(VIEWPORTS.computador);
    await c2.addInitScript(() => localStorage.setItem('districell:carrinho:v1', '{quebrado'));
    const p2 = vigiar(await c2.newPage(), 'carrinho-corrompido');
    await p2.goto(`${BASE}#/catalogo`);
    await p2.getByTestId('produto').first().waitFor();
    assert.equal(await p2.getByTestId('contador-carrinho').innerText(), '0');
    await c2.close();

    const valido = catalogo.produtos.find((p) => p.precoCentavos > 0).codigo;
    const c3 = await navegador.newContext(VIEWPORTS.computador);
    await c3.addInitScript((v) => {
      if (!sessionStorage.getItem('pronto')) {
        localStorage.setItem('districell:carrinho:v1', JSON.stringify({ versao: 1, itens: [{ codigo: 'NAO-EXISTE', quantidade: 2 }, { codigo: v, quantidade: 1 }] }));
        sessionStorage.setItem('pronto', '1');
      }
    }, valido);
    const p3 = vigiar(await c3.newPage(), 'produto-removido');
    await p3.goto(`${BASE}#/carrinho`);
    await p3.getByText('saiu do catálogo e foi removido').waitFor({ timeout: 5000 });
    assert.equal(await p3.getByTestId('item-carrinho').count(), 1);
    await c3.close();
    return 'mensagens claras e nenhum item perdido sem aviso';
  });

  await verificar('–', 'nenhum erro no console do navegador', async () => {
    assert.deepEqual(errosConsole, []);
  });

  await navegador.close();
  servidor.close();

  const falhas = resultados.filter((r) => !r.ok).length;
  console.log(falhas ? `\n✗ ${falhas} verificação(ões) falharam.\n` : `\n✓ Todas as ${resultados.length} verificações passaram. Capturas em tests/e2e/capturas/\n`);
  process.exit(falhas ? 1 : 0);
}

principal().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
