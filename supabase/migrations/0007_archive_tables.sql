alter table public.restaurant_tables add column archived_at timestamptz;
-- An archived table must stay free, so no order can be opened on it.
alter table public.restaurant_tables add constraint archived_is_free check (archived_at is null or status = 'available');
-- Lets a new table reuse an archived table's number.
alter table public.restaurant_tables drop constraint restaurant_tables_number_key;
create unique index active_table_number on public.restaurant_tables(number) where archived_at is null;
grant update (archived_at) on public.restaurant_tables to authenticated;
