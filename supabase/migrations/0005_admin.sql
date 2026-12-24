grant update (full_name, is_active) on public.profiles to authenticated;
create policy "admin edits staff" on public.profiles for update to authenticated
  using (public.my_role() = 'admin' and id <> auth.uid()) with check (public.my_role() = 'admin');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 2097152, array['image/jpeg','image/png','image/webp']);
create policy "admin uploads menu images" on storage.objects for insert to authenticated
  with check (bucket_id = 'menu-images' and public.my_role() = 'admin');
