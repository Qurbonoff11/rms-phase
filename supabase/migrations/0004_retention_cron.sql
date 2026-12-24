create extension if not exists pg_cron;
-- 21:00 UTC = 02:00 in Tashkent
select cron.schedule('purge-history', '0 21 * * *', 'select public.purge_expired_history()');
