-- Migration 1/4: tabelas, índices e gatilho de updated_at.
-- Fonte: Documentacao-Tecnica-v2.md, seção 4.2, arquivo 1.
-- Toda tabela tem user_id. As chaves estrangeiras compostas (id, user_id) impedem
-- ligar um registro a algo de outro usuário, mesmo que o RLS falhe.
-- Migration já aplicada não se edita: crie outra.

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
