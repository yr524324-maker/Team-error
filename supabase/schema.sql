-- ===========================================================================
-- ERRORHERE — Supabase schema: login, security code, roles, guild data
-- ---------------------------------------------------------------------------
-- SETUP (one time):
--   1. Create a free project at https://supabase.com
--   2. EDIT the two values marked >>> EDIT <<< below:
--        admin_email  = YOUR email (you become the Leader automatically)
--        initial code = the first security code you will give guild members
--   3. Supabase dashboard -> SQL Editor -> New query -> paste this file -> Run
--   4. Authentication -> Providers: enable Email, and Google
--      (Google needs a Google Cloud OAuth client; Supabase shows the
--       callback URL to paste into Google Cloud Console)
--   5. Authentication -> URL Configuration:
--        Site URL:      https://errorhere.vercel.app
--        Redirect URLs: https://errorhere.vercel.app/**
--   6. Vercel -> errorhere project -> Settings -> Environment Variables:
--        VITE_SUPABASE_URL       = Project URL (Settings -> API)
--        VITE_SUPABASE_ANON_KEY  = publishable / anon key (never service_role)
--      Then redeploy. The login popup + security code gate switch on.
--
-- HOW ACCESS WORKS:
--   * Visitor signs in with Google or email.
--   * Then they must enter the guild security code (checked here on the
--     server, stored only as a bcrypt hash) to become an approved member.
--   * The Leader can change the code anytime in the site's
--     "Access & Security" panel, approve/revoke people, and set roles:
--     leader (everything), officer (manage inbox/board), member
--     (view-only: enter with the code and see, cannot change anything).
--   * Row Level Security below enforces all of this in the database, so
--     bypassing the website UI does not bypass the rules.
-- ===========================================================================

create extension if not exists pgcrypto;

-- Guild data tables ----------------------------------------------------------
create table if not exists public.members (
  id        text primary key,
  ign       text not null,
  uid       text not null unique,
  role      text not null default 'Member' check (role in ('Leader', 'Acting Guild Leader', 'Officer', 'Member')),
  join_date date not null default current_date,
  status    text not null default 'Active' check (status in ('Active', 'Inactive')),
  rank      text not null default 'Diamond I',
  kd        numeric not null default 0
);

create table if not exists public.tickets (
  id           text primary key,
  type         text not null check (type in ('problem', 'wishlist')),
  title        text not null,
  category     text not null,
  urgency      text not null default 'Medium' check (urgency in ('Low', 'Medium', 'High')),
  description  text not null,
  author_id    text not null,
  author_email text,
  anonymous    boolean not null default false,
  status       text not null default 'Pending'
               check (status in ('Pending', 'In Review', 'Resolved', 'Approved')),
  leader_reply text not null default '',
  upvotes      integer not null default 0,
  voted_by     jsonb not null default '[]'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.announcements (
  id         text primary key,
  title      text not null,
  body       text not null,
  author     text not null,
  pinned     boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.polls (
  id         text primary key,
  question   text not null,
  options    jsonb not null default '[]'::jsonb,
  voted_by   jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- People, roles and the security code ---------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  ign        text not null default '',
  role       text not null default 'member' check (role in ('leader', 'acting', 'officer', 'member')),
  approved   boolean not null default false,
  roster_id  text,
  created_at timestamptz not null default now()
);

create table if not exists public.guild_settings (
  id                 integer primary key check (id = 1),
  admin_email        text not null,
  security_code_hash text not null,
  updated_at         timestamptz not null default now()
);

-- >>> EDIT THESE TWO VALUES BEFORE RUNNING <<<
insert into public.guild_settings (id, admin_email, security_code_hash)
values (
  1,
  'your-email@example.com',                       -- <<< your Leader email
  crypt('CHANGE-THIS-CODE', gen_salt('bf'))       -- <<< first security code
)
on conflict (id) do nothing;

-- Helper checks (security definer so RLS policies can use them) --------------
create or replace function public.my_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and approved;
$$;

create or replace function public.is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and approved);
$$;

create or replace function public.is_leader()
returns boolean language sql stable security definer set search_path = public as $$
  select public.my_role() = 'leader';
$$;

-- Name kept for compatibility: Leader + Acting Guild Leader can reply/manage.
-- Officer is premium + personal theme only and cannot change guild data.
create or replace function public.is_officer_or_leader()
returns boolean language sql stable security definer set search_path = public as $$
  select public.my_role() in ('leader', 'acting');
$$;

-- Enter the guild with the security code -------------------------------------
create or replace function public.claim_access(p_code text, p_ign text default '')
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_email text;
  v_settings public.guild_settings%rowtype;
  v_profile public.profiles%rowtype;
begin
  select email into v_email from auth.users where id = auth.uid();
  if v_email is null then
    raise exception 'Please sign in first';
  end if;
  select * into v_settings from public.guild_settings where id = 1;

  if lower(v_email) = lower(v_settings.admin_email) then
    -- The Leader: approved automatically with the leader role.
    insert into public.profiles (id, email, ign, role, approved)
    values (auth.uid(), v_email, coalesce(nullif(p_ign, ''), 'Leader'), 'leader', true)
    on conflict (id) do update
      set role = 'leader', approved = true,
          ign = case when coalesce(public.profiles.ign,'') <> '' then public.profiles.ign else excluded.ign end
    returning * into v_profile;
  elsif crypt(p_code, v_settings.security_code_hash) = v_settings.security_code_hash then
    -- Correct security code: approved as member (keeps an existing role).
    insert into public.profiles (id, email, ign, role, approved)
    values (auth.uid(), v_email, coalesce(p_ign, ''), 'member', true)
    on conflict (id) do update
      set approved = true,
          ign = case when coalesce(public.profiles.ign,'') <> '' then public.profiles.ign else excluded.ign end
    returning * into v_profile;
  else
    raise exception 'Wrong security code. Ask the Leader for the correct code.';
  end if;

  return to_jsonb(v_profile);
end;
$$;

-- Leader changes the security code (old code stops working immediately) ------
create or replace function public.set_security_code(p_new_code text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_leader() then
    raise exception 'Only the Leader can change the security code';
  end if;
  if length(trim(p_new_code)) < 6 then
    raise exception 'Security code must be at least 6 characters';
  end if;
  update public.guild_settings
     set security_code_hash = crypt(trim(p_new_code), gen_salt('bf')),
         updated_at = now()
   where id = 1;
end;
$$;


-- Name + UID popup: approved person joins the guild member list -------------
alter table public.profiles add column if not exists roster_id text;

create or replace function public.join_roster(p_ign text, p_uid text, p_rank text default 'Heroic')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_profile public.profiles%rowtype;
  v_member public.members%rowtype;
  v_role text;
begin
  select * into v_profile from public.profiles where id = auth.uid() and approved;
  if not found then
    raise exception 'Enter the guild security code first';
  end if;
  if length(trim(p_ign)) < 2 then
    raise exception 'Enter your in-game name';
  end if;
  if trim(p_uid) !~ '^[0-9]{5,15}$' then
    raise exception 'UID must be 5 to 15 digits';
  end if;

  -- Existing saved IGN is never overwritten by login/claim/join forms.
  if coalesce(v_profile.ign,'') <> '' then
    p_ign := v_profile.ign;
  end if;

  v_role := case v_profile.role
              when 'leader' then 'Leader'
              when 'acting' then 'Acting Guild Leader'
              when 'officer' then 'Officer'
              else 'Member'
            end;

  if v_profile.roster_id is not null then
    update public.members
       set ign = trim(p_ign), uid = trim(p_uid), rank = p_rank
     where id = v_profile.roster_id
     returning * into v_member;
  else
    select * into v_member from public.members where uid = trim(p_uid);
    if found then
      if v_member.role = 'Leader' and v_profile.role <> 'leader' then
        raise exception 'This UID is already in the member list. Ask the Leader.';
      end if;
      if exists (select 1 from public.profiles
                  where roster_id = v_member.id and id <> auth.uid()) then
        raise exception 'This UID is already linked to another account. Ask the Leader.';
      end if;
      update public.members set ign = trim(p_ign), rank = p_rank where id = v_member.id
      returning * into v_member;
    else
      insert into public.members (id, ign, uid, role, rank)
      values ('u' || substr(auth.uid()::text, 1, 8), trim(p_ign), trim(p_uid), v_role, p_rank)
      returning * into v_member;
    end if;
  end if;

  update public.profiles
     set ign = trim(p_ign), roster_id = v_member.id
   where id = auth.uid()
   returning * into v_profile;

  return to_jsonb(v_profile);
end;
$$;

-- Table privileges for signed-in users (RLS below restricts the rows).
-- guild_settings intentionally gets none: only the functions above touch it.
grant select, insert, update, delete
  on public.members, public.tickets, public.announcements, public.polls, public.profiles
  to authenticated;

-- Row Level Security -----------------------------------------------------------
alter table public.members        enable row level security;
alter table public.tickets        enable row level security;
alter table public.announcements  enable row level security;
alter table public.polls          enable row level security;
alter table public.profiles       enable row level security;
alter table public.guild_settings enable row level security;
-- guild_settings gets NO policies: the code hash is only reachable through
-- the claim_access / set_security_code functions above.

drop policy if exists "profiles read own or leader"   on public.profiles;
drop policy if exists "profiles insert own pending"  on public.profiles;
drop policy if exists "profiles leader manages"      on public.profiles;
create policy "profiles read own or leader" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_leader());
create policy "profiles insert own pending" on public.profiles
  for insert to authenticated
  with check (id = auth.uid() and approved = false and role = 'member');
create policy "profiles leader manages" on public.profiles
  for update to authenticated using (public.is_leader()) with check (public.is_leader());

drop policy if exists "members read approved"   on public.members;
drop policy if exists "members leader writes"   on public.members;
create policy "members read approved" on public.members
  for select to authenticated using (public.is_approved());
create policy "members leader writes" on public.members
  for all to authenticated
  using (public.is_officer_or_leader()) with check (public.is_officer_or_leader());

drop policy if exists "tickets read approved"    on public.tickets;
drop policy if exists "tickets insert approved"  on public.tickets;
drop policy if exists "tickets update approved"  on public.tickets;
drop policy if exists "tickets delete owner leader" on public.tickets;
create policy "tickets read approved" on public.tickets
  for select to authenticated using (public.is_approved());
-- Approved members can raise their own problem (author must be themselves);
-- the guard trigger below stops them changing status / leader reply.
create policy "tickets insert approved" on public.tickets
  for insert to authenticated
  with check (public.is_approved() and author_email = (select email from auth.users where id = auth.uid()));
create policy "tickets update approved" on public.tickets
  for update to authenticated
  using (public.is_approved()) with check (public.is_approved());
create policy "tickets delete owner leader" on public.tickets
  for delete to authenticated
  using (public.is_officer_or_leader() or author_email = (select email from auth.users where id = auth.uid()));

drop policy if exists "announcements read approved"    on public.announcements;
drop policy if exists "announcements officer writes"   on public.announcements;
create policy "announcements read approved" on public.announcements
  for select to authenticated using (public.is_approved());
create policy "announcements officer writes" on public.announcements
  for all to authenticated
  using (public.is_officer_or_leader()) with check (public.is_officer_or_leader());

drop policy if exists "polls read approved"   on public.polls;
drop policy if exists "polls leader creates"  on public.polls;
drop policy if exists "polls vote approved"   on public.polls;
drop policy if exists "polls leader deletes"  on public.polls;
create policy "polls read approved" on public.polls
  for select to authenticated using (public.is_approved());
create policy "polls leader creates" on public.polls
  for insert to authenticated with check (public.is_officer_or_leader());
create policy "polls vote approved" on public.polls
  for update to authenticated
  using (public.is_officer_or_leader()) with check (public.is_officer_or_leader());
create policy "polls leader deletes" on public.polls
  for delete to authenticated using (public.is_officer_or_leader());

-- Column-level guards: members cannot fake a Leader reply / status, and
-- non-owners can only upvote a ticket or vote in a poll.
create or replace function public.guard_ticket_update()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  v_email text;
  v_upvotes integer := new.upvotes;
  v_voted_by jsonb := new.voted_by;
begin
  if public.is_officer_or_leader() then
    return new;
  end if;
  select email into v_email from auth.users where id = auth.uid();
  if old.author_email is distinct from v_email then
    new := old;
    new.upvotes := v_upvotes;
    new.voted_by := v_voted_by;
    return new;
  end if;
  new.status := old.status;
  new.leader_reply := old.leader_reply;
  return new;
end;
$$;

drop trigger if exists tickets_guard on public.tickets;
create trigger tickets_guard before update on public.tickets
  for each row execute function public.guard_ticket_update();

create or replace function public.guard_poll_update()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_options jsonb := new.options;
  v_voted_by jsonb := new.voted_by;
begin
  if public.is_officer_or_leader() then
    return new;
  end if;
  new := old;
  new.options := v_options;
  new.voted_by := v_voted_by;
  return new;
end;
$$;

drop trigger if exists polls_guard on public.polls;
create trigger polls_guard before update on public.polls
  for each row execute function public.guard_poll_update();

-- Realtime: live updates on every approved device ----------------------------
do $$
declare t text;
begin
  foreach t in array array['members', 'tickets', 'announcements', 'polls']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
