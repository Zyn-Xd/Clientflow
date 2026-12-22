-- receipts: private, served through short-lived signed URLs.
-- branding / avatars: public-read (they appear on shared invoices), write-restricted.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('receipts', 'receipts', false, 4194304, array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']),
  ('branding', 'branding', true, 2097152, array['image/png', 'image/jpeg']),
  ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg'])
on conflict (id) do nothing;

-- Object paths are "<workspace id>/<uuid>.<ext>" (or "<user id>/…" for avatars).
create policy "receipts read" on storage.objects for select to authenticated using (
  bucket_id = 'receipts' and (storage.foldername(name))[1] in (select private.my_workspaces('expenses.view')::text));
create policy "receipts add" on storage.objects for insert to authenticated with check (
  bucket_id = 'receipts' and (storage.foldername(name))[1] in (select private.my_workspaces('expenses.write')::text));
create policy "receipts delete" on storage.objects for delete to authenticated using (
  bucket_id = 'receipts' and (storage.foldername(name))[1] in (select private.my_workspaces('expenses.write')::text));

create policy "branding read" on storage.objects for select to authenticated using (
  bucket_id = 'branding' and (storage.foldername(name))[1] in (select private.my_workspaces()::text));
create policy "branding add" on storage.objects for insert to authenticated with check (
  bucket_id = 'branding' and (storage.foldername(name))[1] in (select private.my_workspaces('settings.manage')::text));
create policy "branding delete" on storage.objects for delete to authenticated using (
  bucket_id = 'branding' and (storage.foldername(name))[1] in (select private.my_workspaces('settings.manage')::text));

create policy "avatars read" on storage.objects for select to authenticated using (
  bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars add" on storage.objects for insert to authenticated with check (
  bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars delete" on storage.objects for delete to authenticated using (
  bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
