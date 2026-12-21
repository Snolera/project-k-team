-- Migration 3/4: funções SQL chamadas pelo app via rpc().
-- Fonte: Documentacao-Tecnica-v2.md, seção 4.2, arquivo 3.
-- security invoker: roda com as permissões de quem chamou, então o RLS continua valendo.
-- Migration já aplicada não se edita: crie outra.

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
