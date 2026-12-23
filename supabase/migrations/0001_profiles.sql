create type public.app_role as enum ('admin', 'waiter', 'owner');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  username text not null unique,
  full_name text not null default '',
  role public.app_role not null default 'waiter',
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

-- Every new account starts inactive; the role is never taken from client data.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username)
  values (new.id, split_part(new.email, '@', 1));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create function public.my_role() returns public.app_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

create policy "read own or staff as manager" on public.profiles
for select to authenticated
using (id = auth.uid() or public.my_role() in ('admin', 'owner'));
