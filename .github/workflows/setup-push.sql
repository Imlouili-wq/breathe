begin;
create unique index if not exists breathe_reminder_user_title on public.reminders(user_id,title);
create table if not exists public.breathe_deliveries (
 reminder_id uuid references public.reminders(id) on delete cascade,
 subscription_id uuid references public.push_subscriptions(id) on delete cascade,
 local_day date not null,
 primary key(reminder_id,subscription_id,local_day)
);
alter table public.breathe_deliveries enable row level security;
revoke all on public.breathe_deliveries from public,anon,authenticated;
create or replace function public.breathe_claim_due()
returns table(delivery_id text,subscription_id uuid,endpoint text,p256dh text,auth_key text)
language sql security definer set search_path='' as $$
 with due as (
 select r.id rid,s.id sid,(now() at time zone z.name)::date day
 from public.reminders r join public.push_subscriptions s on s.user_id=r.user_id
 join pg_catalog.pg_timezone_names z on z.name=r.timezone
 where r.enabled and s.enabled and extract(isodow from now() at time zone z.name)::int=any(r.days)
 and (now() at time zone z.name)::time >= r.reminder_time
 and (now() at time zone z.name)::time < r.reminder_time + interval '5 minutes'
 and not exists(select 1 from public.breathe_deliveries d where d.reminder_id=r.id and d.subscription_id=s.id and d.local_day=(now() at time zone z.name)::date)
 limit 20
 ), claimed as (
 insert into public.breathe_deliveries(reminder_id,subscription_id,local_day)
 select rid,sid,day from due on conflict do nothing returning *
 ) select c.reminder_id::text||':'||c.local_day::text,s.id,s.endpoint,s.p256dh,s.auth_key
 from claimed c join public.push_subscriptions s on s.id=c.subscription_id;
$$;
revoke all on function public.breathe_claim_due() from public,anon,authenticated;
grant execute on function public.breathe_claim_due() to service_role;
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('breathe-push-minute','* * * * *',$job$
 select net.http_post(url:='https://hcikjnijoslxwjtnpxiy.supabase.co/functions/v1/breathe-push',headers:=jsonb_build_object('Content-Type','application/json','x-breathe-cron-secret',(select decrypted_secret from vault.decrypted_secrets where name='breathe_push_cron_secret')),body:='{}'::jsonb,timeout_milliseconds:=120000);
$job$);
commit;
