-- Tables
create table employees (profile_id uuid primary key references profiles(id), phone text, hired_at date default current_date,
  commission_rate numeric(5,2) not null default 0 check (commission_rate between 0 and 100));
create table restaurant_tables (id uuid primary key default gen_random_uuid(), number int not null unique check (number > 0),
  seats int not null default 4 check (seats > 0), waiter_id uuid references profiles(id),
  status text not null default 'available' check (status in ('available','occupied','reserved','waiting_payment')));
create table menu_categories (id uuid primary key default gen_random_uuid(), name text not null unique, sort_order int not null default 0);
create table menu_items (id uuid primary key default gen_random_uuid(), category_id uuid not null references menu_categories(id),
  name text not null, description text not null default '', price numeric(14,2) not null check (price >= 0),
  image_path text, is_available boolean not null default true, archived_at timestamptz);
create table menu_availability_logs (id uuid primary key default gen_random_uuid(), item_id uuid not null references menu_items(id),
  changed_by uuid not null references profiles(id), reason text, unavailable_at timestamptz not null default now(), restored_at timestamptz);
create table orders (id uuid primary key default gen_random_uuid(), order_number bigint generated always as identity unique,
  table_id uuid not null references restaurant_tables(id), table_number int not null, waiter_id uuid not null references profiles(id),
  status text not null default 'new' check (status in ('new','preparing','ready','served','completed','cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','partially_paid','paid')),
  subtotal numeric(14,2) not null default 0, discount numeric(14,2) not null default 0 check (discount >= 0),
  total numeric(14,2) generated always as (subtotal - discount) stored, created_at timestamptz not null default now(), closed_at timestamptz);
create unique index one_active_order on orders(table_id) where status not in ('completed','cancelled');
create index on orders(waiter_id, created_at);
create index on orders(status);
create table order_items (id uuid primary key default gen_random_uuid(), order_id uuid not null references orders(id) on delete cascade,
  menu_item_id uuid not null references menu_items(id), name text not null, unit_price numeric(14,2) not null,
  quantity int not null check (quantity between 1 and 100), note text);
create index on order_items(order_id);
create table payments (id uuid primary key default gen_random_uuid(), order_id uuid not null references orders(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0), method text not null check (method in ('cash','card','click','payme','uzum','transfer','other')),
  received_by uuid not null references profiles(id), idempotency_key uuid not null unique, created_at timestamptz not null default now());
create index on payments(order_id);
create table waiter_commissions (id uuid primary key default gen_random_uuid(), order_id uuid unique references orders(id) on delete set null,
  order_number bigint not null, waiter_id uuid not null references profiles(id), base_amount numeric(14,2) not null,
  rate numeric(5,2) not null, amount numeric(14,2) not null, period_month date not null, created_at timestamptz not null default now());
create index on waiter_commissions(waiter_id, period_month);
create table salary_periods (id uuid primary key default gen_random_uuid(), waiter_id uuid not null references profiles(id), month date not null,
  amount_due numeric(14,2) not null default 0, amount_paid numeric(14,2) not null default 0 check (amount_paid between 0 and amount_due),
  status text generated always as (case when amount_paid = 0 then 'unpaid' when amount_paid < amount_due then 'partially_paid' else 'paid' end) stored,
  unique (waiter_id, month));
create table salary_payments (id uuid primary key default gen_random_uuid(), period_id uuid not null references salary_periods(id),
  amount numeric(14,2) not null check (amount > 0), paid_by uuid not null references profiles(id), paid_at timestamptz not null default now(),
  idempotency_key uuid not null unique);
create table daily_financial_summaries (day date primary key, revenue numeric(14,2) not null default 0,
  orders_count int not null default 0, commissions numeric(14,2) not null default 0);
create table audit_logs (id bigint generated always as identity primary key, actor_id uuid, action text not null,
  entity_id uuid, data jsonb, created_at timestamptz not null default now());

-- Helpers
create function require_role(variadic roles text[]) returns void language plpgsql security definer set search_path = public as $$
begin if not coalesce(my_role()::text = any(roles), false) then raise exception 'Ruxsat yo‘q'; end if; end $$;
create function log_action(a text, e uuid, d jsonb default null) returns void language sql security definer set search_path = public as $$
  insert into audit_logs(actor_id, action, entity_id, data) values (auth.uid(), a, e, d) $$;
create function lock_order(p_order uuid) returns orders language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  select * into o from orders where id = p_order for update;
  if o.id is null or o.status in ('completed','cancelled') then raise exception 'Faol buyurtma topilmadi'; end if;
  return o;
end $$;
create function add_items(p_order uuid, p_items jsonb) returns void language plpgsql security definer set search_path = public as $$
declare i record; m menu_items;
begin
  if coalesce(jsonb_array_length(p_items), 0) = 0 then raise exception 'Buyurtma bo‘sh'; end if;
  for i in select * from jsonb_to_recordset(p_items) as x(menu_item_id uuid, quantity int, note text) loop
    select * into m from menu_items where id = i.menu_item_id and is_available and archived_at is null for share;
    if m.id is null then raise exception 'Taom mavjud emas'; end if;
    insert into order_items(order_id, menu_item_id, name, unit_price, quantity, note) values (p_order, m.id, m.name, m.price, i.quantity, i.note);
  end loop;
  update orders set subtotal = (select sum(unit_price * quantity) from order_items where order_id = p_order),
    payment_status = case when payment_status = 'unpaid' then 'unpaid' else 'partially_paid' end where id = p_order;
end $$;

-- Actions
create function create_order(p_table uuid, p_items jsonb) returns uuid language plpgsql security definer set search_path = public as $$
declare t restaurant_tables; v_id uuid;
begin
  perform require_role('waiter','admin');
  select * into t from restaurant_tables where id = p_table for update;
  if t.id is null or t.status not in ('available','reserved') then raise exception 'Stol band'; end if;
  insert into orders(table_id, table_number, waiter_id) values (t.id, t.number, auth.uid()) returning id into v_id;
  perform add_items(v_id, p_items);
  update restaurant_tables set status = 'occupied', waiter_id = auth.uid() where id = t.id;
  return v_id;
end $$;
create function add_order_items(p_order uuid, p_items jsonb) returns void language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  perform require_role('waiter','admin');
  o := lock_order(p_order);
  if o.waiter_id <> auth.uid() and my_role() <> 'admin' then raise exception 'Bu sizning buyurtmangiz emas'; end if;
  perform add_items(p_order, p_items);
  update restaurant_tables set status = 'occupied' where id = o.table_id;
end $$;
-- p_status: preparing, ready, served, cancelled, or bill (customer asks to pay)
create function set_order_status(p_order uuid, p_status text) returns void language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  perform require_role('waiter','admin');
  o := lock_order(p_order);
  if o.waiter_id <> auth.uid() and my_role() <> 'admin' then raise exception 'Bu sizning buyurtmangiz emas'; end if;
  if p_status = 'bill' then
    update restaurant_tables set status = 'waiting_payment' where id = o.table_id;
  elsif p_status = 'cancelled' then
    if o.payment_status <> 'unpaid' or (o.status <> 'new' and my_role() <> 'admin') then raise exception 'Bekor qilib bo‘lmaydi'; end if;
    update orders set status = 'cancelled', closed_at = now() where id = o.id;
    update restaurant_tables set status = 'available', waiter_id = null where id = o.table_id;
    perform log_action('order_cancelled', o.id);
  elsif p_status in ('preparing','ready','served') then
    update orders set status = p_status where id = o.id;
  else raise exception 'Noto‘g‘ri holat';
  end if;
end $$;
create function set_discount(p_order uuid, p_discount numeric) returns void language plpgsql security definer set search_path = public as $$
declare o orders;
begin
  perform require_role('admin');
  o := lock_order(p_order);
  if o.payment_status <> 'unpaid' or p_discount < 0 or p_discount >= o.subtotal then raise exception 'Chegirma noto‘g‘ri'; end if;
  update orders set discount = p_discount where id = o.id;
  perform log_action('discount', o.id, jsonb_build_object('amount', p_discount));
end $$;
create function record_payment(p_order uuid, p_amount numeric, p_method text, p_key uuid) returns numeric
language plpgsql security definer set search_path = public as $$
declare o orders; v_left numeric; v_rate numeric; v_fee numeric;
  v_day date := (now() at time zone 'Asia/Tashkent')::date; v_month date;
begin
  perform require_role('cashier','admin');
  select total - coalesce((select sum(amount) from payments where order_id = p_order), 0) into v_left from orders where id = p_order for update;
  if exists (select 1 from payments where idempotency_key = p_key) then return v_left; end if;
  o := lock_order(p_order);
  select total - coalesce((select sum(amount) from payments where order_id = p_order), 0) into v_left from orders where id = p_order;
  if p_amount is null or p_amount <= 0 or p_amount > v_left then raise exception 'To‘lov summasi noto‘g‘ri'; end if;
  insert into payments(order_id, amount, method, received_by, idempotency_key) values (o.id, p_amount, p_method, auth.uid(), p_key);
  v_left := v_left - p_amount;
  if v_left > 0 then
    update orders set payment_status = 'partially_paid' where id = o.id;
    return v_left;
  end if;
  update orders set payment_status = 'paid', status = 'completed', closed_at = now() where id = o.id;
  update restaurant_tables set status = 'available', waiter_id = null where id = o.table_id;
  v_month := date_trunc('month', v_day)::date;
  v_rate := coalesce((select commission_rate from employees where profile_id = o.waiter_id), 0);
  v_fee := round(o.total * v_rate / 100, 2);
  insert into waiter_commissions(order_id, order_number, waiter_id, base_amount, rate, amount, period_month)
  values (o.id, o.order_number, o.waiter_id, o.total, v_rate, v_fee, v_month);
  insert into salary_periods as s (waiter_id, month, amount_due) values (o.waiter_id, v_month, v_fee)
  on conflict (waiter_id, month) do update set amount_due = s.amount_due + excluded.amount_due;
  insert into daily_financial_summaries as d values (v_day, o.total, 1, v_fee)
  on conflict (day) do update set revenue = d.revenue + excluded.revenue, orders_count = d.orders_count + 1, commissions = d.commissions + excluded.commissions;
  perform log_action('order_completed', o.id, jsonb_build_object('total', o.total));
  return 0;
end $$;
create function set_menu_availability(p_item uuid, p_available boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_role('waiter','admin');
  update menu_items set is_available = p_available where id = p_item and is_available <> p_available;
  if not found then return; end if;
  if p_available then update menu_availability_logs set restored_at = now() where item_id = p_item and restored_at is null;
  else insert into menu_availability_logs(item_id, changed_by, reason) values (p_item, auth.uid(), p_reason);
  end if;
  perform log_action('availability', p_item, jsonb_build_object('available', p_available));
end $$;
create function set_commission_rate(p_waiter uuid, p_rate numeric) returns void language plpgsql security definer set search_path = public as $$
begin
  perform require_role('admin','owner');
  if not exists (select 1 from profiles where id = p_waiter and role = 'waiter') then raise exception 'Ofitsiant topilmadi'; end if;
  insert into employees(profile_id, commission_rate) values (p_waiter, p_rate)
  on conflict (profile_id) do update set commission_rate = excluded.commission_rate;
  perform log_action('commission_rate', p_waiter, jsonb_build_object('rate', p_rate));
end $$;
create function pay_salary(p_period uuid, p_amount numeric, p_key uuid) returns void language plpgsql security definer set search_path = public as $$
declare s salary_periods;
begin
  perform require_role('admin','owner');
  select * into s from salary_periods where id = p_period for update;
  if exists (select 1 from salary_payments where idempotency_key = p_key) then return; end if;
  if s.id is null or p_amount is null or p_amount <= 0 or p_amount > s.amount_due - s.amount_paid then raise exception 'Summa noto‘g‘ri'; end if;
  insert into salary_payments(period_id, amount, paid_by, idempotency_key) values (s.id, p_amount, auth.uid(), p_key);
  update salary_periods set amount_paid = amount_paid + p_amount where id = s.id;
  perform log_action('salary_payment', s.id, jsonb_build_object('amount', p_amount));
end $$;
create function log_price_change() returns trigger language plpgsql security definer set search_path = public as $$
begin perform log_action('price_change', new.id, jsonb_build_object('old', old.price, 'new', new.price)); return new; end $$;
create trigger price_audit after update of price on menu_items for each row when (old.price <> new.price) execute function log_price_change();
create function purge_expired_history() returns void language sql security definer set search_path = public as $$
  delete from orders where closed_at < now() - interval '60 days'
    and ((status = 'completed' and payment_status = 'paid') or (status = 'cancelled' and payment_status = 'unpaid'));
  delete from daily_financial_summaries where day < current_date - 60;
$$;

-- Security: read through policies, write through the functions above
do $$ declare t text; begin
  foreach t in array array['employees','restaurant_tables','menu_categories','menu_items','menu_availability_logs','orders','order_items',
    'payments','waiter_commissions','salary_periods','salary_payments','daily_financial_summaries','audit_logs'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select on %I to authenticated', t);
  end loop;
end $$;
create policy r on restaurant_tables for select to authenticated using (my_role() is not null);
create policy r on menu_categories for select to authenticated using (my_role() is not null);
create policy r on menu_items for select to authenticated using (my_role() is not null);
grant insert, delete, update (name, sort_order) on menu_categories to authenticated;
grant insert, update (category_id, name, description, price, image_path, archived_at) on menu_items to authenticated;
grant insert, delete, update (number, seats, status) on restaurant_tables to authenticated;
create policy w on menu_categories for all to authenticated using (my_role() = 'admin') with check (my_role() = 'admin');
create policy w on menu_items for all to authenticated using (my_role() = 'admin') with check (my_role() = 'admin');
create policy w on restaurant_tables for all to authenticated using (my_role() = 'admin') with check (my_role() = 'admin');
create policy r on menu_availability_logs for select to authenticated using (my_role() in ('admin','waiter'));
create policy r on orders for select to authenticated using (
  my_role() in ('admin','owner')
  or (my_role() = 'waiter' and (waiter_id = auth.uid() or status not in ('completed','cancelled')))
  or (my_role() = 'cashier' and (closed_at is null or closed_at > now() - interval '1 day')));
create policy r on order_items for select to authenticated using (exists (select 1 from orders o where o.id = order_id));
create policy r on payments for select to authenticated using (my_role() <> 'waiter' and exists (select 1 from orders o where o.id = order_id));
create policy r on employees for select to authenticated using (my_role() in ('admin','owner') or (my_role() is not null and profile_id = auth.uid()));
create policy r on waiter_commissions for select to authenticated using (my_role() in ('admin','owner') or (my_role() = 'waiter' and waiter_id = auth.uid()));
create policy r on salary_periods for select to authenticated using (my_role() in ('admin','owner') or (my_role() = 'waiter' and waiter_id = auth.uid()));
create policy r on salary_payments for select to authenticated using (exists (select 1 from salary_periods s where s.id = period_id));
create policy r on daily_financial_summaries for select to authenticated using (my_role() in ('admin','owner'));
create policy r on audit_logs for select to authenticated using (my_role() in ('admin','owner'));

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function my_role(), create_order(uuid, jsonb), add_order_items(uuid, jsonb), set_order_status(uuid, text),
  set_discount(uuid, numeric), record_payment(uuid, numeric, text, uuid), set_menu_availability(uuid, boolean, text),
  set_commission_rate(uuid, numeric), pay_salary(uuid, numeric, uuid) to authenticated;
