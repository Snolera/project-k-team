-- Migration 4/4: bucket privado de imagens e políticas do Storage.
-- Fonte: Documentacao-Tecnica-v2.md, seção 4.2, arquivo 4.
-- Sem política de update: um arquivo enviado não pode ser sobrescrito.
-- Migration já aplicada não se edita: crie outra.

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
