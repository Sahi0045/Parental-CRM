-- Speed fixes from the 24 Dec audit.

-- 1. Indexes for the columns that access rules, filters, ordering and deletes use.
create index if not exists squads_host_idx on public.squads (host_id);
create index if not exists notifications_created_idx on public.notifications (created_at desc);
create index if not exists notifications_recipient_idx on public.notifications (recipient_id, created_at desc);
create index if not exists notification_reads_notification_idx on public.notification_reads (notification_id);
create index if not exists tasks_lead_idx on public.tasks (lead_id);
create index if not exists tasks_squad_idx on public.tasks (squad_id);
create index if not exists leads_created_idx on public.leads (created_at desc);
create index if not exists leads_created_by_idx on public.leads (created_by);
create index if not exists tasks_created_by_idx on public.tasks (created_by);
create index if not exists lead_messages_created_by_idx on public.lead_messages (created_by);
create index if not exists posts_squad_idx on public.posts (squad_id);
create index if not exists campaigns_offer_squad_idx on public.campaigns (offer_squad_id);

-- 2. Access rules: wrap is_team() and auth.uid() in a sub-select so Postgres runs them once per query, not once
--    per row. Same rules as before, only faster.
drop policy if exists "team leads" on public.leads;
drop policy if exists "advisor reads own leads" on public.leads;
drop policy if exists "advisor adds own leads" on public.leads;
drop policy if exists "advisor updates own leads" on public.leads;
create policy "team leads" on public.leads for all to authenticated using ((select public.is_team())) with check ((select public.is_team()));
create policy "advisor reads own leads" on public.leads for select to authenticated using (advisor_id = (select auth.uid()));
create policy "advisor adds own leads" on public.leads for insert to authenticated with check (advisor_id = (select auth.uid()));
create policy "advisor updates own leads" on public.leads for update to authenticated using (advisor_id = (select auth.uid())) with check (advisor_id = (select auth.uid()));

drop policy if exists "team messages" on public.lead_messages;
drop policy if exists "advisor messages on own leads" on public.lead_messages;
create policy "team messages" on public.lead_messages for all to authenticated using ((select public.is_team())) with check ((select public.is_team()));
create policy "advisor messages on own leads" on public.lead_messages for all to authenticated
  using (exists (select 1 from public.leads l where l.id = lead_id and l.advisor_id = (select auth.uid())))
  with check (exists (select 1 from public.leads l where l.id = lead_id and l.advisor_id = (select auth.uid())));

drop policy if exists "team squads" on public.squads;
drop policy if exists "host updates own squad" on public.squads;
create policy "team squads" on public.squads for all to authenticated using ((select public.is_team())) with check ((select public.is_team()));
create policy "host updates own squad" on public.squads for update to authenticated using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));

drop policy if exists "team travellers" on public.travellers;
drop policy if exists "host sees own travellers" on public.travellers;
drop policy if exists "host updates own travellers" on public.travellers;
create policy "team travellers" on public.travellers for all to authenticated using ((select public.is_team())) with check ((select public.is_team()));
create policy "host sees own travellers" on public.travellers for select to authenticated
  using (exists (select 1 from public.squads s where s.id = squad_id and s.host_id = (select auth.uid())));
create policy "host updates own travellers" on public.travellers for update to authenticated
  using (exists (select 1 from public.squads s where s.id = squad_id and s.host_id = (select auth.uid())));

drop policy if exists "team clients" on public.clients;
create policy "team clients" on public.clients for all to authenticated using ((select public.is_team())) with check ((select public.is_team()));

drop policy if exists "read my notifications" on public.notifications;
create policy "read my notifications" on public.notifications for select to authenticated
  using (recipient_id = (select auth.uid()) or (recipient_id is null and (select public.is_team())));
drop policy if exists "own reads" on public.notification_reads;
create policy "own reads" on public.notification_reads for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "team tasks" on public.tasks;
drop policy if exists "my tasks" on public.tasks;
drop policy if exists "update my tasks" on public.tasks;
create policy "team tasks" on public.tasks for all to authenticated using ((select public.is_team())) with check ((select public.is_team()));
create policy "my tasks" on public.tasks for select to authenticated using (assignee_id = (select auth.uid()));
create policy "update my tasks" on public.tasks for update to authenticated
  using (assignee_id = (select auth.uid())) with check (assignee_id = (select auth.uid()));
