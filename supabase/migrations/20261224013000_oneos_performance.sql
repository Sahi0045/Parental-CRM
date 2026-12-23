-- ONE OS speed fixes from the 24 Dec audit. Same rules as before (including 20261224003000's fixes), only faster.
-- Touches only *_oneos and company-suffixed objects.

-- 1. Indexes for foreign keys (deletes of an account cascade through these) and for the app's sort orders.
create index if not exists approvals_oneos_decided_by_idx on public.approvals_oneos (decided_by);
create index if not exists approvals_oneos_created_idx on public.approvals_oneos (created_at desc);
create index if not exists audit_oneos_user_idx on public.audit_oneos (user_id);
create index if not exists invites_oneos_invited_by_idx on public.invites_oneos (invited_by);
create index if not exists invites_oneos_status_idx on public.invites_oneos (status, created_at desc);
create index if not exists events_oneos_starts_idx on public.events_oneos (starts_at);
create index if not exists notifications_oneos_created_idx on public.notifications_oneos (created_at desc);
create index if not exists threads_oneos_last_idx on public.threads_oneos (last_at desc);
create index if not exists threads_oneos_unread_idx on public.threads_oneos (workspace) where unread;
create index if not exists tasks_oneos_status_due_idx on public.tasks_oneos (status, due_at);

-- 2. "Which businesses can I open / decide in?" worked out once per query instead of once per row.
--    Rules compare the row's workspace with these lists, wrapped in (select …) so Postgres runs them once.
create or replace function public.my_workspaces_oneos() returns text[]
language sql stable security definer set search_path = public as $$
  select case when bool_or(is_founder) then array['hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine']
              else coalesce(array_agg(workspace), '{}') end
  from public.members_oneos where user_id = auth.uid()
$$;
create or replace function public.my_decider_workspaces_oneos() returns text[]
language sql stable security definer set search_path = public as $$
  select case when bool_or(is_founder) then array['hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine']
              else coalesce(array_agg(workspace) filter (where role in ('Founder', 'Owner', 'Admin')), '{}') end
  from public.members_oneos where user_id = auth.uid()
$$;
revoke execute on function public.my_workspaces_oneos(), public.my_decider_workspaces_oneos() from public, anon;
grant execute on function public.my_workspaces_oneos(), public.my_decider_workspaces_oneos() to authenticated;

-- 3. Shared core tables.
drop policy if exists "members_oneos read" on public.members_oneos;
create policy "members_oneos read" on public.members_oneos for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_founder_oneos()));

drop policy if exists "approvals_oneos read" on public.approvals_oneos;
create policy "approvals_oneos read" on public.approvals_oneos for select to authenticated
  using (workspace = any ((select public.my_workspaces_oneos())::text[]));
drop policy if exists "approvals_oneos request" on public.approvals_oneos;
create policy "approvals_oneos request" on public.approvals_oneos for insert to authenticated
  with check (workspace = any ((select public.my_workspaces_oneos())::text[]) and status = 'pending' and decided_by is null
              and decided_at is null and requested_by = (select auth.uid()) and not is_sample);

drop policy if exists "events_oneos read" on public.events_oneos;
create policy "events_oneos read" on public.events_oneos for select to authenticated
  using (case when workspace = 'personal' then owner_id = (select auth.uid()) else workspace = any ((select public.my_workspaces_oneos())::text[]) end);
drop policy if exists "events_oneos insert" on public.events_oneos;
create policy "events_oneos insert" on public.events_oneos for insert to authenticated
  with check (owner_id = (select auth.uid()) and (workspace = 'personal' or workspace = any ((select public.my_workspaces_oneos())::text[])));
drop policy if exists "events_oneos update" on public.events_oneos;
create policy "events_oneos update" on public.events_oneos for update to authenticated
  using (owner_id = (select auth.uid()) or (workspace <> 'personal' and workspace = any ((select public.my_decider_workspaces_oneos())::text[])))
  with check (workspace = 'personal' and owner_id = (select auth.uid())
              or workspace <> 'personal' and workspace = any ((select public.my_workspaces_oneos())::text[]));
drop policy if exists "events_oneos delete" on public.events_oneos;
create policy "events_oneos delete" on public.events_oneos for delete to authenticated
  using (owner_id = (select auth.uid()) or (workspace <> 'personal' and workspace = any ((select public.my_decider_workspaces_oneos())::text[])));

drop policy if exists "threads_oneos member" on public.threads_oneos;
create policy "threads_oneos member" on public.threads_oneos for all to authenticated
  using (workspace = any ((select public.my_workspaces_oneos())::text[])) with check (workspace = any ((select public.my_workspaces_oneos())::text[]));
drop policy if exists "messages_oneos read" on public.messages_oneos;
create policy "messages_oneos read" on public.messages_oneos for select to authenticated
  using (exists (select 1 from public.threads_oneos t where t.id = thread_id and t.workspace = any ((select public.my_workspaces_oneos())::text[])));
drop policy if exists "messages_oneos write" on public.messages_oneos;
create policy "messages_oneos write" on public.messages_oneos for insert to authenticated
  with check (from_me and status = 'queued' and sent_by = (select auth.uid())
    and exists (select 1 from public.threads_oneos t where t.id = thread_id and t.workspace = any ((select public.my_workspaces_oneos())::text[])));

drop policy if exists "notifications_oneos read" on public.notifications_oneos;
create policy "notifications_oneos read" on public.notifications_oneos for select to authenticated
  using (user_id = (select auth.uid()) or (user_id is null and workspace = any ((select public.my_workspaces_oneos())::text[])));

drop policy if exists "contacts_oneos member" on public.contacts_oneos;
create policy "contacts_oneos member" on public.contacts_oneos for all to authenticated
  using (workspace = any ((select public.my_workspaces_oneos())::text[])) with check (workspace = any ((select public.my_workspaces_oneos())::text[]));
drop policy if exists "projects_oneos member" on public.projects_oneos;
create policy "projects_oneos member" on public.projects_oneos for all to authenticated
  using (workspace = any ((select public.my_workspaces_oneos())::text[])) with check (workspace = any ((select public.my_workspaces_oneos())::text[]));
drop policy if exists "documents_oneos member" on public.documents_oneos;
create policy "documents_oneos member" on public.documents_oneos for all to authenticated
  using (workspace = any ((select public.my_workspaces_oneos())::text[])) with check (workspace = any ((select public.my_workspaces_oneos())::text[]));

drop policy if exists "audit_oneos founder reads" on public.audit_oneos;
create policy "audit_oneos founder reads" on public.audit_oneos for select to authenticated using ((select public.is_founder_oneos()));
drop policy if exists "email_log_oneos founder reads" on public.email_log_oneos;
create policy "email_log_oneos founder reads" on public.email_log_oneos for select to authenticated using ((select public.is_founder_oneos()));
drop policy if exists "invites_oneos founder reads" on public.invites_oneos;
create policy "invites_oneos founder reads" on public.invites_oneos for select to authenticated using ((select public.is_founder_oneos()));

drop policy if exists "tasks_oneos read" on public.tasks_oneos;
create policy "tasks_oneos read" on public.tasks_oneos for select to authenticated
  using (workspace = any ((select public.my_workspaces_oneos())::text[]) or assignee_id = (select auth.uid()));
drop policy if exists "tasks_oneos create" on public.tasks_oneos;
create policy "tasks_oneos create" on public.tasks_oneos for insert to authenticated
  with check (workspace = any ((select public.my_workspaces_oneos())::text[]) and created_by = (select auth.uid())
    and (assignee_id is null or public.in_workspace_oneos(assignee_id, workspace)));
drop policy if exists "tasks_oneos update" on public.tasks_oneos;
create policy "tasks_oneos update" on public.tasks_oneos for update to authenticated
  using (workspace = any ((select public.my_workspaces_oneos())::text[]) or assignee_id = (select auth.uid()))
  with check ((workspace = any ((select public.my_workspaces_oneos())::text[]) or assignee_id = (select auth.uid()))
    and (assignee_id is null or public.in_workspace_oneos(assignee_id, workspace)));
drop policy if exists "tasks_oneos delete" on public.tasks_oneos;
create policy "tasks_oneos delete" on public.tasks_oneos for delete to authenticated
  using (created_by = (select auth.uid()) or workspace = any ((select public.my_decider_workspaces_oneos())::text[]));

-- 4. Company tables: each belongs to one business, so the membership check has a fixed argument; (select …) runs it once.
do $$
declare t record;
begin
  for t in select * from (values
    ('investors_nivixpe', 'nivixpe'), ('filings_nivixpe', 'nivixpe'), ('roadmap_nivixpe', 'nivixpe'), ('incidents_nivixpe', 'nivixpe'),
    ('board_items_nivixpe', 'nivixpe'), ('deals_nivixpe', 'nivixpe'), ('metrics_nivixpe', 'nivixpe'),
    ('partners_jetsetterss', 'jetsetterss'), ('coupons_jetsetterss', 'jetsetterss'), ('merch_jetsetterss', 'jetsetterss'),
    ('commissions_jetsetterss', 'jetsetterss'), ('signals_jetsetterss', 'jetsetterss'), ('metrics_jetsetterss', 'jetsetterss'),
    ('vehicles_vimex', 'vimex'), ('drivers_vimex', 'vimex'), ('customers_vimex', 'vimex'), ('trips_vimex', 'vimex'),
    ('invoices_vimex', 'vimex'), ('fuel_logs_vimex', 'vimex'), ('metrics_vimex', 'vimex'),
    ('restaurants_dine', 'dine'), ('offers_dine', 'dine'), ('cities_dine', 'dine'), ('payouts_dine', 'dine'),
    ('tickets_dine', 'dine'), ('metrics_dine', 'dine')) as v(tbl, ws)
  loop
    if to_regclass('public.' || t.tbl) is null then continue; end if;
    execute format('drop policy if exists %I on public.%I', t.tbl || ' read', t.tbl);
    execute format('drop policy if exists %I on public.%I', t.tbl || ' insert', t.tbl);
    execute format('drop policy if exists %I on public.%I', t.tbl || ' update', t.tbl);
    execute format('drop policy if exists %I on public.%I', t.tbl || ' delete', t.tbl);
    execute format('create policy %I on public.%I for select to authenticated using ((select public.is_member_oneos(%L)))', t.tbl || ' read', t.tbl, t.ws);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select public.is_member_oneos(%L)))', t.tbl || ' insert', t.tbl, t.ws);
    execute format('create policy %I on public.%I for update to authenticated using ((select public.is_member_oneos(%L))) with check ((select public.is_member_oneos(%L)))', t.tbl || ' update', t.tbl, t.ws, t.ws);
    execute format('create policy %I on public.%I for delete to authenticated using ((select public.can_decide_oneos(%L)))', t.tbl || ' delete', t.tbl, t.ws);
  end loop;
end $$;
