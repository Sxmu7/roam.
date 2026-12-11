-- ─────────────────────────────────────────────────────────────────────────────
-- roam. — travel groups (one per destination and month) and meetups.
-- Only travellers with a trip to that destination in that month can join.
-- Safe to run more than once.
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.groups (
  id             text primary key,                -- '<destination>:<yyyy-mm>', e.g. 'medellin:2027-01'
  destination_id text not null references public.destinations(id),
  month          date not null,                   -- first day of the month
  created_at     timestamptz not null default now(),
  check (id = destination_id || ':' || to_char(month, 'YYYY-MM'))
);

create table if not exists public.group_members (
  group_id   text not null references public.groups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (group_id, profile_id)
);

create table if not exists public.group_messages (
  id         uuid primary key default gen_random_uuid(),
  group_id   text not null references public.groups(id) on delete cascade,
  sender     uuid not null references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists group_messages_by_group on public.group_messages(group_id, created_at);

create table if not exists public.events (
  id         uuid primary key default gen_random_uuid(),
  group_id   text not null references public.groups(id) on delete cascade,
  host       uuid not null references public.profiles(id) on delete cascade,
  title      text not null check (char_length(title) between 2 and 80),
  date       date not null,
  time       text not null check (time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  place      text not null check (char_length(place) between 2 and 120),
  capacity   int not null default 8 check (capacity between 2 and 50),
  created_at timestamptz not null default now()
);

create table if not exists public.event_attendees (
  event_id   uuid not null references public.events(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (event_id, profile_id)
);

create or replace function public.is_group_member(g text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = g and profile_id = auth.uid());
$$;

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_messages enable row level security;
alter table public.events enable row level security;
alter table public.event_attendees enable row level security;

drop policy if exists "groups: members read" on public.groups;
create policy "groups: members read" on public.groups for select using (public.is_group_member(id));
drop policy if exists "group members: members read" on public.group_members;
create policy "group members: members read" on public.group_members for select using (public.is_group_member(group_id));
drop policy if exists "group members: leave" on public.group_members;
create policy "group members: leave" on public.group_members for delete using (profile_id = auth.uid());
drop policy if exists "group messages: members read" on public.group_messages;
create policy "group messages: members read" on public.group_messages for select using (public.is_group_member(group_id));
drop policy if exists "group messages: members write" on public.group_messages;
create policy "group messages: members write" on public.group_messages for insert
  with check (sender = auth.uid() and public.is_group_member(group_id));
drop policy if exists "events: members read" on public.events;
create policy "events: members read" on public.events for select using (public.is_group_member(group_id));
drop policy if exists "events: host delete" on public.events;
create policy "events: host delete" on public.events for delete using (host = auth.uid() or public.is_admin());
drop policy if exists "attendees: members read" on public.event_attendees;
create policy "attendees: members read" on public.event_attendees for select
  using (exists (select 1 from events e where e.id = event_id and public.is_group_member(e.group_id)));
drop policy if exists "attendees: leave" on public.event_attendees;
create policy "attendees: leave" on public.event_attendees for delete using (profile_id = auth.uid());

-- Join the group for a destination and month. Requires a planned stop there that touches that month.
create or replace function public.join_group(p_destination text, p_month date) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); m date := date_trunc('month', p_month)::date; gid text;
begin
  if me is null then raise exception 'not authenticated'; end if;
  if not exists (
    select 1 from trip_stops s where s.owner = me and s.destination_id = p_destination
      and (s.flexible or (s.arrival <= (m + interval '1 month - 1 day')::date and s.departure >= m))
  ) then raise exception 'no trip there'; end if;
  gid := p_destination || ':' || to_char(m, 'YYYY-MM');
  insert into groups(id, destination_id, month) values (gid, p_destination, m) on conflict (id) do nothing;
  insert into group_members(group_id, profile_id) values (gid, me) on conflict do nothing;
  return gid;
end $$;

create or replace function public.create_event(p_group text, p_title text, p_date date, p_time text, p_place text, p_capacity int)
returns uuid language plpgsql security definer set search_path = public as $$
declare id uuid;
begin
  if not is_group_member(p_group) then raise exception 'not a member'; end if;
  if p_date < current_date - 1 then raise exception 'date in the past'; end if;
  insert into events(group_id, host, title, date, time, place, capacity)
  values (p_group, auth.uid(), left(p_title, 80), p_date, p_time, left(p_place, 120), coalesce(p_capacity, 8))
  returning events.id into id;
  insert into event_attendees(event_id, profile_id) values (id, auth.uid());
  return id;
end $$;

-- Join a meetup if there is room. Serialised per event so the capacity can't be exceeded.
create or replace function public.join_event(p_event uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare e events%rowtype;
begin
  select * into e from events where id = p_event for update;
  if e.id is null or not is_group_member(e.group_id) then raise exception 'not allowed'; end if;
  if exists (select 1 from event_attendees where event_id = p_event and profile_id = auth.uid()) then return true; end if;
  if (select count(*) from event_attendees where event_id = p_event) >= e.capacity then return false; end if;
  insert into event_attendees(event_id, profile_id) values (p_event, auth.uid());
  return true;
end $$;

do $$
declare t text;
begin
  foreach t in array array['group_messages', 'event_attendees', 'events'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

grant execute on function public.is_group_member(text), public.join_group(text, date),
  public.create_event(text, text, date, text, text, int), public.join_event(uuid) to authenticated;

-- Public city pages: how many visible travellers have upcoming plans there.
-- Aggregate only, and rounded down to a bucket below 5 so nobody can be singled out.
create or replace function public.city_stats(p_destination text) returns table(upcoming int, groups int)
language sql stable security definer set search_path = public as $$
  select
    (select case when c < 5 then 0 else c end from (
      select count(distinct s.owner)::int as c from trip_stops s join profiles p on p.id = s.owner
      where s.destination_id = p_destination and p.profile_visible and not p.suspended and not p.is_demo
        and (s.flexible or s.departure >= current_date)) x),
    (select count(*)::int from groups g where g.destination_id = p_destination and g.month >= date_trunc('month', current_date)::date);
$$;
grant execute on function public.city_stats(text) to anon, authenticated;
