-- Migration 2/4: RLS, permissões por coluna e políticas.
-- Fonte: Documentacao-Tecnica-v2.md, seção 4.2, arquivo 2.
-- Sem a chave secreta no app, o RLS é o que protege os dados (doc 3.1).
-- Migration já aplicada não se edita: crie outra.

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
