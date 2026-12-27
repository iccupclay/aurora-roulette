-- Aurora Roulette: virtual credits only. Run in Supabase SQL Editor.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  balance bigint not null default 100000 check (balance >= 0),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.roulette_rounds (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  bet bigint not null check (bet > 0),
  result_number integer not null check (result_number between 0 and 36),
  color text not null check (color in ('green','red','black')),
  net_change bigint not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.roulette_rounds enable row level security;

drop policy if exists "Read own profile" on public.profiles;
create policy "Read own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "Read own rounds" on public.roulette_rounds;
create policy "Read own rounds" on public.roulette_rounds
  for select to authenticated using (auth.uid() = user_id);

create or replace function public.create_profile_for_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen_name text;
begin
  chosen_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'username', ''),
    'player_' || substr(new.id::text, 1, 8)
  );
  insert into public.profiles (id, username, balance)
  values (new.id, chosen_name, 100000)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_user();

create or replace function public.play_roulette(p_bet bigint)
returns table(result_number integer, color text, net_change bigint, new_balance bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_balance bigint;
  v_number integer;
  v_color text;
  v_change bigint;
begin
  v_user := auth.uid();
  if v_user is null then
    raise exception 'Please sign in first';
  end if;
  if p_bet is null or p_bet < 1 then
    raise exception 'Bet must be at least 1 credit';
  end if;

  select p.balance into v_balance
  from public.profiles p
  where p.id = v_user
  for update;

  if not found then
    raise exception 'Player profile not found';
  end if;
  if p_bet > v_balance then
    raise exception 'Not enough virtual credits';
  end if;

  v_number := floor(random() * 37)::integer;
  if v_number = 0 then
    v_color := 'green';
  elsif v_number in (1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36) then
    v_color := 'red';
  else
    v_color := 'black';
  end if;

  -- European single-zero roulette: 0 pays 35:1; even-money colors pay 1:1.
  if v_number = 0 then
    v_change := -p_bet;
  elsif v_color = 'red' then
    v_change := p_bet;
  else
    v_change := -p_bet;
  end if;

  update public.profiles p
  set balance = p.balance + v_change
  where p.id = v_user
  returning p.balance into new_balance;

  insert into public.roulette_rounds(user_id, bet, result_number, color, net_change)
  values (v_user, p_bet, v_number, v_color, v_change);

  result_number := v_number;
  color := v_color;
  net_change := v_change;
  return next;
end;
$$;

revoke all on function public.play_roulette(bigint) from public;
grant execute on function public.play_roulette(bigint) to authenticated;
grant select on public.profiles, public.roulette_rounds to authenticated;
