# Districell Eletrônicos: loja virtual

Catálogo de peças para celular com busca, carrinho e pedido pelo WhatsApp.
O site é estático, então funciona em qualquer hospedagem, sem banco de dados e sem servidor Node.

## Ver o site agora

- **Sem instalar nada:** abra `dist/index.html` no navegador.
- **Com o ambiente de desenvolvimento:** instale o [Node.js](https://nodejs.org) 20 ou mais novo e rode:

  ```
  npm install
  npm run dev        # abre em http://localhost:5173 e atualiza ao salvar
  ```

## Publicar

1. Rode `npm run build` (ou use a pasta `dist/` que já vem pronta).
2. Envie o **conteúdo** da pasta `dist/` para a hospedagem (por exemplo, a pasta `public_html`).
   Serve qualquer hospedagem de arquivos: Hostinger, Locaweb, KingHost, Netlify, Vercel ou Cloudflare Pages.
3. **Nunca envie** a pasta `dados/` nem a tabela exportada do Futura, porque ela contém o custo dos produtos.

O arquivo `dist/.htaccess` (para Apache ou LiteSpeed) ajusta o cache e bloqueia o acesso a qualquer arquivo `tabela*.html`.

### No GitHub Pages (grátis)

O site também fica publicado em **https://pedr002210.github.io/jno/**, a partir do branch `gh-pages`
deste repositório. Para atualizar:

```
npm run atualizar          # importa a tabela nova, gera e confere o site
git add src/data/catalogo.json
git commit -m "Atualiza catálogo"
git push
npm run publicar-github    # envia o site gerado para o GitHub Pages
```

O repositório é público. A pasta `dados/` e o relatório da importação nunca vão para ele (o `.gitignore` já impede).

### Arquivo único

`npm run arquivo-unico` gera `site-districell.html`: o site inteiro num só arquivo, que abre com dois cliques.

## Atualizar produtos e preços

1. Exporte a tabela no Futura no mesmo formato de hoje e salve como `dados/tabela.html`.
2. Rode:

   ```
   npm run atualizar
   ```

   Esse comando importa os produtos, gera o site e confere que o custo e a TABELA 2 ficaram de fora.
   Se a tabela tiver um problema (preço inválido, código repetido, coluna faltando), a importação para
   e explica o que corrigir. Nenhum produto some do site sem aviso.
3. Envie de novo o conteúdo de `dist/`.

Cada importação gera o `relatorio-importacao.md`, com pontos do cadastro para revisar no Futura
(marca possivelmente trocada, preço zerado, descrições repetidas).

## Regra dos preços

- O site usa **somente a coluna TABELA**. As colunas *Vl. Custo* e *TABELA 2* são lidas só para serem descartadas na importação.
- O catálogo publicado (`catalogo.js`) contém apenas: código interno, código de barras, unidade, descrição, marca, categoria e preço.
- O build é interrompido se aparecer qualquer outro campo.
- `npm run verificar` confere os preços, um a um, contra a coluna TABELA e varre todos os arquivos de `dist/`.
- Produto com TABELA zerada aparece como "Preço sob consulta", com um botão para perguntar pelo WhatsApp.

## Onde mudar cada coisa

| O quê | Arquivo |
| --- | --- |
| Telefone, WhatsApp, endereço, horário, site | `src/config/empresa.ts` |
| Link das avaliações do Google | `src/config/empresa.ts` (`avaliacoesGoogle.url`) |
| Fotos dos produtos | `public/assets/produtos` (veja "Fotos dos produtos" abaixo) |
| Produtos em destaque na página inicial | `src/config/loja.ts` (`CODIGOS_EM_DESTAQUE`) |
| Sugestões de busca da página inicial | `src/config/loja.ts` |
| Produtos por página no catálogo | `src/config/loja.ts` |
| Regras das categorias | `src/catalog/categorias.ts` |
| Texto da mensagem do WhatsApp | `src/whatsapp/mensagem.ts` |
| Cores e fonte | `src/styles.css` (bloco `@theme`) |
| Logo | troque `marca/logo-original.png` e rode `python3 marca/gerar-logos.py` (requer Pillow) |

Depois de qualquer mudança, rode `npm run build` e publique de novo.

**Logo:** o arquivo atual tem só 74×54 pixels de desenho, por isso fica um pouco suave em telas de alta resolução.
Com o logo em alta resolução (PNG grande, SVG ou PDF), basta trocar o arquivo original e gerar de novo.

**Avaliações:** hoje o link abre a empresa no Google Maps. Para um link direto, copie o link de
compartilhamento do Perfil da Empresa no Google e cole em `avaliacoesGoogle.url`.

## Fotos dos produtos

Cada produto mostra a foto ao lado do nome, no catálogo, nos destaques e no carrinho. Tocar na foto amplia.
As fotos ficam em `public/assets/produtos`, com o Cód. Interno como nome: `<codigo>.webp` (grande, até 500 px)
e `p/<codigo>.webp` (miniatura, 160 px). Produto sem foto mostra o ícone da categoria.

Para incluir ou trocar fotos, deixe os arquivos com o código no começo do nome
(ex.: `10101 - BATERIA IPHONE 11 KING FAST.webp`) numa pasta e rode:

```
python3 scripts/fotos.py "caminho/da/pasta"
npm run build
```

Foto com o mesmo código substitui a anterior. Fotos de códigos que ainda não estão no catálogo ficam guardadas
e aparecem sozinhas quando o produto entrar na tabela.

## Integração futura com o Futura Sistemas

O site não sabe de onde os produtos vêm: ele pede o catálogo para a `fonteAtiva`, definida em
`src/catalog/fonte.ts` e que segue a interface `FonteCatalogo`. Hoje a fonte é o arquivo gerado a partir da `tabela.html`.

Quando houver acesso a uma exportação automática ou a uma API do Futura, há dois caminhos. Nenhum exige refazer o site.

1. **Automatizar a atualização:** um script agendado baixa a tabela, roda `npm run atualizar` e publica `dist/`.
2. **Fonte direta:** criar uma nova `FonteCatalogo` que busque os produtos num serviço interno e trocar a `fonteAtiva`.
   O produto já aceita o campo `estoque`: com estoque 0, o site mostra "Sem estoque" e não deixa adicionar ao carrinho.
   Esse serviço precisa entregar ao navegador **apenas** os campos públicos. O custo nunca deve sair do servidor.

## Testes

```
npm test           # testes das regras: preço, importação, busca, carrinho, mensagem do WhatsApp
npm run verificar  # confere o catálogo contra dados/tabela.html e varre dist/
npm run test:e2e   # testa o site num navegador de verdade (celular, tablet e computador)
```

Antes do primeiro `test:e2e`, rode `npx playwright install chromium`. As capturas de tela ficam em `tests/e2e/capturas/`.

## Tecnologia e estrutura

React 19, TypeScript e Tailwind CSS 4, empacotados com esbuild (`scripts/build.mjs`).
As páginas usam endereços com `#` (`#/catalogo`, `#/carrinho`, `#/contato`), que funcionam em qualquer hospedagem sem configuração.

```
src/
  config/      dados da empresa e ajustes da vitrine
  catalog/     tipos, importação, categorias, busca e fonte de dados
  cart/        regras e estado do carrinho (salvo no navegador)
  whatsapp/    mensagem do pedido e links
  components/  cabeçalho, linha de produto, carrinho, contato, rodapé...
  pages/       início, catálogo, carrinho, contato
  data/        catalogo.json (gerado pela importação, só dados públicos)
scripts/       importação, build e verificação
public/        fontes, logo, ícones e .htaccess
marca/         logo original e gerador das versões do logo
dados/         tabela do Futura (uso interno, não publicar)
tests/         testes unitários e de navegador
```

A fonte é a Fira Sans (SIL Open Font License), hospedada junto com o site.
