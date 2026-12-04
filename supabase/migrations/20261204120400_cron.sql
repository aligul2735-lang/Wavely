-- Wavely: zamanlanmış işler (Supabase'de pg_cron eklentisi Dashboard > Database > Extensions'tan açılır)
create extension if not exists pg_cron;

-- Yanıtlanmayan talepleri 5 dakikada bir düşür
select cron.schedule('expire-stale-bookings', '*/5 * * * *', $$select public.expire_stale_bookings()$$);
