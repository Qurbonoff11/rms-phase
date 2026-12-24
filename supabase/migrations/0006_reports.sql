-- security invoker: row level security still applies to the caller
create function report_waiters(p_month date) returns table (waiter_id uuid, name text, rate numeric, orders_count bigint,
  sales numeric, period_id uuid, amount_due numeric, amount_paid numeric, status text)
language sql stable security invoker set search_path = public as $$
  select p.id, coalesce(nullif(p.full_name, ''), p.username), coalesce(e.commission_rate, 0),
    count(c.id), coalesce(sum(c.base_amount), 0), s.id, coalesce(s.amount_due, 0), coalesce(s.amount_paid, 0), coalesce(s.status, 'unpaid')
  from profiles p
  left join employees e on e.profile_id = p.id
  left join salary_periods s on s.waiter_id = p.id and s.month = p_month
  left join waiter_commissions c on c.waiter_id = p.id and c.period_month = p_month
  where p.role = 'waiter'
  group by p.id, e.commission_rate, s.id
  order by 5 desc
$$;
create function report_best_sellers(p_from date) returns table (name text, quantity bigint, total numeric)
language sql stable security invoker set search_path = public as $$
  select i.name, sum(i.quantity), sum(i.quantity * i.unit_price)
  from order_items i join orders o on o.id = i.order_id
  where o.status = 'completed' and (o.closed_at at time zone 'Asia/Tashkent')::date >= p_from
  group by i.name order by 2 desc limit 5
$$;
revoke execute on function report_waiters(date), report_best_sellers(date) from public, anon;
grant execute on function report_waiters(date), report_best_sellers(date) to authenticated;
