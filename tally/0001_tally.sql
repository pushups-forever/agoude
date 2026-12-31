-- 日ごとの人数と回数。誰の記録かわかるもの（名前・ID・端末の情報）は受け取らず、足し算した数だけを持つ
create table public.tally_daily (
  day date not null, -- 利用者の現地の日付
  app text not null check (app in ('all', 'pushup', 'situp', 'squat', 'plank', 'stretch')), -- all = どれか1つでもやった人
  people int not null default 0,
  amount bigint not null default 0, -- 回数。plank と stretch は秒数。all では使わない
  primary key (day, app)
);
-- 1行だけ。見るための合言葉のハッシュ（sha256）。値は手で入れる
create table public.tally_config (
  id boolean primary key default true check (id),
  key_hash bytea not null
);
-- ポリシーなしのRLS = 下の2つの関数以外からは読み書きできない
alter table public.tally_daily enable row level security;
alter table public.tally_config enable row level security;
revoke all on public.tally_daily, public.tally_config from public, anon, authenticated;

-- アプリから足す。p_first = 今日はじめて（どれかのアプリで）、p_first_app = このアプリで今日はじめて
create function public.tally_add(p_day date, p_app text, p_amount int, p_first boolean, p_first_app boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare today date := (now() at time zone 'UTC')::date;
begin
  if p_app is null or p_app not in ('pushup', 'situp', 'squat', 'plank', 'stretch')
    or p_amount is null or p_amount not between 1 and 5000
    or p_day is null or p_day not between today - 2 and today + 1 then
    raise exception 'bad input' using errcode = '22023';
  end if;
  insert into public.tally_daily as t (day, app, people, amount)
  values (p_day, p_app, coalesce(p_first_app, false)::int, p_amount)
  on conflict (day, app) do update set people = t.people + excluded.people, amount = t.amount + excluded.amount;
  if p_first then
    insert into public.tally_daily as t (day, app, people) values (p_day, 'all', 1)
    on conflict (day, app) do update set people = t.people + 1;
  end if;
end $$;

-- 合言葉が合うときだけ、直近30日ぶんを返す
create function public.tally_read(p_key text) returns table (day date, app text, people int, amount bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.tally_config c where c.key_hash = sha256(convert_to(p_key, 'UTF8'))) then
    raise exception 'wrong key' using errcode = '42501';
  end if;
  return query select t.day, t.app, t.people, t.amount from public.tally_daily t
    where t.day > (now() at time zone 'UTC')::date - 31 order by t.day desc, t.app;
end $$;

revoke execute on function public.tally_add(date, text, int, boolean, boolean) from public, authenticated;
revoke execute on function public.tally_read(text) from public, authenticated;
grant execute on function public.tally_add(date, text, int, boolean, boolean) to anon;
grant execute on function public.tally_read(text) to anon;
