# Architecture

## Tables (UUID keys, money numeric(14,2), timestamptz)
| Table | Key columns and rules |
|---|---|
| profiles | id = auth.users.id, username (unique), full_name, role (admin/waiter/owner), is_active |
| employees | profile_id (unique FK), phone, hired_at, commission_rate numeric(5,2) 0–100 |
| restaurant_tables | number (unique), seats, status (available/occupied/reserved/waiting_payment), waiter_id |
| menu_categories | name (unique), sort_order |
| menu_items | category_id, name, description, price >= 0, image_path, is_available, archived_at |
| menu_availability_logs | item_id, changed_by, reason, unavailable_at, restored_at |
| orders | order_number, table_id, table_number snapshot, waiter_id, status, payment_status, subtotal, discount, total, completed_at |
| order_items | order_id, menu_item_id, name and unit_price snapshots, quantity > 0, note |
| payments | order_id, amount > 0, method, received_by, idempotency_key (unique) |
| waiter_commissions | order_id (unique), order_number, waiter_id, base_amount, rate, amount, period_month |
| salary_periods (added) | waiter_id + month (unique), amount_due, amount_paid <= amount_due, status |
| salary_payments | period_id, amount > 0, paid_by, paid_at, idempotency_key (unique) |
| daily_financial_summaries | day (unique), revenue, orders_count, commissions |
| audit_logs | actor_id, action, entity, entity_id, old_data, new_data |

## Relationships
- profiles 1–1 employees. A waiter has many orders, commissions and salary periods.
- menu_categories 1–many menu_items 1–many availability logs.
- restaurant_tables 1–many orders; orders 1–many order_items and payments.
- A completed order creates one commission row, added to that waiter's salary period.
- salary_periods 1–many salary_payments.

## ON DELETE
- Order to items/payments: CASCADE (only the retention job deletes orders).
- Commission to order: SET NULL; the row keeps its own snapshots.
- Menu items, staff and tables with history: RESTRICT; archive or deactivate instead.

## Indexes and constraints
- One active order per table: UNIQUE (table_id) WHERE status NOT IN ('completed','cancelled').
- orders(waiter_id, created_at), orders(status), order_items(order_id), payments(created_at), waiter_commissions(waiter_id, period_month).

## Business logic (PostgreSQL functions, one transaction each)
- create_order / update_order_items: prices read from menu_items; unavailable items rejected.
- record_payment: locks the order, blocks overpayment and duplicates.
- complete_order: requires full payment; snapshots the rate, writes commission, summary and audit rows.
- set_menu_availability: the only way a waiter can change a menu item.
- set_commission_rate: admin or owner; affects future completions only.
- pay_salary: owner or admin; locks the period and blocks overpayment.
- purge_expired_history (daily pg_cron): deletes only paid completed orders, or unpaid cancelled ones, older than 60 days, plus summaries of that age. Commissions, salary records and audit logs stay.

## Security
- RLS on every table. Clients get no direct writes to financial tables; the functions check the role.
- Waiters read their own orders, commissions and salary, plus the table/menu data they need.
- Accounts are created by an admin-only Edge Function, which alone holds the service role key.
- Username login maps `ali` to `ali@rms.local`, so there is no public username lookup.

## Assumptions to confirm
1. Commission is calculated on the total after discount.
2. Only admins apply discounts.
3. The assigned waiter or an admin records customer payments.
4. Days and months follow Asia/Tashkent time.

## Phases
2 Auth, 3 Layout, 4 Database and RLS, 5 Admin, 6 Waiter, 7 Owner, 8 Realtime, 9 Testing.
Folder structure: as in your brief, plus docs/.
