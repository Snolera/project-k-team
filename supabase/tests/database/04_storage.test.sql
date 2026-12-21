-- Bucket de imagens e políticas do Storage (RN09, RNF04).
-- Transação desfeita no fim: nada fica gravado.
-- Aqui só se grava a linha em storage.objects; o arquivo em si é do serviço de Storage.

begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'usuario-a@exemplo.test'),
  ('22222222-2222-4222-8222-222222222222', 'usuario-b@exemplo.test');

select results_eq(
  $$ select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'attachments' $$,
  $$ values (false, 10485760::bigint, array['image/png', 'image/jpeg', 'image/webp']::text[]) $$,
  'bucket attachments é privado, até 10 MB, só PNG, JPG e WEBP');

-- Conferido pelo catálogo: nenhuma política do bucket vale para quem não está logado.
select is(
  (select count(*)::int from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and coalesce(qual, with_check) like '%attachments%'
      and roles <> array['authenticated']::name[]),
  0, 'só usuário logado tem política no bucket attachments');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "11111111-1111-4111-8111-111111111111", "role": "authenticated"}', true);

select lives_ok($$
  insert into storage.objects (bucket_id, name)
  values ('attachments', '11111111-1111-4111-8111-111111111111/card/print.png')
$$, 'A grava na própria pasta');

select throws_ok($$
  insert into storage.objects (bucket_id, name)
  values ('attachments', '22222222-2222-4222-8222-222222222222/card/print.png')
$$, '42501', null, 'A não grava na pasta de B');

select set_config('request.jwt.claims',
  '{"sub": "22222222-2222-4222-8222-222222222222", "role": "authenticated"}', true);

select is(
  (select count(*)::int from storage.objects where bucket_id = 'attachments'),
  0, 'B não vê as imagens de A');

reset role;

select * from finish();
rollback;
