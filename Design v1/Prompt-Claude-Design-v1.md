---
tipo: prompt-design
projeto: New-Trello
versao: 1
atualizado: 2026-12-21
---

# New-Trello: prompt para o Claude Design

Base: [[Briefing-New-Trello-v1]] · [[Documentacao-Tecnica-v2]] · [[Status]]

**Como usar:** abra o Claude Design, anexe os prints do Trello e cole tudo o que está dentro do bloco abaixo.

````text
Crie o design de um app kanban pessoal chamado "New-Trello", em português do Brasil.

## Contexto
- Uma única pessoa usa o app, todo dia, no computador e no celular, sempre com internet.
- Cada quadro é um projeto, com contexto Estudo, Venda ou Empresa.
- Cada card é uma tarefa e guarda o histórico: o que foi feito, quando e como.
- Os prints anexados do Trello são referência de organização e uso. Não copie marca, logo, cores nem ilustrações do Trello.

## Direção visual
Tela limpa, calma e densa na medida: o conteúdo dos cards é o destaque. Sem gradientes, sem imagens decorativas, sem sombras pesadas. Apenas tema claro. Uma única ação principal por tela.

## Tokens (usar exatamente estes, como variáveis CSS)
Cores:
--color-bg: #F4F5F7
--color-surface: #FFFFFF
--color-column: #E9EBF0
--color-text: #1B2330
--color-text-muted: #4F5B6B
--color-border: #6F7A8C          (campos e controles)
--color-border-subtle: #DDE1E8   (divisórias decorativas)
--color-primary: #1F5FBF
--color-primary-hover: #184C99
--color-on-primary: #FFFFFF
--color-success: #1B6E3C
--color-danger: #B3261E
Prioridade (fundo / texto): Alta #FDECEA / #9B1C14 · Média #FFF4DE / #7A4A00 · Baixa #E8F1FD / #174A93

Tipografia: uma família (Inter ou a do sistema). Tamanhos 12, 14, 16, 20, 24. Pesos 400, 500, 600. Corpo e campos com 16px.
Espaçamento: 4, 8, 12, 16, 24, 32, 48. Nada fora dessa escala.
Raios: 6 (controles), 10 (cards e colunas), 14 (modal). Sombras: só duas (card e modal/arrastando).
Movimento: 150 a 250ms, respeitando prefers-reduced-motion.

## Telas (desenhar cada uma em 1280px e em 360px)
Total: 5 telas (Login, Lista de quadros, Quadro, Card aberto e Arquivo), em 2 tamanhos = 10 desenhos principais. Os estados, menus e confirmações são desenhos extras e não contam nesse total.

### 1. Login
E-mail, senha (com mostrar/ocultar) e botão "Entrar". Não há cadastro nem link de "esqueci a senha".

### 2. Lista de quadros
- Quadros em grade (desktop) ou lista (celular): nome, contexto e quantidade de cards.
- Filtro por contexto: Todos, Estudo, Venda, Empresa.
- Ação principal: "Criar quadro" (nome + contexto).
- Menu do quadro: Renomear, Mudar contexto, Arquivar.
- Acesso a "Arquivo" e "Sair".

### 3. Quadro (kanban)
- Topo: voltar, nome do quadro, contexto e "Adicionar coluna".
- Quadro novo tem as colunas "Em Produção", "Banco Dev" e "Documentações". A coluna é o status do card.
- Cabeçalho da coluna: nome, contagem e menu (Renomear, Mover para a esquerda, Mover para a direita, Excluir). Excluir só funciona com a coluna sem cards; explicar isso quando estiver desabilitado.
- Fim de cada coluna: "Adicionar card" (só o título é obrigatório).
- Card: título (até 2 linhas), prioridade com texto, prazo, progresso do checklist (ex.: 2/5), quantidade de imagens e marca de concluído. Prazo vencido usa ícone + a palavra "Atrasado". Nada depende só de cor.
- Mover: arrastar e soltar e também o menu "Mover para" no card. Mostrar o estado "arrastando" e o lugar onde o card vai cair.
- Desktop: colunas lado a lado, largura de 272 a 320px, com rolagem horizontal.
- Celular: uma coluna por vez, com abas das colunas no topo e a contagem de cada uma.

### 4. Card aberto
Desktop: modal grande em duas áreas. Celular: tela cheia, uma coluna, com botão de fechar fixo no topo.
- Título editável.
- Coluna (status), Prioridade (Alta, Média, Baixa; padrão Média), Prazo opcional, "Marcar como concluído" (mostra a data; concluir não muda a coluna), data de criação.
- Descrição.
- Checklists: um ou mais, cada um com título, itens marcáveis, barra de progresso e "Adicionar item".
- Imagens: miniaturas, "Anexar imagem", ver ampliada e excluir. Só PNG, JPG ou WEBP até 10 MB. Aviso curto junto ao botão: "Não envie prints com senhas ou dados de outras pessoas".
- Comentários: campo para escrever e lista com data e hora, do mais novo para o mais antigo, com editar e excluir.
- "Arquivar card".

### 5. Arquivo
Abas "Cards" e "Quadros". Cada item mostra nome, origem e data em que foi arquivado, com "Restaurar" e "Apagar de vez". Apagar de vez abre confirmação que cita o nome do item e avisa que não dá para desfazer.

## Estados (desenhar, não só descrever)
- Carregando: skeleton na lista, no quadro e no card.
- Vazio: sem quadros, coluna sem cards, card sem comentários ou imagens, arquivo vazio. Cada um com uma frase e a próxima ação.
- Erro: login errado (sem dizer se o e-mail existe), muitas tentativas, falha ao salvar, falha ao mover (o card volta ao lugar e aparece o aviso), imagem grande demais ou de tipo não aceito.
- Envio de imagem em andamento, com progresso.
- Sucesso: aviso discreto, anunciado para leitor de tela.
- Componentes: padrão, hover, foco visível, pressionado, desabilitado e carregando.

## Acessibilidade (obrigatório)
- WCAG 2.2 AA; alvos de toque de 44px no mínimo, com 8px entre eles.
- Tudo utilizável por teclado; foco visível de 2px em --color-primary; o modal prende o foco, fecha com Esc e devolve o foco ao card.
- Rótulo sempre visível nos campos; placeholder não substitui rótulo.
- Ícone sozinho tem nome acessível.
- Funciona com zoom de 200%.

## Fora do escopo (não desenhar)
Cadastro, equipe, membros, avatares de outras pessoas, etiquetas, busca, notificações, calendário, relatórios, vídeos e outros arquivos, tema escuro.

## Dados de exemplo
Use projetos fictícios (ex.: "Loja de cursos", "Estudo de SQL", "Painel interno") com títulos de tarefas realistas, textos longos e uma coluna vazia.

## Entrega
1. Tokens e componentes primeiro, depois as telas.
2. Telas com protótipo navegável: login, quadros, quadro, card, arquivo.
3. Um HANDOFF para implementar em Next.js (App Router), React, JavaScript e CSS Modules, com @dnd-kit para arrastar e Motion para animações: tokens, lista de componentes com variantes e estados, acessibilidade por componente, comportamento em 360, 768 e 1280px e estrutura de pastas.
````

## Depois do design
1. Revise as telas no celular e no computador.
2. Com o seu ok, salvar o HANDOFF na pasta do projeto e seguir para o código.
