create extension if not exists pg_cron;
create extension if not exists pg_net;

create table public.push_subscribers (
  endpoint text primary key check (length(endpoint) <= 2000),
  tz text not null,
  updated_at timestamptz not null default now()
);
-- 1行だけ。値は手で入れる
create table public.push_config (
  id boolean primary key default true check (id),
  vapid_public text not null,
  vapid_private text not null,
  cron_secret text not null,
  function_url text not null
);
-- ポリシーなしのRLS = Edge Function（service role）以外からは読み書きできない
alter table public.push_subscribers enable row level security;
alter table public.push_config enable row level security;
revoke all on public.push_subscribers, public.push_config from anon, authenticated;
grant select, insert, update, delete on public.push_subscribers to service_role;
grant select on public.push_config to service_role;

create function public.save_subscriber(p_endpoint text, p_tz text) returns void
language plpgsql set search_path = '' as $$
begin
  perform now() at time zone p_tz; -- 知らない時間帯ならここでエラー
  insert into public.push_subscribers (endpoint, tz) values (p_endpoint, p_tz)
  on conflict (endpoint) do update set tz = excluded.tz, updated_at = now();
end $$;

-- いま現地が12時台か20時台の宛先。p_after より後ろを順番に返す
create function public.due_endpoints(p_at timestamptz, p_after text, p_limit int) returns setof text
language sql stable set search_path = '' as $$
  select s.endpoint from public.push_subscribers s
  where extract(hour from p_at at time zone s.tz) in (12, 20) and s.endpoint > p_after
  order by s.endpoint limit p_limit
$$;

revoke execute on function public.save_subscriber(text, text) from public, anon, authenticated;
revoke execute on function public.due_endpoints(timestamptz, text, int) from public, anon, authenticated;
grant execute on function public.save_subscriber(text, text) to service_role;
grant execute on function public.due_endpoints(timestamptz, text, int) to service_role;

-- 毎時0分に送信を起動
select cron.schedule('push-hourly', '0 * * * *', $$
  select net.http_post(url := function_url, body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', cron_secret))
  from public.push_config
$$);
