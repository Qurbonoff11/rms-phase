alter table public.menu_categories add column archived_at timestamptz;
-- Lets a new category reuse an archived category's name.
alter table public.menu_categories drop constraint menu_categories_name_key;
create unique index active_category_name on public.menu_categories(name) where archived_at is null;

create function public.archive_category(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role('admin');
  if exists (select 1 from menu_items where category_id = p_id and archived_at is null) then
    raise exception 'Avval bu kategoriyadagi taomlarni o‘chiring yoki boshqasiga o‘tkazing';
  end if;
  update menu_categories set archived_at = now() where id = p_id;
end $$;
revoke execute on function public.archive_category(uuid) from public, anon;
grant execute on function public.archive_category(uuid) to authenticated;
