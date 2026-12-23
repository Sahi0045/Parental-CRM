-- Tasks: assign work to a teammate or advisor, with a due time, priority and status, optionally linked to a
-- lead or a squad. The assignee gets an email when it's assigned and when it's due (and in the daily summary).

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 200),
  notes text check (notes is null or length(notes) <= 4000),
  assignee_id uuid references public.profiles (id) on delete set null,
  due_at timestamptz,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  lead_id uuid references public.leads (id) on delete cascade,
  squad_id uuid references public.squads (id) on delete cascade,
  reminded_at timestamptz,
  done_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index tasks_assignee_idx on public.tasks (assignee_id, status);
create index tasks_due_idx on public.tasks (due_at) where status <> 'done' and reminded_at is null;

alter table public.tasks enable row level security;
-- The team sees and manages every task; anyone sees and updates the tasks given to them.
create policy "team tasks" on public.tasks for all to authenticated using (public.is_team()) with check (public.is_team());
create policy "my tasks" on public.tasks for select to authenticated using (assignee_id = auth.uid());
create policy "update my tasks" on public.tasks for update to authenticated using (assignee_id = auth.uid()) with check (assignee_id = auth.uid());

-- Keep done_at in step with the status, and re-arm the reminder when the due time changes.
create or replace function public.tasks_touch() returns trigger
language plpgsql as $$
begin
  if new.status = 'done' and (tg_op = 'INSERT' or old.status <> 'done') then new.done_at := now(); end if;
  if new.status <> 'done' then new.done_at := null; end if;
  if tg_op = 'UPDATE' and new.due_at is distinct from old.due_at then new.reminded_at := null; end if;
  return new;
end $$;
create trigger tasks_touch before insert or update on public.tasks for each row execute function public.tasks_touch();

-- "Assigned to you" email (not when you assign yourself).
create or replace function public.task_assigned() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.assignee_id is not null and new.status <> 'done' and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id)
     and new.assignee_id is distinct from auth.uid() then
    perform public.call_edge_function('assignment', jsonb_build_object('kind', 'task', 'id', new.id, 'by', auth.uid()));
  end if;
  return new;
end $$;
create trigger tasks_assigned after insert or update of assignee_id on public.tasks for each row execute function public.task_assigned();
revoke all on function public.task_assigned(), public.tasks_touch() from public, anon, authenticated;

-- The 5-minute reminder job now also runs for tasks that are due.
select cron.unschedule('lead-reminders') where exists (select 1 from cron.job where jobname = 'lead-reminders');
select cron.schedule('lead-reminders', '*/5 * * * *', $$
  select public.call_edge_function('reminders', '{}'::jsonb)
  where exists (select 1 from public.leads where follow_up_at <= now() and reminded_at is null and not lost)
     or exists (select 1 from public.tasks where due_at <= now() and reminded_at is null and status <> 'done')
$$);

alter publication supabase_realtime add table public.tasks;
