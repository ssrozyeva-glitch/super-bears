-- Super Bears: общий рейтинг
create table if not exists public.leaderboard (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 16),
  wins integer not null default 0 check (wins between 0 and 100000),
  bears integer not null default 0 check (bears between 0 and 1000000),
  coins bigint not null default 0 check (coins between 0 and 1000000000),
  updated_at timestamptz not null default now()
);

alter table public.leaderboard enable row level security;

drop policy if exists "read all" on public.leaderboard;
create policy "read all" on public.leaderboard
  for select using (true);

drop policy if exists "add own" on public.leaderboard;
create policy "add own" on public.leaderboard
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "change own" on public.leaderboard;
create policy "change own" on public.leaderboard
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.leaderboard from anon, authenticated;
grant select on public.leaderboard to anon, authenticated;
grant insert, update on public.leaderboard to authenticated;

-- Аккаунты: сохранение прогресса. Каждый видит и меняет только своё.
create table if not exists public.saves (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null check (pg_column_size(data) < 20000),
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;

drop policy if exists "own save" on public.saves;
create policy "own save" on public.saves
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.saves from anon, authenticated;
grant select, insert, update on public.saves to authenticated;

-- можно убрать свою старую строчку из рейтинга
drop policy if exists "remove own" on public.leaderboard;
create policy "remove own" on public.leaderboard
  for delete to authenticated using ((select auth.uid()) = user_id);
grant delete on public.leaderboard to authenticated;
