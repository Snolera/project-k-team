# New-Trello: Documentação Técnica v2

**Versão:** 2 · **Data:** 2026-12-21 · **Autor:** Engenheiro (IA) com Yuri · **Status:** aprovado (2026-12-21)

Base: [[Briefing-New-Trello-v1]] · [[Documentacao-Tecnica]] (v1) · [[Status]]

## O que mudou da v1 para a v2
| Tema | v1 | v2 |
|---|---|---|
| Banco | Neon + Prisma | Postgres do Supabase |
| Migrations | Prisma | SQL puro com a CLI do Supabase |
| Login | Próprio (`bcryptjs`) | Supabase Auth |
| Imagens | Vercel Blob | Supabase Storage, bucket privado |
| Proteção dos dados | Na API | RLS e restrições no banco |
| Acesso aos dados | Route Handlers | `supabase-js`, Server Actions e funções SQL |

> Os anexos continuam **somente imagens** (decisão do usuário, 2026-12-21).

---

## 1. Visão geral

### 1.1 Objetivo
Kanban pessoal com um quadro por projeto. Cada card registra o que foi feito, quando e como.

### 1.2 Público-alvo
Um único usuário (o dono), no celular e no computador, sempre com internet.

### 1.3 Escopo: o que entra
- Login com e-mail e senha, uma conta só.
- Quadros por projeto, separados por contexto: estudo, venda ou empresa.
- Colunas de status: Em Produção, Banco Dev e Documentações, com criar, renomear e reordenar.
- Cards com prioridade, prazo e conclusão.
- Comentários, checklists e imagens no card.
- Arquivar e restaurar quadros e cards.

### 1.4 Fora de escopo
Vídeos e documentos · mais de um usuário · tela de cadastro · recuperação de senha por e-mail · pagamento · avisos (e-mail, WhatsApp, push) · tempo real · uso sem internet · importação do Trello ou de planilha.

### 1.5 Glossário
| Termo | Significado |
|---|---|
| Quadro | Um projeto, com suas colunas e cards |
| Coluna | O status do card. O status não é um campo separado |
| Card | Uma tarefa |
| Contexto | Estudo, Venda ou Empresa |
| Prioridade | Alta, Média ou Baixa |
| Arquivar | Esconder sem apagar. Dá para restaurar |

---

## 2. Requisitos

### 2.1 Funcionais
| ID | O sistema deve... |
|---|---|
| RF01 | permitir entrar com e-mail e senha e sair |
| RF02 | listar, criar, renomear quadros e definir o contexto de cada um |
| RF03 | criar em todo quadro novo as colunas Em Produção, Banco Dev e Documentações |
| RF04 | permitir criar, renomear, reordenar e excluir colunas |
| RF05 | permitir criar e editar cards (título, descrição, prioridade, prazo) |
| RF06 | mover cards entre colunas e reordenar, arrastando ou pelo menu "Mover para" |
| RF07 | marcar e desmarcar um card como concluído, registrando a data |
| RF08 | adicionar, editar e excluir comentários, com data e hora |
| RF09 | criar checklists no card, com itens marcáveis |
| RF10 | anexar imagens ao card, ver e excluir |
| RF11 | arquivar e restaurar quadros e cards |
| RF12 | apagar de vez um item arquivado, com confirmação |
| RF13 | mostrar no quadro: título, prioridade, prazo, progresso do checklist e quantidade de anexos |

### 2.2 Não funcionais
| ID | Requisito |
|---|---|
| RNF01 | Telas utilizáveis a partir de 360 px de largura |
| RNF02 | Quadro com 200 cards abre em até 2 s em rede comum (meta) |
| RNF03 | Senha tratada só pelo Supabase Auth; o app não a guarda |
| RNF04 | Toda tabela com RLS. Toda página e imagem exigem sessão, exceto o login e a landing (`/`), que não usa o banco |
| RNF05 | Limitar tentativas de login pelos limites do Supabase Auth (por IP) |
| RNF06 | Acessibilidade WCAG 2.2 AA: teclado, contraste e rótulos. Mover card sem arrastar |
| RNF07 | Entradas validadas com Zod e também por restrições no banco |
| RNF08 | App fora dos buscadores (`noindex`). Só a landing (`/`) pode ser indexada |
| RNF09 | LGPD: guardar o mínimo (ver 2.5) |

### 2.3 Regras de negócio
| ID | Regra | Origem |
|---|---|---|
| RN01 | Existe uma única conta, criada no painel do Supabase. Cadastro desligado | Usuário |
| RN02 | Um card está sempre em uma coluna de um quadro | Briefing |
| RN03 | Prioridade obrigatória: Alta, Média ou Baixa. Padrão: Média | Padrão é sugestão da IA |
| RN04 | Prazo é opcional. A data de criação é automática | Usuário (aceite) |
| RN05 | Concluir um card não muda a coluna dele | Sugestão da IA |
| RN06 | Coluna só pode ser excluída se não tiver cards, incluindo arquivados | Sugestão da IA |
| RN07 | Excluir quadro ou card significa arquivar. Apagar de vez só a partir do arquivo | Usuário (aceite) |
| RN08 | Apagar de vez remove também as imagens do armazenamento | Sugestão da IA |
| RN09 | Anexos: PNG, JPG ou WEBP, até 10 MB cada. SVG não é aceito | Usuário (só imagem); formatos são sugestão da IA |
| RN10 | Não registrar dados pessoais de terceiros, inclusive dentro de prints | Usuário (aceite) |

### 2.4 Histórias principais
| História | Critérios de aceite |
|---|---|
| Criar um quadro para um projeto | Informo nome e contexto. O quadro abre com as 3 colunas |
| Criar um card | Só o título é obrigatório. Entra no fim da coluna com prioridade Média |
| Mover um card | Arrasto ou escolho "Mover para". Ao recarregar, continua no lugar. Se falhar, volta e mostra o erro |
| Registrar como fiz uma tarefa | Escrevo comentário e anexo um print. Os dois aparecem com data no card |
| Acessar pelo celular | Faço login e vejo os mesmos dados do computador |
| Excluir sem perder | O card sai do quadro, aparece no arquivo e pode ser restaurado |

### 2.5 LGPD
| Dado | Para quê | Como é protegido |
|---|---|---|
| E-mail | Login | Supabase Auth |
| Senha | Login | Só o hash, gerido pelo Supabase |
| Sessão e IP | Login e limite de tentativas | Geridos pelo Supabase |
| Conteúdo dos cards e prints | Uso do app | RLS e bucket privado |

Projeto na região de São Paulo. Sem analytics e sem rastreadores.

---

## 3. Arquitetura e stack

### 3.1 Diagrama
```
 Navegador (celular / computador)
   |                              \
   | HTTPS + cookie de sessão      \  envio e leitura de imagem
   v                                \
 Next.js na Vercel                   \
  - Server Components (leitura)       \
  - Server Actions (gravação)          \
  - proxy.js (renova a sessão)          \
   |                                     \
   | supabase-js com a sessão do usuário  \
   v                                       v
 Supabase (São Paulo)
  - Auth
  - Postgres (RLS + funções SQL)
  - Storage (bucket privado)
```
Não há chave secreta do Supabase no app. Quem protege os dados é o **RLS**.

### 3.2 Stack
Linguagem: **JavaScript** (ES Modules). Versões consultadas no npm em 2026-12-21.

| Item | Versão | Por quê |
|---|---|---|
| Node.js | 24 | Versão local |
| Next.js (App Router) | 16.5 | Telas e servidor em um projeto |
| React | 19.3 | Padrão do usuário |
| CSS Modules, Motion | nativo, 15.0 | Padrão do usuário |
| `@dnd-kit/core` + `sortable` | 6.3 / 10.0 | Arrastar com toque e teclado |
| Supabase (Postgres, Auth, Storage) | gerenciado | Decisão do usuário |
| `@supabase/supabase-js` | 2.121 | Cliente oficial |
| `@supabase/ssr` | 0.12 | Sessão em cookie no Next (versão 0.x: fixar) |
| `supabase` (CLI, dependência de desenvolvimento) | 3.7 | Migrations em SQL |
| Zod | 4.6 | Validação |
| Vitest + React Testing Library | 5.1 / 16.3 | Testes |

### 3.3 Alertas de complexidade
| Ponto | Complexidade | Cuidado |
|---|---|---|
| RLS | Média | Tabela sem RLS fica exposta pela API pública |
| Funções SQL (`move_card`) | Média | Ordem dos cards dentro de uma transação |
| Sessão no Next com `proxy.js` | Média | Usar `getClaims()`, não `getSession()` |
| Arrastar e soltar | Média | Manter o menu "Mover para" |

### 3.4 Estrutura de pastas
```
new-trello/
  supabase/
    config.toml
    migrations/          arquivos .sql, em ordem
  src/
    app/
      (auth)/login/
      (app)/quadros/     lista e [quadroId]/
      (app)/arquivo/
    components/          cada um com seu .module.css
    actions/             Server Actions (gravação)
    data/                consultas de leitura
    validators/          schemas Zod
    lib/supabase/        client.js, server.js
    styles/              tokens.css, globals.css
    proxy.js
  tests/
```

### 3.5 Integrações externas
Só o Supabase. Sem e-mail próprio, pagamento ou WhatsApp.

---

## 4. Dados e acesso

### 4.1 Entidades
```
auth.users 1--N boards 1--N board_columns 1--N cards 1--N comments
                                          cards 1--N checklists 1--N checklist_items
                                          cards 1--N attachments
```
Toda tabela tem `user_id`. As chaves estrangeiras compostas impedem ligar um registro a algo de outro usuário.

### 4.2 Migrations (esboço)
A CLI gera o nome com data e hora (`supabase migration new nome`). São quatro arquivos, nesta ordem. **Migration já aplicada não se edita: cria-se outra.**

#### Arquivo 1: `tabelas`
```sql
create table public.boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  context text not null check (context in ('estudo', 'venda', 'empresa')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.board_columns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  board_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  position int not null,
  unique (id, board_id, user_id),
  foreign key (board_id, user_id) references public.boards (id, user_id) on delete cascade
);

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  board_id uuid not null,
  column_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text check (char_length(description) <= 10000),
  priority text not null default 'media' check (priority in ('alta', 'media', 'baixa')),
  position int not null,
  due_date date,
  completed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (board_id, user_id) references public.boards (id, user_id) on delete cascade,
  -- sem cascade: coluna com cards não pode ser excluída (RN06)
  foreign key (column_id, board_id, user_id) references public.board_columns (id, board_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  card_id uuid not null,
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (card_id, user_id) references public.cards (id, user_id) on delete cascade
);

create table public.checklists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  card_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  position int not null default 0,
  unique (id, user_id),
  foreign key (card_id, user_id) references public.cards (id, user_id) on delete cascade
);

create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  checklist_id uuid not null,
  content text not null check (char_length(btrim(content)) between 1 and 300),
  position int not null default 0,
  done_at timestamptz,
  foreign key (checklist_id, user_id) references public.checklists (id, user_id) on delete cascade
);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  card_id uuid not null,
  path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 200),
  mime_type text not null check (mime_type in ('image/png', 'image/jpeg', 'image/webp')),
  size_bytes int not null check (size_bytes between 1 and 10485760),
  created_at timestamptz not null default now(),
  check (starts_with(path, user_id::text || '/' || card_id::text || '/')),
  foreign key (card_id, user_id) references public.cards (id, user_id) on delete cascade
);

create index on public.boards (user_id);
create index on public.board_columns (board_id, position);
create index on public.cards (column_id, position);
create index on public.cards (board_id);
create index on public.comments (card_id, created_at);
create index on public.checklists (card_id);
create index on public.checklist_items (checklist_id, position);
create index on public.attachments (card_id);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger cards_updated_at before update on public.cards
  for each row execute function public.set_updated_at();
create trigger comments_updated_at before update on public.comments
  for each row execute function public.set_updated_at();
```

#### Arquivo 2: `seguranca`
Os `grant` são explícitos: projetos novos do Supabase não liberam as tabelas para a API sozinhos.

```sql
alter table public.boards enable row level security;
alter table public.board_columns enable row level security;
alter table public.cards enable row level security;
alter table public.comments enable row level security;
alter table public.checklists enable row level security;
alter table public.checklist_items enable row level security;
alter table public.attachments enable row level security;

revoke all on public.boards, public.board_columns, public.cards, public.comments,
  public.checklists, public.checklist_items, public.attachments from anon, authenticated;

grant select, insert, delete on public.boards, public.board_columns, public.cards,
  public.comments, public.checklists, public.checklist_items, public.attachments to authenticated;

grant update (name, context, archived_at) on public.boards to authenticated;
grant update (name, position) on public.board_columns to authenticated;
grant update (title, description, priority, due_date, completed_at, archived_at, column_id, position)
  on public.cards to authenticated;
grant update (body) on public.comments to authenticated;
grant update (title, position) on public.checklists to authenticated;
grant update (content, position, done_at) on public.checklist_items to authenticated;

-- ler, criar e alterar: só o que é do usuário
do $$
declare t text;
begin
  foreach t in array array['boards', 'board_columns', 'cards', 'comments',
    'checklists', 'checklist_items', 'attachments']
  loop
    execute format('create policy own_select on public.%I for select to authenticated
      using (user_id = (select auth.uid()))', t);
    execute format('create policy own_insert on public.%I for insert to authenticated
      with check (user_id = (select auth.uid()))', t);
    execute format('create policy own_update on public.%I for update to authenticated
      using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;

  foreach t in array array['board_columns', 'comments', 'checklists',
    'checklist_items', 'attachments']
  loop
    execute format('create policy own_delete on public.%I for delete to authenticated
      using (user_id = (select auth.uid()))', t);
  end loop;

  -- quadro e card só são apagados de vez se estiverem arquivados (RN07)
  foreach t in array array['boards', 'cards']
  loop
    execute format('create policy own_delete_archived on public.%I for delete to authenticated
      using (user_id = (select auth.uid()) and archived_at is not null)', t);
  end loop;
end;
$$;
```

#### Arquivo 3: `funcoes`
`security invoker`: a função roda com as permissões de quem chamou, então o RLS continua valendo.

```sql
create function public.create_board(p_name text, p_context text) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare v_board uuid;
begin
  insert into public.boards (name, context) values (p_name, p_context)
    returning id into v_board;

  insert into public.board_columns (board_id, name, position) values
    (v_board, 'Em Produção', 0),
    (v_board, 'Banco Dev', 1),
    (v_board, 'Documentações', 2);

  return v_board;
end;
$$;

create function public.create_card(p_column_id uuid, p_title text) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare v_board uuid; v_card uuid;
begin
  select board_id into v_board from public.board_columns where id = p_column_id;
  if not found then raise exception 'column_not_found'; end if;

  -- trava o quadro para duas gravações não pegarem a mesma posição
  perform 1 from public.boards where id = v_board for update;

  insert into public.cards (board_id, column_id, title, position)
  select v_board, p_column_id, p_title, coalesce(max(position) + 1, 0)
    from public.cards where column_id = p_column_id
  returning id into v_card;

  return v_card;
end;
$$;

create function public.move_card(p_card_id uuid, p_column_id uuid, p_position int) returns void
language plpgsql security invoker set search_path = '' as $$
declare v_board uuid; v_from uuid; v_pos int;
begin
  select board_id into v_board from public.cards where id = p_card_id and archived_at is null;
  if not found then raise exception 'card_not_found'; end if;

  perform 1 from public.boards where id = v_board for update;
  select column_id into v_from from public.cards where id = p_card_id;

  perform 1 from public.board_columns where id = p_column_id and board_id = v_board;
  if not found then raise exception 'column_not_found'; end if;

  select greatest(0, least(p_position, count(*)::int)) into v_pos
    from public.cards
   where column_id = p_column_id and archived_at is null and id <> p_card_id;

  -- abre espaço na coluna de destino
  with ordered as (
    select id, (row_number() over (order by position, created_at) - 1)::int as rn
      from public.cards
     where column_id = p_column_id and archived_at is null and id <> p_card_id
  )
  update public.cards c
     set position = case when o.rn >= v_pos then o.rn + 1 else o.rn end
    from ordered o
   where c.id = o.id;

  update public.cards set column_id = p_column_id, position = v_pos where id = p_card_id;

  -- fecha o buraco na coluna de origem
  if v_from <> p_column_id then
    with ordered as (
      select id, (row_number() over (order by position, created_at) - 1)::int as rn
        from public.cards
       where column_id = v_from and archived_at is null
    )
    update public.cards c set position = o.rn from ordered o where c.id = o.id;
  end if;
end;
$$;

create function public.reorder_columns(p_board_id uuid, p_column_ids uuid[]) returns void
language sql security invoker set search_path = '' as $$
  update public.board_columns c
     set position = (o.ord - 1)::int
    from unnest(p_column_ids) with ordinality as o(id, ord)
   where c.id = o.id and c.board_id = p_board_id;
$$;

revoke execute on function public.create_board(text, text), public.create_card(uuid, text),
  public.move_card(uuid, uuid, int), public.reorder_columns(uuid, uuid[]) from public, anon;
grant execute on function public.create_board(text, text), public.create_card(uuid, text),
  public.move_card(uuid, uuid, int), public.reorder_columns(uuid, uuid[]) to authenticated;
```

#### Arquivo 4: `storage`
```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('attachments', 'attachments', false, 10485760,
  array['image/png', 'image/jpeg', 'image/webp']);

-- caminho do arquivo: <user_id>/<card_id>/<uuid>.<ext>
create policy attachments_select on storage.objects for select to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy attachments_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy attachments_delete on storage.objects for delete to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
```

### 4.3 Operações
Não há API própria. Leitura em Server Components, gravação em Server Actions, sempre com a sessão do usuário.

| Operação | Como | Erros a tratar |
|---|---|---|
| Entrar / sair | `signInWithPassword` / `signOut` | credencial inválida, limite de tentativas |
| Listar quadros, abrir quadro, abrir card | `select` | não encontrado |
| Criar quadro | `rpc('create_board')` | nome ou contexto inválido |
| Editar, arquivar, restaurar quadro | `update` | |
| Criar coluna | `insert` (posição no fim) | |
| Renomear / reordenar colunas | `update` / `rpc('reorder_columns')` | |
| Excluir coluna | `delete` | tem cards (erro de chave estrangeira) |
| Criar card | `rpc('create_card')` | coluna não encontrada |
| Editar, concluir, arquivar card | `update` | |
| Mover card | `rpc('move_card')` | card ou coluna não encontrados |
| Comentários, checklists, itens | `insert`, `update`, `delete` | |
| Apagar de vez | remover imagens do Storage, depois `delete` | só se arquivado (0 linhas apagadas) |

**Fluxo do anexo**
```
1. Navegador confere tipo e tamanho
2. Envia a imagem direto ao bucket, em <user_id>/<card_id>/<uuid>.ext
3. Server Action confere o arquivo no Storage e grava em attachments
4. Para exibir: URL assinada, com validade curta
```
- O envio não passa pela Vercel, que limita o tamanho da requisição.
- Se o passo 3 falhar, remover o arquivo enviado.
- O banco não apaga arquivos do Storage sozinho: o app remove os arquivos **antes** de apagar card ou quadro (RN08).

### 4.4 Autenticação e permissões
- Supabase Auth com e-mail e senha.
- No painel: desligar cadastro novo e login anônimo, e criar a única conta.
- Sessão em cookie pelo `@supabase/ssr`. O `proxy.js` renova o token; cada página e action confere com `getClaims()`.
- Esse cookie pode ser lido por JavaScript: não usar HTML sem tratamento nos textos do usuário.
- A sessão não expira sozinha por padrão. "Sair" encerra.
- Senha esquecida: redefinir pelo painel do Supabase (conferir o fluxo na configuração).

---

## 5. Plano e operação

### 5.1 Fases
Estimativa para um dev em aprendizado com apoio de IA. **Não é prazo fechado.**

| Fase | Entrega | Dias úteis |
|---|---|---|
| F0 | Direção de design (`design-ui-ux-senior`) | 2 |
| F1 | Projeto, Supabase, migrations, primeiro deploy | 2 |
| F2 | Login e sessão | 1 |
| F3 | Quadros, colunas e cards | 3 |
| F4 | Mover, prioridade, prazo, conclusão e arquivo | 3 |
| F5 | Comentários e checklists | 2 |
| F6 | Anexos de imagem | 2 |
| F7 | Celular, acessibilidade, testes e publicação | 3 |
| | **Total** | **18** |

### 5.2 Riscos
| Risco | Como reduzir |
|---|---|
| Plano grátis do Supabase permite 2 projetos ativos | Confirmar que há vaga antes da F1 |
| Projeto grátis pausa após cerca de 7 dias sem uso | Uso diário evita; se pausar, reativar no painel |
| Plano Hobby da Vercel é só para uso pessoal **não comercial** | Ler os termos antes de publicar |
| Dados da empresa em serviço de terceiros | Confirmar a regra da empresa |
| RLS errado expõe dados | Teste que tenta ler e gravar com outro usuário e sem login |
| Print com senha ou dado de terceiro | Aviso na tela de anexo (RN10) |
| Sem Docker, não há Supabase local | Usar um projeto `dev` (ocupa a segunda vaga) ou instalar o Docker |

### 5.3 Testes
| Camada | O que testar |
|---|---|
| Banco | RLS (outro usuário e sem login), RN06, RN07, ordem no `move_card` |
| Actions e validações | Entradas inválidas e sem sessão |
| Telas | Login, criar card, "Mover para", checklist |
| Manual | Arrastar no celular, envio de imagem, teclado |

Testes nunca usam o projeto de produção.

### 5.4 Ambientes e deploy
| Ambiente | App | Supabase |
|---|---|---|
| Local | computador | projeto `dev` (ou local com Docker) |
| Homologação | Preview da Vercel | projeto `dev` |
| Produção | Vercel (`gru1`) | projeto de produção (São Paulo) |

Fluxo de migration:
1. `supabase migration new nome` e escrever o SQL.
2. `supabase db push` no projeto `dev` e testar.
3. Cópia do banco de produção.
4. `supabase db push --dry-run` para conferir o que será aplicado.
5. `supabase db push` em produção, **manual e com seu ok**.

Antes de cada `push`, conferir com `supabase link` qual projeto está ligado.

### 5.5 Variáveis de ambiente
| Nome | Para quê | Exemplo |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Endereço do projeto | `https://xxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública (protegida pelo RLS) | `sb_publishable_...` |

A senha do banco é usada só pela CLI, no computador. Chave secreta não entra no app. `.env` fora do Git.

### 5.6 Custos mensais (estimativa)
| Serviço | Plano | Limite grátis | Custo |
|---|---|---|---|
| Vercel | Hobby | uso pessoal não comercial | R$ 0 |
| Supabase | Free | 500 MB de banco, 1 GB de arquivos, 5 GB de tráfego, 2 projetos | R$ 0 |

Limites a conferir em supabase.com/pricing antes de criar o projeto.

### 5.7 Produção
| Tema | Como |
|---|---|
| Backup do banco | Cópia semanal manual (`pg_dump`, ou `supabase db dump`, que pede Docker). Guardar fora do vault |
| Backup das imagens | A cópia do banco não inclui os arquivos. Sem backup na v1 (⚠️ confirmar) |
| Desfazer deploy | "Instant Rollback" na Vercel |
| Desfazer migration | Criar nova migration que reverte. Preferir mudanças só aditivas |
| Logs e alertas | Logs da Vercel e do Supabase (retenção curta no grátis) |

---

## 6. Decisões

| Data | Decisão | Motivo | Alternativa descartada | Quem |
|---|---|---|---|---|
| 2026-12-21 | Supabase (banco, login, imagens) | Um serviço só | Neon + Vercel Blob | Usuário |
| 2026-12-21 | SQL puro em migrations | Não precisa de ORM | Prisma | Usuário |
| 2026-12-21 | RLS + `supabase-js`, sem API própria | Proteção no banco, menos código | Route Handlers | Sugestão da IA, aceita |
| 2026-12-21 | Anexos só de imagem | Só precisa de prints | Vídeos e arquivos | Usuário |
| 2026-12-21 | Colunas editáveis, arquivar antes de apagar, sem importação | Aceite das recomendações | | Usuário |

---

## 7. Pendências e próximos passos

| # | ⚠️ A definir | Trava |
|---|---|---|
| 2 | Há vaga para 1 ou 2 projetos no Supabase? | F1 |
| 3 | Ambiente `dev`: segundo projeto ou Docker (não instalado) | F1 |
| 4 | Direção de design | Telas |
| 5 | Pasta do código (fora do vault) e repositório Git | F1 |
| 6 | Plano Hobby cobre este uso? A empresa permite? | Publicação |
| 7 | Sem backup das imagens está ok? | Publicação |

Ideias para depois: colar print com Ctrl+V, outros arquivos, equipe, avisos, tempo real.

---

## 8. Skills responsáveis

| Skill | O que faz |
|---|---|
| `design-ui-ux-senior` | Telas: login, lista, quadro, card aberto, arquivo |
| `frontend-senior-app` | Telas, arrastar e soltar, envio de imagem, estados de erro |
| `backend-senior-mentor` | Migrations, RLS, funções, Auth, Storage, Server Actions e testes do banco |
