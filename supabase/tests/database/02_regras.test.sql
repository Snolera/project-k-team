-- Regras de negócio no banco: RF03, RN03, RN06, RN07, RN09 e restrições (doc 5.3).
-- Transação desfeita no fim: nada fica gravado.

begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'usuario-a@exemplo.test');

-- Quadro 1: colunas para RN03, RN06 e reordenação.
--   ...102 Em Produção (vazia, recebe os cards criados no teste)
--   ...103 Banco Dev   (só um card arquivado)
--   ...104 Vazia       (pode ser excluída)
insert into public.boards (id, user_id, name, context) values
  ('bbbbbbbb-0000-4000-8000-000000000101', '11111111-1111-4111-8111-111111111111', 'Quadro de regras', 'empresa');
insert into public.board_columns (id, user_id, board_id, name, position) values
  ('bbbbbbbb-0000-4000-8000-000000000102', '11111111-1111-4111-8111-111111111111', 'bbbbbbbb-0000-4000-8000-000000000101', 'Em Produção', 0),
  ('bbbbbbbb-0000-4000-8000-000000000103', '11111111-1111-4111-8111-111111111111', 'bbbbbbbb-0000-4000-8000-000000000101', 'Banco Dev', 1),
  ('bbbbbbbb-0000-4000-8000-000000000104', '11111111-1111-4111-8111-111111111111', 'bbbbbbbb-0000-4000-8000-000000000101', 'Vazia', 2);
insert into public.cards (user_id, board_id, column_id, title, position, archived_at) values
  ('11111111-1111-4111-8111-111111111111', 'bbbbbbbb-0000-4000-8000-000000000101',
   'bbbbbbbb-0000-4000-8000-000000000103', 'Arquivado', 0, now());

-- Quadro 2: um card para os testes de anexo.
insert into public.boards (id, user_id, name, context) values
  ('bbbbbbbb-0000-4000-8000-000000000201', '11111111-1111-4111-8111-111111111111', 'Quadro de anexos', 'estudo');
insert into public.board_columns (id, user_id, board_id, name, position) values
  ('bbbbbbbb-0000-4000-8000-000000000202', '11111111-1111-4111-8111-111111111111', 'bbbbbbbb-0000-4000-8000-000000000201', 'Em Produção', 0);
insert into public.cards (id, user_id, board_id, column_id, title, position) values
  ('bbbbbbbb-0000-4000-8000-000000000203', '11111111-1111-4111-8111-111111111111',
   'bbbbbbbb-0000-4000-8000-000000000201', 'bbbbbbbb-0000-4000-8000-000000000202', 'Card com print', 0);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "11111111-1111-4111-8111-111111111111", "role": "authenticated"}', true);

-- RF03: quadro novo já nasce com as 3 colunas ----------------------------------
select lives_ok($$ select public.create_board('Loja de cursos', 'venda') $$, 'cria um quadro');
select results_eq(
  $$ select c.name, c.position
       from public.board_columns c join public.boards b on b.id = c.board_id
      where b.name = 'Loja de cursos'
      order by c.position $$,
  $$ values ('Em Produção'::text, 0), ('Banco Dev', 1), ('Documentações', 2) $$,
  'RF03: quadro novo vem com Em Produção, Banco Dev e Documentações');
select throws_ok($$ select public.create_board('Outro', 'pessoal') $$, '23514', null,
  'contexto fora de estudo, venda ou empresa é recusado');
select throws_ok($$ select public.create_board('   ', 'estudo') $$, '23514', null,
  'nome de quadro em branco é recusado');

-- RN03: card novo com prioridade Média, no fim da coluna ----------------------
select lives_ok($$ select public.create_card('bbbbbbbb-0000-4000-8000-000000000102', 'Primeiro') $$, 'cria o primeiro card');
select lives_ok($$ select public.create_card('bbbbbbbb-0000-4000-8000-000000000102', 'Segundo') $$, 'cria o segundo card');
select results_eq(
  $$ select title, priority, position from public.cards
      where column_id = 'bbbbbbbb-0000-4000-8000-000000000102' order by position $$,
  $$ values ('Primeiro'::text, 'media'::text, 0), ('Segundo', 'media', 1) $$,
  'RN03: card entra com prioridade Média e no fim da coluna');
select throws_ok($$ select public.create_card('bbbbbbbb-0000-4000-8000-000000000102', '') $$, '23514', null,
  'título de card vazio é recusado');

-- RN06: coluna só sai se não tiver cards, nem arquivados -----------------------
select throws_ok($$ delete from public.board_columns where id = 'bbbbbbbb-0000-4000-8000-000000000102' $$,
  '23503', null, 'RN06: coluna com cards não pode ser excluída');
select throws_ok($$ delete from public.board_columns where id = 'bbbbbbbb-0000-4000-8000-000000000103' $$,
  '23503', null, 'RN06: coluna só com card arquivado também não');
select lives_ok($$ delete from public.board_columns where id = 'bbbbbbbb-0000-4000-8000-000000000104' $$,
  'RN06: coluna vazia pode ser excluída');
select is((select count(*)::int from public.board_columns where id = 'bbbbbbbb-0000-4000-8000-000000000104'),
  0, 'a coluna vazia foi mesmo excluída');

-- RF04: reordenar colunas -------------------------------------------------------
select lives_ok($$ select public.reorder_columns('bbbbbbbb-0000-4000-8000-000000000101',
  array['bbbbbbbb-0000-4000-8000-000000000103', 'bbbbbbbb-0000-4000-8000-000000000102']::uuid[]) $$,
  'reordena as colunas');
select results_eq(
  $$ select id, position from public.board_columns
      where board_id = 'bbbbbbbb-0000-4000-8000-000000000101' order by position $$,
  $$ values ('bbbbbbbb-0000-4000-8000-000000000103'::uuid, 0), ('bbbbbbbb-0000-4000-8000-000000000102'::uuid, 1) $$,
  'RF04: colunas ficam na ordem enviada');

-- RN09: só PNG, JPG ou WEBP, até 10 MB, no caminho do próprio card -------------
select throws_ok($$
  insert into public.attachments (card_id, path, file_name, mime_type, size_bytes)
  values ('bbbbbbbb-0000-4000-8000-000000000203',
          '11111111-1111-4111-8111-111111111111/bbbbbbbb-0000-4000-8000-000000000203/a.svg',
          'a.svg', 'image/svg+xml', 100)
$$, '23514', null, 'RN09: SVG é recusado');
select throws_ok($$
  insert into public.attachments (card_id, path, file_name, mime_type, size_bytes)
  values ('bbbbbbbb-0000-4000-8000-000000000203',
          '11111111-1111-4111-8111-111111111111/bbbbbbbb-0000-4000-8000-000000000203/grande.png',
          'grande.png', 'image/png', 10485761)
$$, '23514', null, 'RN09: imagem acima de 10 MB é recusada');
select throws_ok($$
  insert into public.attachments (card_id, path, file_name, mime_type, size_bytes)
  values ('bbbbbbbb-0000-4000-8000-000000000203', 'outra-pasta/foto.png', 'foto.png', 'image/png', 100)
$$, '23514', null, 'anexo fora da pasta <user_id>/<card_id>/ é recusado');
select lives_ok($$
  insert into public.attachments (card_id, path, file_name, mime_type, size_bytes)
  values ('bbbbbbbb-0000-4000-8000-000000000203',
          '11111111-1111-4111-8111-111111111111/bbbbbbbb-0000-4000-8000-000000000203/foto.png',
          'foto.png', 'image/png', 100)
$$, 'anexo válido é gravado');

-- RN07: excluir é arquivar; apagar de vez só o que já está arquivado -----------
delete from public.cards where title = 'Primeiro';
select is((select count(*)::int from public.cards where title = 'Primeiro'), 1,
  'RN07: card ativo não é apagado de vez');

update public.cards set archived_at = now() where title = 'Primeiro';
delete from public.cards where title = 'Primeiro';
select is((select count(*)::int from public.cards where title = 'Primeiro'), 0,
  'RN07: card arquivado pode ser apagado de vez');

delete from public.boards where id = 'bbbbbbbb-0000-4000-8000-000000000101';
select is((select count(*)::int from public.boards where id = 'bbbbbbbb-0000-4000-8000-000000000101'), 1,
  'RN07: quadro ativo não é apagado de vez');

update public.boards set archived_at = now() where id = 'bbbbbbbb-0000-4000-8000-000000000101';
delete from public.boards where id = 'bbbbbbbb-0000-4000-8000-000000000101';
select is((select count(*)::int from public.boards where id = 'bbbbbbbb-0000-4000-8000-000000000101'), 0,
  'RN07: quadro arquivado pode ser apagado de vez');

reset role;

-- Conferido como postgres, sem RLS: as colunas e os cards foram apagados junto.
-- Isso só funciona porque card -> coluna não usa RESTRICT (ver migration de tabelas).
select is(
  (select count(*)::int from public.cards where board_id = 'bbbbbbbb-0000-4000-8000-000000000101')
  + (select count(*)::int from public.board_columns where board_id = 'bbbbbbbb-0000-4000-8000-000000000101'),
  0, 'apagar o quadro leva colunas e cards junto');

select * from finish();
rollback;
