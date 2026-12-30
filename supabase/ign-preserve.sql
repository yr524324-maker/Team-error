-- TEAMERROR: preserve saved profile IGN (run once, project errorhere)
-- Existing IGN is never overwritten by Google name/email/form defaults.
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
