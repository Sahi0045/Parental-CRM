-- Team page updates live: membership and invitation changes (someone accepts, is added or removed)
-- reach the founder's open Team page. Realtime still applies each table's RLS per subscriber.
do $$
declare t text;
begin
  foreach t in array array['members_oneos', 'invites_oneos'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
