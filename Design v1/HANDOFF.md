# HANDOFF: New-Kanban

Kanban pessoal, uma única pessoa usa, em pt-BR. Stack: Next.js (App Router), React, **JavaScript**, **CSS Modules**, `@dnd-kit` para arrastar e Motion para animações. Visual: design system **Turno**, tema claro.

> **Para quem vai implementar:** reutilize os tokens e componentes que já existem no projeto (`tokens.css` e os componentes atuais). Não duplique valores nem crie tokens novos. Se algo aqui conflitar com o código existente, pergunte antes de escolher.

Referência visual: canvas "New-Trello". `new-trello.css` tem o CSS pronto de cada componente; cada bloco comentado vira um CSS Module.

## 1. Telas e fluxo

| Tela | Rota sugerida | Ação principal | Arquivos no canvas |
|---|---|---|---|
| Login | `/login` | Entrar | `Login-1280`, `Login-360` |
| Lista de quadros | `/quadros` | Criar quadro | `Quadros-1280`, `Quadros-360` |
| Quadro | `/quadros/[quadroId]` | Adicionar card | `Quadro-1280`, `Quadro-360` |
| Card aberto | `/quadros/[quadroId]?card=[cardId]` ou `?novo=[colunaId]` | Marcar como concluído | `Card-1280` + `-novo`, `-opcoes`, `-checklists`, `-checklists-item`, `-checklists-editar`, `-checklists-titulo`, `-imagens`, `-comentarios`; `Card-360` com os mesmos nomes, `-detalhes` a mais e sem `-opcoes` |
| Arquivo | `/arquivo?aba=cards` ou `quadros` | nenhuma em destaque | `Arquivo-1280`, `Arquivo-360` |

Fluxo: Login → Quadros → Quadro → Card. Arquivo e Sair ficam na barra das telas Quadros e Arquivo. O card na URL permite recarregar a página sem perder o lugar, e o botão Voltar fecha o card.

## 2. Tokens (`src/styles/tokens.css`)

Importe uma vez em `src/app/layout.js`. Nos módulos, use só `var(--...)`.

```css
:root {
  /* cor (Turno, tema claro) */
  --bg: #fffbf8;
  --surface: #ffffff;
  --surface-subtle: #fbf0eb;
  --border: #eadad3;
  --border-strong: #9c8288;
  --text: #2b1d22;
  --text-muted: #6b5359;
  --primary: #c23b64;
  --primary-hover: #a3304f;
  --primary-soft: #fce7ee;
  --on-primary: #ffffff;
  --on-primary-soft: #a3304f;
  --success: #2e6b4a;
  --success-soft: #e6f2ea;
  --warning: #8a5300;
  --warning-soft: #fcefd9;
  --danger: #b3261e;
  --danger-soft: #fce8e6;
  --open: #9c4422;
  --open-soft: #fdede3;
  --neutral-soft: #f1ecea;

  /* tipografia */
  --font-sans: "Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-size-caption: 0.75rem;   /* 12, entrelinha 16 */
  --font-size-small: 0.875rem;    /* 14, entrelinha 20 */
  --font-size-body: 1rem;         /* 16, entrelinha 24 */
  --font-size-title-3: 1.25rem;   /* 20, entrelinha 28 */
  --font-size-title-2: 1.5rem;    /* 24, entrelinha 32 */
  --font-size-title-1: 1.875rem;  /* 30, entrelinha 38 */
  --weight-regular: 400;
  --weight-strong: 600;
  --weight-bold: 700;

  /* espaço */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;
  --space-8: 64px;

  /* forma e profundidade */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 20px;
  --radius-pill: 999px;
  --shadow-sm: 0 1px 2px rgba(43, 29, 34, 0.06), 0 1px 3px rgba(43, 29, 34, 0.08);
  --shadow-md: 0 4px 12px rgba(43, 29, 34, 0.08), 0 2px 4px rgba(43, 29, 34, 0.06);
  --shadow-lg: 0 12px 32px rgba(43, 29, 34, 0.12);

  /* só do New-Trello: o Turno ainda não define */
  --scrim: rgba(43, 29, 34, 0.48);
  --duration-fast: 150ms;
  --duration-base: 200ms;
  --duration-slow: 250ms;
  --ease-out: cubic-bezier(0.2, 0, 0, 1);
  --target: 48px;                 /* 44px a partir de 768 */
  --column-width: 296px;
}
```

Regras:

- Os nomes e valores vêm do Turno. O bloco "só do New-Trello" traz o que o Turno ainda não define.
- **Rosa cheio (`--primary`) é só da ação principal**, da seleção, do progresso e do foco. Botão secundário usa `--primary-soft` com `--on-primary-soft`. Texto rosa sobre a coluna usa `--on-primary-soft`.
- `--border-strong` é a borda de campos e controles (3,2:1 na coluna, mínimo 3:1). `--border` é só divisória; nunca use em campo.
- Texto de apoio usa `--text-muted` (6,2:1 na coluna).
- `--warning`, `--open` e `--danger` em selos ficam sempre sobre o fundo `-soft` do mesmo nome.
- As cores `peach` e `honey` do Turno são decorativas e não entram neste app.
- Variável CSS não funciona dentro de `@media`. Escreva `768px` e `1024px` direto e documente os dois no topo de `tokens.css`.
- Fonte: `next/font/google` com `Plus_Jakarta_Sans`, pesos 400, 600 e 700. Passe a variável gerada para `--font-sans`.
- Use `font-variant-numeric: tabular-nums` em datas e contagens.

### Selos: sempre ícone + palavra

| Selo | Fundo / texto | Ícone |
|---|---|---|
| Prioridade Alta | `--danger-soft` / `--danger` | seta para cima |
| Prioridade Média | `--open-soft` / `--open` | dois traços |
| Prioridade Baixa | `--neutral-soft` / `--text-muted` | seta para baixo |
| Atrasado | `--warning-soft` / `--warning` | exclamação no círculo |
| Concluído | `--neutral-soft` / `--text-muted` | check duplo |

O Turno já definia Atrasado e Concluído. As três prioridades são uma adaptação, porque ele não tem esse conceito.

### Cantos

`--radius-sm` em campos e caixas de marcar · `--radius-md` em botões e nos cards dentro da coluna · `--radius-lg` em colunas, cards de quadro, menus, avisos e modais · `--radius-pill` em selos e filtros.

## 3. Componentes

Estados comuns a todo controle: padrão, hover, foco visível, pressionado, desabilitado, carregando.

| Componente | Props sugeridas | Variantes e estados próprios |
|---|---|---|
| `Button` | `variant`, `icon`, `loading`, `block`, `disabled` | `primary`, `secondary`, `ghost`, `danger`, `dangerSolid` (só em confirmação) |
| `IconButton` | `label` (obrigatório), `icon` | menu aberto |
| `TextField` | `label`, `error`, `hint`, `type` | erro |
| `TextArea` | `label`, `error`, `minRows` | cresce com o texto (`field-sizing: content`; onde não houver suporte, ajuste a altura por JS) |
| `PasswordField` | `label`, `error` | mostrar, ocultar |
| `Select` | `label`, `options` | `<select>` nativo |
| `ChoiceGroup` | `legend`, `options`, `value` | prioridade (com cor e ícone), contexto |
| `PriorityTag` | `priority` | Alta, Média, Baixa |
| `ContextTag` | `context` | Estudo, Venda, Empresa (mesma cor) |
| `ContextFilter` | `value`, `onChange` | selecionado |
| `Tabs` | `items`, `value` | com contagem |
| `Menu` | `label`, `items` | item desabilitado com explicação |
| `Dialog` | `title`, `onClose` | formulário |
| `CardViewPicker` | `value`, `counts`, `onChange`, `disabled` | fechado, expandido, sem título (desabilitado). A partir de 1024px |
| `CardSteps` | `value`, `onChange`, `canAdvance` | primeira tela, meio, última tela, sem título (avançar desabilitado). Até 1023px |
| `CharCounter` | `value`, `max` | normal, limite atingido |
| `ConfirmDialog` | `title`, `description`, `confirmLabel` | perigo |
| `Toast` | `kind`, `message`, `action` | sucesso (some em 6s), sucesso com "Desfazer" (some em 10s), erro com "Tentar de novo" (fica até fechar) |
| `EmptyState` | `title`, `text`, `action` | página, coluna |
| `Skeleton` | `width`, `height` | lista, coluna, card |
| `ProgressBar` | `value`, `max`, `label` | completo (verde + texto) |
| `BoardCard` | `board` | com cards, sem cards |
| `Column` | `column`, `cards` | vazia, recebendo card |
| `TaskCard` | `card` | atrasado, concluído, arrastando, lugar original, voltou após falha |
| `CardModal` | `cardId` | carregando, falha ao salvar, concluído |
| `Checklist` | `checklist` | vazio, completo, adicionando item |
| `ChecklistItem` | `item`, `onEdit`, `onDelete` | marcado, com menu aberto, em edição |
| `ImageGallery`, `ImageUpload`, `Lightbox` | `images`, `onUpload` | enviando, grande demais, tipo não aceito, vazio |
| `CommentList` | `comments` | vazio, editando, editado |
| `ArchiveList` | `items`, `type` | cards, quadros, vazio |

### Regras de comportamento

- **"Adicionar card" abre o card completo**, vazio, com o cursor no título. A coluna vem da que foi clicada e a prioridade começa em Média.
  - O card só é criado no banco quando há um título. O topo mostra "Card novo, ainda não salvo" até lá.
  - Fechar sem título não cria nada e não pergunta nada.
  - Enquanto não existe, "Marcar como concluído", "Mostrar" e as setas ficam desabilitados, e "Arquivar card" e a data de criação não aparecem.
  - Espere 500ms sem digitar antes de criar, e garanta uma criação só por card, mesmo se a pessoa continuar digitando durante o envio.
- **Concluir não muda a coluna.** Card concluído mostra "Concluído" e deixa de mostrar "Atrasado".
- **Atrasado:** prazo anterior a hoje e card não concluído. Compare só a data, no fuso de quem usa. No dia do prazo ainda não está atrasado.
- **Salvar:** campos do card salvam sozinhos (texto depois de 500ms parado ou ao sair do campo). O topo do card mostra "Salvando…", "Salvo às 14:32" ou "Não salvo". Se falhar, mantenha o texto digitado e ofereça "Tentar de novo".
- **Título obrigatório:** vazio, mostre o erro, mantenha o título anterior salvo e desabilite o botão "Mostrar" e a seta de avançar. Só espaços contam como vazio. Os dois liberam assim que houver texto.
- **Card em partes:** o HTML é o mesmo nas duas larguras e um só estado (`parte`) diz o que aparece.
  - **Até 1023px, setas:** cinco telas, nesta ordem: Descrição, Detalhes, Checklists, Imagens, Comentários. Rodapé fixo com a seta de voltar à esquerda e a de avançar à direita, cada uma com o nome da tela de destino. O topo mostra "3 de 5".
  - **A partir de 1024px, botão que se expande:** quatro partes. "Detalhes" fica sempre na coluna da direita. O botão "Mostrar: Descrição" cresce para cima, na mesma moldura, e lista as outras partes com a contagem. Em Descrição ele divide a linha com o contador; nas outras partes fica no rodapé da coluna.
  - Abrir um card começa em Descrição, a única parte com o título editável. Nas outras, o título aparece em uma linha, só para leitura.
  - Se a janela mudar de largura com "Detalhes" aberto, o computador mostra Descrição.
- **Descrição: até 300 caracteres.** Use `maxLength` no campo e valide de novo no servidor. O contador "215 de 300 caracteres" fica embaixo do campo, à direita. Em 300, vira "Limite atingido: 300 de 300 caracteres", com ícone.
- **Mover:** atualize a tela na hora. Se o servidor recusar, devolva o card à posição anterior, destaque a borda e mostre o aviso com "Tentar de novo".
- **Excluir coluna:** só sem cards. Com cards, o item do menu fica com `aria-disabled` e explica o motivo.
- **Arquivar** pode ser desfeito, então não pede confirmação. **Apagar de vez**, excluir imagem, excluir comentário e excluir checklist pedem.
- **Checklist:** o menu "⋯" do título tem Renomear (diálogo) e Excluir (confirmação com o nome e a quantidade de itens). O menu "⋯" de cada item tem Editar e Excluir.
  - **Editar item** abre o campo no lugar do item. Enter salva, Esc cancela. Texto vazio não salva.
  - **Excluir item** apaga na hora e mostra "Desfazer" por 10 segundos. Desfazer devolve o item na mesma posição e com a mesma marcação. Pare a contagem enquanto o mouse ou o foco estiver no aviso.
- **Restaurar card:** volta para a coluna de origem; se ela não existir mais, vai para a primeira. Se o quadro estiver arquivado, avise para restaurar o quadro antes.
- **Login:** uma mensagem única, "E-mail ou senha incorretos", sem dizer qual. Depois de 5 erros seguidos, o acesso fica bloqueado por **15 minutos**. Conte e bloqueie no servidor, por conta e por endereço IP; o bloqueio só na tela não protege.
- **Imagens:** valide tipo e tamanho (PNG, JPG ou WEBP até 10 MB) no navegador para responder rápido e **de novo no servidor**, pelo conteúdo do arquivo e não só pela extensão.

## 4. Acessibilidade por componente

| Componente | Requisitos |
|---|---|
| Todos | Alvo de 48px no celular e 44px a partir de 768 (`--target`), 8px entre alvos, foco de 2px em `--primary` com 2px de afastamento via `:focus-visible` |
| `IconButton` | `aria-label` com o nome do item: "Menu da coluna Banco Dev" |
| `TextField` | `<label>` sempre visível. O exemplo em cinza ("Ex: ...") só complementa: usa `--text-muted`, e no título tem peso 400. Erro ligado por `aria-describedby`, com `aria-invalid="true"` |
| `PasswordField` | Botão com "Mostrar senha" ou "Ocultar senha"; `autocomplete="current-password"` |
| `ChoiceGroup` | `<fieldset>` + `<legend>` + rádios nativos; setas trocam a opção |
| `Tabs` | `tablist`, `tab`, `tabpanel`; setas, Home e End; ligar aba e painel com `aria-controls` |
| `Menu` | `aria-haspopup`, `aria-expanded`; setas percorrem; Esc fecha e devolve o foco ao botão; item desabilitado continua lido |
| `Dialog`, `CardModal`, `Lightbox` | `role="dialog"`, `aria-modal`, título ligado; prende o foco; Esc fecha só a camada de cima; devolve o foco a quem abriu |
| `CardModal` | Ao fechar, foco volta para o card, mesmo que ele tenha mudado de coluna. Se ele sumiu (arquivado), vai para o cabeçalho da coluna |
| `CardViewPicker` | Botão com `aria-haspopup="menu"` e `aria-expanded`; opções com `role="menuitem"`. Ao abrir, o foco vai para a primeira opção; setas percorrem, Enter escolhe, Esc fecha só a lista. Depois de escolher, o foco volta para o botão |
| `CardSteps` | `<nav aria-label="Partes do card">`; botões com `aria-label` "Ir para Checklists" e "Voltar para Detalhes". Ao trocar de tela, o foco vai para o conteúdo novo (`tabindex="-1"`) |
| `CharCounter` | Ligado ao campo por `aria-describedby`. Anuncie só ao chegar ao limite, não a cada letra |
| `ConfirmDialog` | `role="alertdialog"`; foco inicial em "Cancelar" |
| `TaskCard` | Um `<button>` no título abre o card e cobre a área toda; "Mover para" é outro botão, por cima. Não aninhe botões |
| Arrastar | `KeyboardSensor` do dnd-kit; mensagens em português em `accessibility.announcements`. "Mover para" cobre coluna, cima e baixo sem arrastar |
| `Checklist` | `<input type="checkbox">` nativo; o texto é o rótulo; progresso com `role="progressbar"` |
| `ChecklistItem` | Menu com nome próprio: "Menu do item: Boleto". Ao editar, o foco vai para o campo; ao salvar ou cancelar, volta para o menu do item. Ao excluir, vai para o menu do item seguinte ou, se era o último, para a seção |
| `Toast` | Sucesso em `role="status"`, erro em `role="alert"`. A região precisa existir na página antes da mensagem. "Desfazer" tem que ser alcançável com Tab, mesmo com o card aberto prendendo o foco |
| `Skeleton` | `aria-hidden="true"`, com um texto "Carregando cards" só para leitor de tela |
| `ImageUpload` | `<input type="file">` real; anuncie início, fim e erro, não cada porcentagem |

Para `Menu`, `Dialog`, `ConfirmDialog` e `Tabs`, vale usar Radix UI com CSS Modules: ele já resolve foco, setas e Esc. É uma dependência a mais, então confirme antes de instalar.

## 5. Responsivo

| | 360 | 768 | 1280 |
|---|---|---|---|
| Margem lateral | 16 | 24 | 24; conteúdo até 1184 |
| Alvo de toque | 48 | 44 | 44 |
| Título da página | 24/32, peso 600 | 30/38, peso 700 | igual |
| Quadros | lista | grade de 2 colunas | grade de 3 colunas |
| Quadro | uma coluna por vez, com abas e contagem | colunas de 296px lado a lado, rolagem horizontal | igual, cabem 4 colunas |
| Adicionar card | botão principal fixo no fim da tela | botão de texto no fim da coluna | igual |
| Adicionar coluna | ícone com nome acessível | botão com texto | igual |
| Card aberto | tela cheia, cinco telas com setas | modal de 720 x 640px, cinco telas com setas | modal de 1008 x 552px em duas áreas, com o botão "Mostrar" |
| Arquivo | ações abaixo do texto | ações à direita | igual |
| Aviso | acima do botão do fim da tela | canto inferior esquerdo, 440px | igual |

- Zoom de 200% numa tela de 1280 equivale a 640px: o layout de celular entra sozinho. Use `rem` no texto.
- O canvas usa container queries (o componente olha a largura do próprio bloco, não a da janela) para mostrar os dois tamanhos lado a lado. No projeto, `@media (min-width: 768px)` e `(min-width: 1024px)` bastam.
- Use `100dvh` no quadro e no card em tela cheia, para a barra do navegador do celular não cobrir o botão.

## 6. Arrastar com @dnd-kit

- Um `DndContext` por quadro e um `SortableContext` por coluna. A coluna também é `useDroppable`, para aceitar card quando está vazia.
- Sensores: `PointerSensor` com `distance: 8` (clique não vira arrasto), `TouchSensor` com `delay: 200, tolerance: 8` (rolar não vira arrasto) e `KeyboardSensor`.
- O card que segue o cursor fica no `DragOverlay` (`--shadow-md`, borda `--primary`). No lugar original fica o tracejado; no destino, "Soltar aqui".
- No celular, arrastar só reordena dentro da coluna visível. Para trocar de coluna, use "Mover para".
- Guarde a ordem num campo `posicao` por card e envie coluna e posição juntas numa só requisição.

## 7. Animações com Motion

| Onde | Duração | Efeito |
|---|---|---|
| Hover, pressionar | 150ms | CSS puro |
| Menu, aviso, barra de progresso | 200ms | opacidade + 8px |
| Botão "Mostrar" se expandindo | 200ms | altura de 0 até a da lista + opacidade |
| Abrir card, soltar no lugar | 250ms | opacidade + 8px |

- Envolva o app em `<MotionConfig reducedMotion="user">` e mantenha o bloco `prefers-reduced-motion` do CSS.
- Não use `layout` do Motion no mesmo elemento que recebe o `transform` do dnd-kit: os dois brigam e o card pula.

## 8. Estrutura de pastas

```text
src/
  app/
    layout.js
    login/page.js
    (app)/
      layout.js
      quadros/page.js
      quadros/loading.js
      quadros/[quadroId]/page.js
      quadros/[quadroId]/loading.js
      arquivo/page.js
  components/
    ui/          Button, IconButton, TextField, TextArea, PasswordField, Select,
                 ChoiceGroup, Tabs, Menu, Dialog, ConfirmDialog, Toast,
                 EmptyState, Skeleton, ProgressBar
    quadros/     BoardCard, ContextTag, ContextFilter, BoardForm
    kanban/      Board, Column, ColumnTabs, TaskCard, PriorityTag
    card/        CardModal, CardViewPicker, CardSteps, CharCounter, CardDetails, Checklist, ChecklistItem, ImageGallery, ImageUpload,
                 Lightbox, CommentList
    arquivo/     ArchiveList
  hooks/         useAutosave.js, useMoveCard.js
  lib/           datas.js, validarImagem.js
  styles/        tokens.css, globals.css
```

Cada componente tem sua pasta: `Button/Button.js` + `Button/Button.module.css`. Páginas são Server Components; use `"use client"` só em quem tem interação (`Board`, `CardModal`, formulários, menus).

## 9. Exemplos dos campos

| Campo | Exemplo |
|---|---|
| E-mail | Ex: ana@exemplo.com |
| Senha | Digite sua senha |
| Título do card | Ex: Método de Pagamento |
| Descrição | Ex: Criar a tela de pagamento com Pix, cartão e boleto. No boleto, avisar que o pagamento está pendente. |
| Comentário | Ex: Testei o Pix e o pagamento foi aprovado na hora. |
| Nome do quadro | Ex: Loja de cursos |
| Nome da coluna | Ex: Em revisão |
| Título do checklist | Ex: Antes de publicar |
| Novo item | Ex: Testar no celular |

Em aberto: reordenar itens do checklist não foi pedido nem desenhado.

## 10. Pronto quando

- [ ] As 5 telas funcionam em 360, 768 e 1280, e com zoom de 200%
- [ ] Dá para criar, mover, concluir e arquivar um card só com o teclado
- [ ] Carregando, vazio, erro e sucesso existem em cada tela
- [ ] Nenhuma cor, espaço ou tamanho de texto fora de `tokens.css`
- [ ] Datas aparecem em pt-BR e no fuso de quem usa
