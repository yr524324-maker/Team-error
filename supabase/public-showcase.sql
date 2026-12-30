-- TEAMERROR public showcase (run ONCE in Supabase SQL Editor, project errorhere)
-- Exposes ONLY safe fields to logged-out visitors: member IGN/role/rank/status
-- and announcements. NEVER uid, email, kd, tickets/problems or profiles.
-- Private tables keep their existing RLS — nothing is weakened.
create or replace function public.public_showcase()
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'members', coalesce((
      select jsonb_agg(jsonb_build_object(
        'ign', ign, 'role', role, 'rank', rank, 'status', status
      ) order by case role when 'Leader' then 0 when 'Acting Guild Leader' then 1
                           when 'Officer' then 2 else 3 end, ign)
      from public.members
    ), '[]'::jsonb),
    'announcements', coalesce((
      select jsonb_agg(jsonb_build_object(
        'title', title, 'body', body, 'author', author,
        'pinned', pinned, 'created_at', created_at
      ) order by pinned desc, created_at desc)
      from (select * from public.announcements order by pinned desc, created_at desc limit 5) a
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.public_showcase() from public;
grant execute on function public.public_showcase() to anon, authenticated;

-- Verify (should return members WITHOUT uid/email):
-- select public.public_showcase();
