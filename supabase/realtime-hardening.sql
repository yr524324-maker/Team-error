-- TEAMERROR live sync + security verification (run once, project errorhere)
-- 1) Ensure all guild tables are in the Realtime publication (live sync)
do $$
declare t text;
begin
  foreach t in array array['members','tickets','announcements','polls']
  loop
    if not exists (select 1 from pg_publication_tables
      where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
-- 2) Verify (read-only): RLS enabled on every table
select relname, relrowsecurity from pg_class
where relnamespace='public'::regnamespace and relkind='r' order by relname;
-- 3) Verify (read-only): no anon policies on private tables
select tablename, policyname, roles, cmd from pg_policies
where schemaname='public' order by tablename, policyname;
