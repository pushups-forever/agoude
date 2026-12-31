-- 毎日の2回とは別に、1回だけ全員に送る通知。各利用者の現地時間で local_at の15分枠に送る
create table public.push_broadcasts (
  local_at timestamp primary key,
  default_times_only boolean not null default false -- true なら、時刻を自分で変えた人には送らない
);
alter table public.push_broadcasts enable row level security;
revoke all on public.push_broadcasts from anon, authenticated;
grant select on public.push_broadcasts to service_role;

create or replace function public.due_endpoints(p_at timestamptz, p_after text, p_limit int) returns setof text
language sql stable set search_path = '' as $$
  select s.endpoint from public.push_subscribers s
  where s.endpoint > p_after
    and ((extract(hour from p_at at time zone s.tz) * 60
        + floor(extract(minute from p_at at time zone s.tz) / 15) * 15)::smallint = any (s.times)
      or exists (
        select 1 from public.push_broadcasts b
        where p_at at time zone s.tz >= b.local_at
          and p_at at time zone s.tz < b.local_at + interval '15 minutes'
          and (not b.default_times_only or s.times = '{720,1200}')))
  order by s.endpoint limit p_limit
$$;
