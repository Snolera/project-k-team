-- RLS e permissões: sem login e com outro usuário (doc 5.3, RNF04).
-- Tudo roda numa transação desfeita no fim: nada fica gravado no banco.
--
-- Como "virar" um usuário no teste:
--   set local role authenticated  -> o papel que o app usa depois do login
--   request.jwt.claims com o sub  -> é daqui que auth.uid() lê o id do usuário
-- reset role volta para o postgres, dono das tabelas, que não passa pelo RLS.

begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

-- Dados de teste, criados como postgres. Usuário A é o dono; B é o intruso.
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'usuario-a@exemplo.test'),
  ('22222222-2222-4222-8222-222222222222', 'usuario-b@exemplo.test');

insert into public.boards (id, user_id, name, context) values
  ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Quadro de A', 'estudo');
insert into public.board_columns (id, user_id, board_id, name, position) values
  ('aaaaaaaa-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111',
   'aaaaaaaa-0000-4000-8000-000000000001', 'Em Produção', 0);
insert into public.cards (id, user_id, board_id, column_id, title, position) values
  ('aaaaaaaa-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111',
   'aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002', 'Card de A', 0);
insert into public.comments (user_id, card_id, body) values
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000003', 'Comentário de A');
insert into public.checklists (id, user_id, card_id, title) values
  ('aaaaaaaa-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111',
   'aaaaaaaa-0000-4000-8000-000000000003', 'Checklist de A');
insert into public.checklist_items (user_id, checklist_id, content) values
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000004', 'Item de A');
insert into public.attachments (user_id, card_id, path, file_name, mime_type, size_bytes) values
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-0000-4000-8000-000000000003',
   '11111111-1111-4111-8111-111111111111/aaaaaaaa-0000-4000-8000-000000000003/print.png',
   'print.png', 'image/png', 100);

-- Estrutura ----------------------------------------------------------------

-- Vale também para tabelas criadas no futuro: se alguém esquecer o RLS, este teste falha.
select is(
  (select count(*)::int
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0, 'toda tabela do schema public tem RLS ligado (RNF04)');

-- Usa o oid, não o nome em texto: o Postgres pode checar a permissão antes de
-- filtrar o schema, e um nome montado como 'public.<tabela de outro schema>' quebra.
select is(
  (select count(*)::int
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
      and has_table_privilege('anon', c.oid, 'select,insert,update,delete')),
  0, 'anon (sem login) não tem nenhuma permissão nas tabelas');

select is(
  (select count(*)::int
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('create_board', 'create_card', 'move_card', 'reorder_columns')
      and has_function_privilege('anon', p.oid, 'execute')),
  0, 'anon (sem login) não executa as funções do app');

-- Sem login -----------------------------------------------------------------
set local role anon;

select throws_ok($$ select id from public.boards $$, '42501', null,
  'sem login, ler quadros dá permissão negada');
select throws_ok($$ select public.create_board('Invasão', 'estudo') $$, '42501', null,
  'sem login, criar quadro dá permissão negada');

reset role;

-- Usuário B tentando mexer nos dados de A -------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "22222222-2222-4222-8222-222222222222", "role": "authenticated"}', true);

select is((select count(*)::int from public.boards), 0, 'B não vê quadros de A');
select is((select count(*)::int from public.board_columns), 0, 'B não vê colunas de A');
select is((select count(*)::int from public.cards), 0, 'B não vê cards de A');
select is((select count(*)::int from public.comments), 0, 'B não vê comentários de A');
select is((select count(*)::int from public.checklists), 0, 'B não vê checklists de A');
select is((select count(*)::int from public.checklist_items), 0, 'B não vê itens de checklist de A');
select is((select count(*)::int from public.attachments), 0, 'B não vê anexos de A');

-- A chave estrangeira composta recusa: a coluna existe, mas não com user_id = B.
select throws_ok($$
  insert into public.cards (board_id, column_id, title, position)
  values ('aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002', 'Intruso', 0)
$$, '23503', null, 'B não cria card numa coluna de A');

select throws_ok($$
  insert into public.boards (user_id, name, context)
  values ('11111111-1111-4111-8111-111111111111', 'Quadro falso', 'estudo')
$$, '42501', null, 'B não cria quadro em nome de A');

select throws_ok($$ select public.create_card('aaaaaaaa-0000-4000-8000-000000000002', 'Intruso') $$,
  'P0001', 'column_not_found', 'B não usa create_card numa coluna de A');

select throws_ok($$ select public.move_card('aaaaaaaa-0000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000002', 0) $$,
  'P0001', 'card_not_found', 'B não usa move_card num card de A');

-- Sem erro, mas o RLS deixa 0 linhas para alterar ou apagar. Conferido logo abaixo.
update public.boards set name = 'Invadido' where id = 'aaaaaaaa-0000-4000-8000-000000000001';
delete from public.comments where card_id = 'aaaaaaaa-0000-4000-8000-000000000003';

reset role;

select is(
  (select name from public.boards where id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  'Quadro de A', 'B não altera o quadro de A');
select is(
  (select count(*)::int from public.comments where card_id = 'aaaaaaaa-0000-4000-8000-000000000003'),
  1, 'B não apaga o comentário de A');

-- Usuário A com os próprios dados ---------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "11111111-1111-4111-8111-111111111111", "role": "authenticated"}', true);

select is((select count(*)::int from public.boards), 1, 'A vê o próprio quadro');
select is((select count(*)::int from public.attachments), 1, 'A vê o próprio anexo');

-- O grant de update é por coluna: user_id e board_id ficam de fora.
select throws_ok($$
  update public.boards set user_id = '22222222-2222-4222-8222-222222222222'
   where id = 'aaaaaaaa-0000-4000-8000-000000000001'
$$, '42501', null, 'nem o dono troca o user_id de um quadro');

select throws_ok($$
  update public.cards set board_id = 'aaaaaaaa-0000-4000-8000-000000000001'
   where id = 'aaaaaaaa-0000-4000-8000-000000000003'
$$, '42501', null, 'nem o dono troca o board_id de um card');

reset role;

select * from finish();
rollback;
