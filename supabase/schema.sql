-- Super Bears: начальная схема Supabase.
-- Это только подготовительная структура. Аккаунты, облачная синхронизация
-- и общий рейтинг не подключены к игре до реализации клиентской интеграции.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_length check (
    username is null or char_length(username) between 2 and 24
  )
);

create table if not exists public.player_stats (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  coins bigint not null default 0 check (coins >= 0),
  bears_saved bigint not null default 0 check (bears_saved >= 0),
  wins bigint not null default 0 check (wins >= 0),
  rebirths integer not null default 0 check (rebirths >= 0),
  updated_at timestamptz not null default now()
);

-- Автоматически создаём профиль и строку статистики при регистрации пользователя.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    nullif(left(coalesce(new.raw_user_meta_data ->> 'username', ''), 24), '')
  )
  on conflict (id) do nothing;

  insert into public.player_stats (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.player_stats enable row level security;

-- Публичны только игровые псевдонимы и агрегированные игровые показатели.
-- Email и данные auth.users в публичную выдачу не попадают.
drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Profiles are publicly readable"
  on public.profiles for select
  using (true);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Player stats are publicly readable" on public.player_stats;
create policy "Player stats are publicly readable"
  on public.player_stats for select
  using (true);

drop policy if exists "Users can insert their own stats" on public.player_stats;
create policy "Users can insert their own stats"
  on public.player_stats for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own stats" on public.player_stats;
create policy "Users can update their own stats"
  on public.player_stats for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Представление для будущего общего рейтинга.
-- Важно: RLS базовых таблиц остаётся включённой.
create or replace view public.leaderboard
with (security_invoker = true)
as
select
  p.id as user_id,
  p.username,
  s.coins,
  s.bears_saved,
  s.wins,
  s.rebirths,
  s.updated_at
from public.profiles p
join public.player_stats s on s.user_id = p.id;

grant select on public.leaderboard to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (username, avatar_url, updated_at) on public.profiles to authenticated;
grant select, insert, update on public.player_stats to authenticated;
