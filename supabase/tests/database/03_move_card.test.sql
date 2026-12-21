-- Ordem dos cards no move_card (RF06, doc 5.3).
-- Transação desfeita no fim: nada fica gravado.

begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'usuario-a@exemplo.test');

-- Quadro M com as colunas X e Y; quadro N com a coluna Z.
-- X: c1, c2, c3, c4 e um card arquivado. Y: d1.
insert into public.boards (id, user_id, name, context) values
  ('cccccccc-0000-4000-8000-000000000301', '11111111-1111-4111-8111-111111111111', 'Quadro M', 'estudo'),
  ('cccccccc-0000-4000-8000-000000000311', '11111111-1111-4111-8111-111111111111', 'Quadro N', 'estudo');
insert into public.board_columns (id, user_id, board_id, name, position) values
  ('cccccccc-0000-4000-8000-000000000302', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000301', 'X', 0),
  ('cccccccc-0000-4000-8000-000000000303', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000301', 'Y', 1),
  ('cccccccc-0000-4000-8000-000000000312', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000311', 'Z', 0);
insert into public.cards (id, user_id, board_id, column_id, title, position, archived_at) values
  ('cccccccc-0000-4000-8000-000000000321', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000301', 'cccccccc-0000-4000-8000-000000000302', 'c1', 0, null),
  ('cccccccc-0000-4000-8000-000000000322', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000301', 'cccccccc-0000-4000-8000-000000000302', 'c2', 1, null),
  ('cccccccc-0000-4000-8000-000000000323', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000301', 'cccccccc-0000-4000-8000-000000000302', 'c3', 2, null),
  ('cccccccc-0000-4000-8000-000000000324', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000301', 'cccccccc-0000-4000-8000-000000000302', 'c4', 3, null),
  ('cccccccc-0000-4000-8000-000000000325', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000301', 'cccccccc-0000-4000-8000-000000000302', 'arquivado', 1, now()),
  ('cccccccc-0000-4000-8000-000000000331', '11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000301', 'cccccccc-0000-4000-8000-000000000303', 'd1', 0, null);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "11111111-1111-4111-8111-111111111111", "role": "authenticated"}', true);

-- Dentro da mesma coluna: c4 vai para o topo.
select lives_ok($$ select public.move_card('cccccccc-0000-4000-8000-000000000324', 'cccccccc-0000-4000-8000-000000000302', 0) $$,
  'move c4 para o topo de X');
select results_eq(
  $$ select title, position from public.cards
      where column_id = 'cccccccc-0000-4000-8000-000000000302' and archived_at is null order by position $$,
  $$ values ('c4'::text, 0), ('c1', 1), ('c2', 2), ('c3', 3) $$,
  'X fica c4, c1, c2, c3 com posições seguidas');

-- Entre colunas: c1 vai para o fim de Y.
select lives_ok($$ select public.move_card('cccccccc-0000-4000-8000-000000000321', 'cccccccc-0000-4000-8000-000000000303', 1) $$,
  'move c1 para o fim de Y');
select results_eq(
  $$ select title, position from public.cards
      where column_id = 'cccccccc-0000-4000-8000-000000000302' and archived_at is null order by position $$,
  $$ values ('c4'::text, 0), ('c2', 1), ('c3', 2) $$,
  'a coluna de origem fecha o buraco');
select results_eq(
  $$ select title, position from public.cards
      where column_id = 'cccccccc-0000-4000-8000-000000000303' and archived_at is null order by position $$,
  $$ values ('d1'::text, 0), ('c1', 1) $$,
  'a coluna de destino recebe o card na posição pedida');

-- Posição além do fim vai para o fim; posição negativa vai para o topo.
select lives_ok($$ select public.move_card('cccccccc-0000-4000-8000-000000000322', 'cccccccc-0000-4000-8000-000000000303', 99) $$,
  'move c2 com posição 99');
select results_eq(
  $$ select title, position from public.cards
      where column_id = 'cccccccc-0000-4000-8000-000000000303' and archived_at is null order by position $$,
  $$ values ('d1'::text, 0), ('c1', 1), ('c2', 2) $$,
  'posição além do fim vai para o fim');

select lives_ok($$ select public.move_card('cccccccc-0000-4000-8000-000000000323', 'cccccccc-0000-4000-8000-000000000303', -5) $$,
  'move c3 com posição -5');
select results_eq(
  $$ select title, position from public.cards
      where column_id = 'cccccccc-0000-4000-8000-000000000303' and archived_at is null order by position $$,
  $$ values ('c3'::text, 0), ('d1', 1), ('c1', 2), ('c2', 3) $$,
  'posição negativa vai para o topo');
select results_eq(
  $$ select title, position from public.cards
      where column_id = 'cccccccc-0000-4000-8000-000000000302' and archived_at is null order by position $$,
  $$ values ('c4'::text, 0) $$,
  'X fica só com c4 na posição 0');

-- Casos recusados.
select throws_ok($$ select public.move_card('cccccccc-0000-4000-8000-000000000325', 'cccccccc-0000-4000-8000-000000000303', 0) $$,
  'P0001', 'card_not_found', 'card arquivado não é movido');
select throws_ok($$ select public.move_card('cccccccc-0000-4000-8000-000000000324', 'cccccccc-0000-4000-8000-000000000312', 0) $$,
  'P0001', 'column_not_found', 'card não vai para coluna de outro quadro');

reset role;

select * from finish();
rollback;
