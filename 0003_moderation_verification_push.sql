-- ─────────────────────────────────────────────────────────────────────────────
-- roam. — moderation, selfie verification, push subscriptions and invites.
-- Safe to run more than once.
--
-- Make yourself an admin (once, in the SQL editor), with your login e-mail:
--   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Admins ──────────────────────────────────────────────────────────────────
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
drop policy if exists "admins: read self" on public.admins;
create policy "admins: read self" on public.admins for select using (user_id = auth.uid());

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- ── Profile flags only admins may change ───────────────────────────────────
alter table public.profiles add column if not exists suspended boolean not null default false;
alter table public.profiles add column if not exists invited_by uuid references public.profiles(id) on delete set null;
alter table public.profiles add column if not exists invite_code text unique;

-- Deliberately NOT security definer: current_user must be the caller's role here.
create or replace function public.protect_profile_flags() returns trigger
language plpgsql set search_path = public, extensions as $$
begin
  -- Only direct writes by app users are restricted; the SQL editor, the seed and
  -- security-definer functions (claim_invite, admin RPCs) run as the table owner.
  if current_user in ('authenticated', 'anon') and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.verified := false; new.suspended := false; new.invited_by := null;
    else
      new.verified := old.verified; new.suspended := old.suspended; new.invited_by := old.invited_by;
      new.invite_code := old.invite_code;
    end if;
  end if;
  if new.invite_code is null then
    new.invite_code := lower(substr(translate(encode(gen_random_bytes(6), 'base64'), '/+', 'xz'), 1, 8));
  end if;
  return new;
end $$;
drop trigger if exists profiles_protect_flags on public.profiles;
create trigger profiles_protect_flags before insert or update on public.profiles
  for each row execute function public.protect_profile_flags();

-- Suspended profiles disappear for everyone else.
drop policy if exists "profiles: read visible" on public.profiles;
create policy "profiles: read visible" on public.profiles for select using (
  id = auth.uid()
  or public.is_admin()
  or (profile_visible and not suspended and not public.is_blocked_between(auth.uid(), id))
);

-- ── Reports: status and admin review ───────────────────────────────────────
alter table public.reports add column if not exists status text not null default 'open'
  check (status in ('open', 'dismissed', 'actioned'));
alter table public.reports add column if not exists reviewed_at timestamptz;

drop policy if exists "reports: admin read" on public.reports;
create policy "reports: admin read" on public.reports for select using (public.is_admin());

create or replace function public.admin_reports()
returns table(id uuid, reported uuid, reported_name text, reporter_name text, reason text, details text,
              status text, created_at timestamptz, reports_against bigint, suspended boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  return query
    select r.id, r.reported, pd.name, pr.name, r.reason, r.details, r.status, r.created_at,
           (select count(*) from reports x where x.reported = r.reported), pd.suspended
    from reports r join profiles pd on pd.id = r.reported join profiles pr on pr.id = r.reporter
    order by (r.status = 'open') desc, r.created_at desc
    limit 500;
end $$;

-- p_action: 'dismiss' | 'suspend' | 'unsuspend'
create or replace function public.admin_resolve_report(p_report uuid, p_action text) returns void
language plpgsql security definer set search_path = public as $$
declare target uuid;
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  select reported into target from reports where id = p_report;
  if target is null then raise exception 'not found'; end if;
  if p_action = 'dismiss' then
    update reports set status = 'dismissed', reviewed_at = now() where id = p_report;
  elsif p_action = 'suspend' then
    update profiles set suspended = true where id = target;
    update reports set status = 'actioned', reviewed_at = now() where reported = target and status = 'open';
  elsif p_action = 'unsuspend' then
    update profiles set suspended = false where id = target;
  else
    raise exception 'invalid action';
  end if;
end $$;

-- ── Selfie verification ────────────────────────────────────────────────────
create table if not exists public.verification_requests (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  image_path  text not null,
  gesture     text not null check (gesture in ('thumbsUp', 'peace', 'wave', 'pointUp')),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at  timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index if not exists verification_one_pending on public.verification_requests(profile_id) where status = 'pending';
alter table public.verification_requests enable row level security;
drop policy if exists "verification: own read" on public.verification_requests;
create policy "verification: own read" on public.verification_requests for select using (profile_id = auth.uid() or public.is_admin());
drop policy if exists "verification: own create" on public.verification_requests;
create policy "verification: own create" on public.verification_requests for insert
  with check (profile_id = auth.uid() and status = 'pending' and (storage.foldername(image_path))[1] = auth.uid()::text);

create or replace function public.admin_review_verification(p_request uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare target uuid;
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  update verification_requests set status = case when p_approve then 'approved' else 'rejected' end, reviewed_at = now()
    where id = p_request and status = 'pending' returning profile_id into target;
  if target is null then raise exception 'not found'; end if;
  update profiles set verified = p_approve where id = target;
end $$;

-- Selfies are private: only the owner uploads, only admins can look at them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('verifications', 'verifications', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists "verifications: upload own" on storage.objects;
create policy "verifications: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'verifications' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "verifications: admin read" on storage.objects;
create policy "verifications: admin read" on storage.objects for select to authenticated
  using (bucket_id = 'verifications' and public.is_admin());
-- The admin screen deletes the selfie right after the decision (privacy policy: max. 30 days).
drop policy if exists "verifications: admin delete" on storage.objects;
create policy "verifications: admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'verifications' and public.is_admin());

-- ── Web push subscriptions ─────────────────────────────────────────────────
create table if not exists public.push_subscriptions (
  endpoint   text primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  locale     text,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "push: own" on public.push_subscriptions;
create policy "push: own" on public.push_subscriptions for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- ── Invites ────────────────────────────────────────────────────────────────
-- Called once after sign-up with the code from the invite link. Never overwrites an existing inviter.
create or replace function public.claim_invite(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare inviter uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select id into inviter from profiles where invite_code = lower(p_code);
  if inviter is null or inviter = auth.uid() then return false; end if;
  update profiles set invited_by = inviter where id = auth.uid() and invited_by is null;
  return found;
end $$;

create or replace function public.my_invites() returns table(invite_code text, joined bigint)
language sql stable security definer set search_path = public as $$
  select p.invite_code, (select count(*) from profiles x where x.invited_by = p.id)
  from profiles p where p.id = auth.uid();
$$;

-- Existing profiles get a code too.
update public.profiles set name = name where invite_code is null;

revoke all on function public.admin_reports(), public.admin_resolve_report(uuid, text),
  public.admin_review_verification(uuid, boolean) from public;
grant execute on function public.is_admin(), public.admin_reports(), public.admin_resolve_report(uuid, text),
  public.admin_review_verification(uuid, boolean), public.claim_invite(text), public.my_invites() to authenticated;
