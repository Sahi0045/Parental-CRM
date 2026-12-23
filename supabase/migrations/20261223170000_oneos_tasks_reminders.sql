-- ONE OS — tasks with assignment emails, reminders (tasks, meetings, waiting approvals) and account emails.
-- Uses the shared bridge public.call_edge_function and pg_cron. Touches only *_oneos objects.

-- ---------- Email log: new kinds ----------
alter table public.email_log_oneos drop constraint if exists email_log_oneos_kind_check;
alter table public.email_log_oneos add constraint email_log_oneos_kind_check check (kind in (
  'reply', 'member_added', 'approval_requested', 'approval_decided', 'test',
  'welcome', 'signin_code', 'signin_alert', 'task_assigned', 'task_done',
  'reminder_task', 'reminder_event', 'reminder_approval'));
create index if not exists email_log_oneos_recipient_idx on public.email_log_oneos (lower(recipient), kind, created_at desc);

-- ---------- Tasks ----------
create table public.tasks_oneos (
  id           uuid primary key default gen_random_uuid(),
  workspace    text not null check (workspace in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine')),
  title        text not null check (length(title) between 2 and 160),
  detail       text not null default '' check (length(detail) <= 2000),
  assignee_id  uuid references auth.users(id) on delete set null,
  created_by   uuid default auth.uid() references auth.users(id) on delete set null,
  due_at       timestamptz,
  priority     text not null default 'Normal' check (priority in ('Low', 'Normal', 'High')),
  status       text not null default 'open' check (status in ('open', 'done')),
  done_at      timestamptz,
  reminded_at  timestamptz,
  is_sample    boolean not null default false,
  created_at   timestamptz not null default now()
);
create index tasks_oneos_assignee_idx on public.tasks_oneos (assignee_id, status, due_at);
create index tasks_oneos_ws_idx on public.tasks_oneos (workspace, status, due_at);
create index tasks_oneos_due_idx on public.tasks_oneos (due_at) where status = 'open' and reminded_at is null;
alter table public.tasks_oneos enable row level security;
revoke all on public.tasks_oneos from anon;

-- Is this user allowed in this workspace (member there, or the founder)?
create or replace function public.in_workspace_oneos(p_user uuid, ws text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members_oneos where user_id = p_user and (workspace = ws or is_founder))
$$;
revoke execute on function public.in_workspace_oneos(uuid, text) from public, anon;
grant execute on function public.in_workspace_oneos(uuid, text) to authenticated;

create policy "tasks_oneos read" on public.tasks_oneos for select to authenticated
  using (public.is_member_oneos(workspace) or assignee_id = (select auth.uid()));
create policy "tasks_oneos create" on public.tasks_oneos for insert to authenticated
  with check (public.is_member_oneos(workspace) and created_by = (select auth.uid())
    and (assignee_id is null or public.in_workspace_oneos(assignee_id, workspace)));
create policy "tasks_oneos update" on public.tasks_oneos for update to authenticated
  using (public.is_member_oneos(workspace) or assignee_id = (select auth.uid()))
  with check ((public.is_member_oneos(workspace) or assignee_id = (select auth.uid()))
    and (assignee_id is null or public.in_workspace_oneos(assignee_id, workspace)));
create policy "tasks_oneos delete" on public.tasks_oneos for delete to authenticated
  using (created_by = (select auth.uid()) or public.can_decide_oneos(workspace));

create or replace function public.task_touch_oneos() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status = 'done' and old.status is distinct from 'done' then new.done_at := now(); end if;
  if new.status = 'open' then new.done_at := null; end if;
  if new.due_at is distinct from old.due_at or new.assignee_id is distinct from old.assignee_id then new.reminded_at := null; end if;
  return new;
end $$;
create trigger tasks_oneos_touch before update on public.tasks_oneos for each row execute function public.task_touch_oneos();

create or replace function public.mail_task_oneos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.is_sample then return new; end if;
  if new.assignee_id is not null and new.assignee_id is distinct from coalesce(new.created_by, '00000000-0000-0000-0000-000000000000')
     and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id) then
    perform public.call_edge_function('oneos-mail', jsonb_build_object('kind', 'task_assigned', 'task_id', new.id));
    insert into public.notifications_oneos (workspace, user_id, title, sub, icon, tone, link)
    values (new.workspace, new.assignee_id, 'Task assigned: ' || new.title, coalesce('Due ' || to_char(new.due_at at time zone 'Asia/Kolkata', 'DD Mon, HH24:MI'), 'No due date'), 'checksq', new.workspace, '/tasks');
  end if;
  if tg_op = 'UPDATE' and new.status = 'done' and old.status = 'open' and new.created_by is not null
     and new.created_by is distinct from auth.uid() then
    perform public.call_edge_function('oneos-mail', jsonb_build_object('kind', 'task_done', 'task_id', new.id));
    insert into public.notifications_oneos (workspace, user_id, title, sub, icon, tone, link)
    values (new.workspace, new.created_by, 'Done: ' || new.title, 'Marked done', 'check', 'good', '/tasks');
  end if;
  return new;
end $$;
create trigger tasks_oneos_mail after insert or update of assignee_id, status on public.tasks_oneos
  for each row execute function public.mail_task_oneos();
revoke execute on function public.task_touch_oneos(), public.mail_task_oneos() from public, anon, authenticated;

alter publication supabase_realtime add table public.tasks_oneos;

-- People you can assign in a workspace (names only; emails stay private).
create or replace function public.workspace_people_oneos(ws text)
returns table (user_id uuid, name text, role text)
language sql stable security definer set search_path = public, auth as $$
  select distinct on (m.user_id) m.user_id, coalesce(nullif(p.name, ''), nullif(u.raw_user_meta_data->>'name', ''), split_part(u.email::text, '@', 1)), case when m.is_founder then 'Founder' else m.role end
  from public.members_oneos m join auth.users u on u.id = m.user_id left join public.profiles_oneos p on p.id = m.user_id
  where (m.workspace = ws or m.is_founder) and public.is_member_oneos(ws)
  order by m.user_id, m.is_founder desc
$$;
revoke execute on function public.workspace_people_oneos(text) from public, anon;
grant execute on function public.workspace_people_oneos(text) to authenticated;

-- ---------- Reminders ----------
alter table public.events_oneos add column if not exists reminded_at timestamptz;
alter table public.approvals_oneos add column if not exists reminded_at timestamptz;

-- Every 15 minutes: tasks due within a day, meetings starting soon, approvals waiting over a day.
do $$
begin
  if exists (select 1 from cron.job where jobname = 'oneos-reminders') then perform cron.unschedule('oneos-reminders'); end if;
  perform cron.schedule('oneos-reminders', '*/15 * * * *', $c$select public.call_edge_function('oneos-mail', '{"kind":"reminders"}'::jsonb)$c$);
end $$;

-- ---------- Sign-in codes: server-only account lookup (never callable from the app) ----------
create or replace function public.account_id_oneos(p_email text) returns uuid
language sql stable security definer set search_path = public, auth as $$
  select id from auth.users where lower(email) = lower(btrim(p_email)) limit 1
$$;
revoke execute on function public.account_id_oneos(text) from public, anon, authenticated;
grant execute on function public.account_id_oneos(text) to service_role;
