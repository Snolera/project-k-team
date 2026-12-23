# HANDOFF: landing page do K-TEAM

Página pública de apresentação, usada como **portfólio**. É também a entrada do app: todo acesso, inclusive o do dono, passa por ela. Stack: Next.js (App Router), React, **JavaScript**, **CSS Modules**. Visual: design system **Turno**, tema claro, o mesmo do app.

> **Para quem vai implementar:** reutilize os tokens e componentes que já existem no projeto (`tokens.css`, `Button`). Não duplique valores. Os únicos tokens novos são os da seção 3. Se algo aqui conflitar com o código existente, pergunte antes de escolher. O app em si segue o `handoff v2`.

Referência visual: canvas "K-TEAM", página "6. Landing page" (`Landing-1280`, `Landing-768`, `Landing-360`). O CSS de referência é `landing.css`; cada bloco comentado vira um CSS Module.

## 1. Rotas e botões

| Botão | Onde | Destino |
|---|---|---|
| **Ver demonstração** (`primary`) | abertura e fechamento | `/demo` |
| Código no GitHub (`ghost`) | abertura e fechamento | `[LINK DO GITHUB]`, na mesma aba |
| **Abrir** (`secondary`) | topo, sempre visível | `/login` |
| Logotipo | topo | `/` |
| O card, Quadros, No celular, Detalhes | topo, a partir de 768px | âncoras da página |

- A landing fica em `/` e aparece sempre, mesmo para quem já entrou. Não redirecione `/` para o app.
- `/login` com sessão válida vai direto para `/quadros`. Assim, o dono clica em "Abrir" e entra.
- "Ver demonstração" é a única ação em rosa cheio. "Abrir" fica em rosa claro para não competir.

### `/demo`: precisa existir antes de publicar

A página promete que a demonstração "abre com dados de exemplo e não pede conta". **Confirme com o dono como ela será feita antes de construir.** Proposta:

- Rota pública que abre no quadro "Loja de cursos", reutilizando os componentes do app.
- Dados de exemplo fixos no código, guardados só na memória do navegador. Recarregar volta ao começo.
- **Nenhuma chamada ao banco nem às rotas de API do app.** Não crie um usuário "demo" com acesso real.
- Envio de imagem desabilitado, com a explicação "Indisponível na demonstração".
- Aviso fixo no topo: "Você está na demonstração. Nada fica salvo." com o link "Voltar para a apresentação".
- `robots: { index: false }`.

Enquanto `/demo` não existir, não publique o botão nem a frase do fechamento.

## 2. Seções e textos

| # | Âncora | Título | Texto |
|---|---|---|---|
| 1 | `inicio` | **h1** Saiba em que pé está cada projeto | O K-TEAM é um kanban pessoal para organizar estudo, vendas e trabalho. Cada tarefa vira um card e anda de coluna em coluna até ser publicada. |
| 2 | `card` | Tudo sobre a tarefa fica no card | Veja um exemplo: a página de checkout de uma loja de cursos. |
| 3 | `quadros` | Um quadro para cada projeto | Separe por contexto: estudo, venda ou empresa. O filtro mostra só o que importa agora. |
| 4 | `celular` | No celular, deslize entre as colunas | Cada coluna ocupa a tela, com um pedaço da próxima aparecendo na borda. Toque em um card e ele sobe em um painel, sem tirar você do quadro. |
| 5 | `detalhes` | Feito para não atrapalhar | lista abaixo |
| 6 | `demonstracao` | Mova um card e veja como funciona | A demonstração abre com dados de exemplo e não pede conta. |

**Passos da seção 2** (`h3`, em lista ordenada)

1. **Escreva o que precisa ser feito.** Dê um título e o card já existe. Descrição, prioridade e prazo entram quando você souber.
2. **Divida em passos menores.** O checklist mostra quanto falta. Marque um item e a barra avança na hora.
3. **Guarde o que você fez.** Anexe prints e escreva comentários. Quando a dúvida voltar, a resposta está no mesmo lugar.

**Lista da seção 5** (`dl`)

- **Salva sozinho.** Pare de digitar e o card mostra a hora em que foi salvo.
- **Dá para desfazer.** Excluiu um item sem querer? O aviso traz o botão Desfazer.
- **Atraso à vista.** O card avisa quando o prazo passou, com ícone e texto, não só com cor.
- **Funciona pelo teclado.** Crie, mova e conclua cards sem usar o mouse.

Cada item precisa ser verdade no app publicado. Se um ainda não funciona, tire da lista.

**Rodapé:** "K-TEAM, projeto pessoal de [SEU NOME]" e "Next.js, React e CSS Modules, com o design system Turno".

## 3. Tokens

Reutilize de `tokens.css`: `--bg`, `--surface`, `--surface-subtle`, `--border`, `--text`, `--text-muted`, `--primary`, `--board-accent`, `--shadow-lg`, `--radius-lg`, `--font-size-*`. Os novos valem só na landing, no módulo da página:

```css
.page {
  --lp-display: clamp(2.375rem, 1.6rem + 3.4vw, 4rem);  /* h1: 38 a 64 */
  --lp-title: clamp(1.75rem, 1.4rem + 1.6vw, 2.5rem);   /* h2: 28 a 40 */
  --lp-lead: clamp(1.0625rem, 1rem + 0.3vw, 1.25rem);   /* apoio: 17 a 20 */
  --lp-gap: clamp(4rem, 2.6rem + 6vw, 7.5rem);          /* entre seções: 64 a 120 */
  --lp-side: clamp(1rem, 0.4rem + 2.6vw, 2.5rem);       /* margem lateral: 16 a 40 */
  --lp-on-dark-muted: #e6d9dc;                          /* apoio na faixa escura */
  --lp-frame: #4a373d;                                  /* moldura do celular */
}
```

- `clamp(mínimo, ideal, máximo)` faz o tamanho crescer com a tela sem precisar de `@media`.
- O canvas usa `cqw` e `@container`. No projeto, use `vw` e `@media (min-width: 768px)` e `(min-width: 1024px)`.
- Títulos: peso 700; h1 com entrelinha 1.08 e `letter-spacing: -0.025em`; h2 com 1.18 e `-0.015em`; os dois com `text-wrap: balance`. `h3`: 20 a 24px, peso 600.
- Conteúdo com no máximo 1200px. Texto de apoio com no máximo 36em.
- O `landing.css` tem alguns `!important` só para vencer a limpeza de margens do canvas. **Não leve para os módulos.**

## 4. Componentes

| Componente | Props | Observações |
|---|---|---|
| `LandingHeader` | nenhuma | fixo no topo (`position: sticky`), 64px |
| `Hero` | nenhuma | print com faixa rosa |
| `Screenshot` | `desktop`, `mobile`, `alt`, `strip`, `priority` | moldura: raio 20px, borda `--border`, `--shadow-lg`. `strip` liga a faixa de 4px em `--board-accent` |
| `StoryStep` | `title`, `text`, `image` | não chame de `CardSteps`: esse nome já existe no app |
| `BoardsSection` | nenhuma | print à esquerda no computador; no HTML, o texto vem antes |
| `PhoneSection` | nenhuma | fundo `--text`, três celulares |
| `DetailsList` | `items` | `dl`, `dt`, `dd`, com linha `--border` em cima de cada item |
| `ClosingSection` | nenhuma | fundo `--surface-subtle`, símbolo K de 64px |
| `LandingFooter` | nenhuma | |

Todos são Server Components: a página não precisa de `"use client"`. Estados dos links e botões: padrão, hover, foco visível e pressionado, os mesmos do `Button` do app. Como navegam, renderize como `<a>` ou `next/link` com o estilo do botão, não como `<button>`.

## 5. Imagens

Coloque em `public/landing/`. São prints reais do app em 2x.

| Arquivo | Pixels | Uso |
|---|---|---|
| `quadro-1280.webp` | 2560 × 1600 | abertura; corte em 1280 × 704, alinhado no topo |
| `quadro-360.webp` | 720 × 1480 | abertura no celular e seção 4 |
| `card-descricao-1280.webp` / `-360` | 2016 × 1104 / 720 × 1252 | passo 1 |
| `card-checklists-1280.webp` / `-360` | 2016 × 1104 / 720 × 1472 | passo 2 |
| `card-imagens-1280.webp` / `-360` | 2016 × 1104 / 720 × 1338 | passo 3 |
| `quadros-1280.webp` / `-360` | 2560 × 992 / 720 × 1480 | seção 3 |
| `quadro-banco-360.webp` | 720 × 1480 | seção 4 |
| `card-360.webp` | 720 × 1480 | seção 4 |

- Até 767px, mostre o print de celular; a partir daí, o de computador. Use `<picture>` com `getImageProps` do `next/image`, para o navegador baixar **só um** dos dois. Esconder com `display: none` pode baixar ambos.
- Informe sempre `width` e `height`, para a página não pular enquanto carrega.
- Só o print da abertura carrega com prioridade (`fetchPriority="high"` e `loading="eager"`). Os outros usam `loading="lazy"`.
- `sizes`: `(min-width: 1200px) 1120px, 100vw` na abertura; `(min-width: 1024px) 752px, 100vw` nos passos e nos quadros; `280px` nos celulares.

**Textos alternativos**

| Imagem | `alt` |
|---|---|
| abertura | Quadro Loja de cursos no K-TEAM, com as tarefas separadas em colunas como Em Produção e Banco Dev |
| passo 1 | Card aberto com título, descrição, coluna, prioridade alta e prazo de 18 de dezembro |
| passo 2 | Checklist Formas de pagamento com 2 de 5 itens marcados |
| passo 3 | Card com três prints anexados: checkout no celular, QR code do Pix e tabela de pedidos |
| quadros | Lista com seis quadros e filtro por Estudo, Venda e Empresa |
| celular 1 | Coluna Em Produção no celular, com quatro cards |
| celular 2 | Coluna Banco Dev, com um pedaço das colunas vizinhas nas bordas |
| celular 3 | Card aberto em um painel que sobe da parte de baixo da tela |

## 6. Responsivo

| | 360 | 768 | 1280 |
|---|---|---|---|
| Topo | logotipo e "Abrir" | com os links | igual |
| Abertura | texto em uma coluna, botões na largura toda | uma coluna, botões lado a lado | título à esquerda, texto e botões à direita (7:5) |
| Passos | texto em cima, print embaixo | igual | texto com 304px, print ao lado |
| Quadros | texto em cima | igual | print à esquerda, texto com 304px à direita |
| Celulares | fila que desliza, 264px cada | fila que desliza, 280px cada | três lado a lado, o do meio 48px mais baixo |
| Detalhes | uma coluna | duas colunas | título à esquerda, duas colunas à direita |

Com zoom de 200% em 1280, entra o layout de celular. A página nunca rola para o lado.

## 7. Acessibilidade

| Parte | Requisito |
|---|---|
| Página | `lang="pt-BR"`, um só `h1`, `header`, `main`, `footer`. Primeiro item do Tab: link "Pular para o conteúdo" |
| Navegação | `<nav aria-label="Seções">` |
| "Abrir" | `aria-label="Abrir o K-TEAM"` |
| Âncoras | `scroll-margin-top: 64px` em cada seção, para o topo fixo não cobrir o título |
| Símbolo K | decorativo: `aria-hidden="true"` |
| Fila de celulares | `<ul tabIndex={0} aria-label="Telas do K-TEAM no celular">` enquanto desliza |
| Foco | 2px em `--primary`, com 2px de afastamento |
| Alvos | 48px no celular, 44px a partir de 768px |
| Movimento | sem animação de entrada. Se usar `scroll-behavior: smooth`, só dentro de `@media (prefers-reduced-motion: no-preference)` |

## 8. SEO e compartilhamento

```js
export const metadata = {
  metadataBase: new URL("[ENDEREÇO DO SITE]"),
  title: "K-TEAM: saiba em que pé está cada projeto",
  description: "Kanban pessoal para organizar estudo, vendas e trabalho. Projeto feito com Next.js, React e CSS Modules.",
  alternates: { canonical: "/" },
  openGraph: { title: "K-TEAM", description: "Kanban pessoal para estudo, vendas e trabalho.", locale: "pt_BR", type: "website", url: "/" },
};
```

- Imagem de compartilhamento: `opengraph-image.png`, 1200 × 630, em `src/app/(site)/`. Ainda não foi desenhada.
- As telas do app (`/login`, `/quadros`, `/arquivo`) ficam com `robots: { index: false }`.

## 9. Estrutura de pastas

```text
src/
  app/
    (site)/
      page.js            landing, em /
      demo/page.js
    login/page.js
    (app)/               sem mudança
  components/
    landing/             LandingHeader, Hero, Screenshot, StoryStep, BoardsSection,
                         PhoneSection, DetailsList, ClosingSection, LandingFooter
public/
  landing/               os 12 prints
```

Cada componente tem sua pasta: `Hero/Hero.js` + `Hero/Hero.module.css`. Se já existir um `src/app/page.js`, mova ou apague: dois arquivos não podem responder pela mesma rota.

## 10. Falta preencher

- `[SEU NOME]` no rodapé
- `[LINK DO GITHUB]`. Antes de abrir o repositório, confira se não há senha, chave ou `.env` no código **nem no histórico de commits**
- `[ENDEREÇO DO SITE]`
- Como será a `/demo`

## 11. Pronto quando

- [ ] "Ver demonstração" abre sem login e não toca no banco
- [ ] "Abrir" leva ao login, ou direto aos quadros com sessão válida
- [ ] Nada rola para o lado em 360, 768 e 1280, nem com zoom de 200%
- [ ] No celular, só os prints de celular são baixados
- [ ] Dá para percorrer a página inteira só com o teclado, com o foco sempre visível
- [ ] Nenhum texto entre colchetes sobrou
- [ ] Cada frase da seção "Feito para não atrapalhar" é verdade no app publicado
