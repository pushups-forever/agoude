-- 通知の時刻を1人ずつ持つ（現地時間0時からの分。15分きざみ）
alter table public.push_subscribers add column times smallint[] not null default '{720,1200}'
  check (cardinality(times) between 1 and 2 and 0 <= all (times) and 1440 > all (times));

-- p_times が null なら、いまの設定（新規なら12時と20時）のまま。0001 の save_subscriber の後継
create function public.save_subscription(p_endpoint text, p_tz text, p_times smallint[]) returns void
language plpgsql set search_path = '' as $$
begin
  perform now() at time zone p_tz; -- 知らない時間帯ならここでエラー
  insert into public.push_subscribers as s (endpoint, tz, times)
  values (p_endpoint, p_tz, coalesce(p_times, '{720,1200}'))
  on conflict (endpoint) do update
    set tz = excluded.tz, times = coalesce(p_times, s.times), updated_at = now();
end $$;
revoke execute on function public.save_subscription(text, text, smallint[]) from public, anon, authenticated;
grant execute on function public.save_subscription(text, text, smallint[]) to service_role;

-- いまの15分枠に時刻を設定している宛先
create or replace function public.due_endpoints(p_at timestamptz, p_after text, p_limit int) returns setof text
language sql stable set search_path = '' as $$
  select s.endpoint from public.push_subscribers s
  where (extract(hour from p_at at time zone s.tz) * 60
       + floor(extract(minute from p_at at time zone s.tz) / 15) * 15)::smallint = any (s.times)
    and s.endpoint > p_after
  order by s.endpoint limit p_limit
$$;

-- 同じ名前なので、毎時0分の予定が15分ごとに置き換わる
select cron.schedule('push-hourly', '*/15 * * * *', $$
  select net.http_post(url := function_url, body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', cron_secret))
  from public.push_config
$$);
