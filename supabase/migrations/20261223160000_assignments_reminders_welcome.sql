-- Assignment emails, follow-up reminders and the welcome email.
--   * a lead given to someone (advisor_id set or changed) or a squad given a host → `assignment` email to them;
--   * a lead with a follow-up time → `reminders` emails the assignee when it's due (pg_cron every 5 minutes);
--   * an account whose email is confirmed → `welcome` email.
-- Email notifications are on by default for new accounts so these reach people.

alter table public.profiles alter column notify_email set default true;

alter table public.leads add column if not exists follow_up_at timestamptz;
alter table public.leads add column if not exists follow_up_note text;
alter table public.leads add column if not exists reminded_at timestamptz;
create index if not exists leads_follow_up_idx on public.leads (follow_up_at) where follow_up_at is not null and reminded_at is null;

-- A new follow-up time clears the "already reminded" mark.
create or replace function public.leads_reset_reminder() returns trigger
language plpgsql as $$
begin
  if new.follow_up_at is distinct from old.follow_up_at then new.reminded_at := null; end if;
  return new;
end $$;
create trigger leads_reset_reminder before update of follow_up_at on public.leads
  for each row execute function public.leads_reset_reminder();

-- Assignments: tell the new assignee (not when you assign yourself).
create or replace function public.lead_assigned() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.advisor_id is not null and (tg_op = 'INSERT' or new.advisor_id is distinct from old.advisor_id)
     and new.advisor_id is distinct from auth.uid() then
    perform public.call_edge_function('assignment', jsonb_build_object('kind', 'lead', 'id', new.id, 'by', auth.uid()));
  end if;
  return new;
end $$;
create trigger leads_assigned after insert or update of advisor_id on public.leads
  for each row execute function public.lead_assigned();

create or replace function public.squad_host_assigned() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.host_id is not null and (tg_op = 'INSERT' or new.host_id is distinct from old.host_id)
     and new.host_id is distinct from auth.uid() then
    perform public.call_edge_function('assignment', jsonb_build_object('kind', 'squad', 'id', new.id, 'by', auth.uid()));
  end if;
  return new;
end $$;
create trigger squads_host_assigned after insert or update of host_id on public.squads
  for each row execute function public.squad_host_assigned();

-- Welcome email once the address is confirmed (or straight away when confirmation isn't needed).
create or replace function public.user_confirmed_welcome() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and (tg_op = 'INSERT' or old.email_confirmed_at is null) then
    perform public.call_edge_function('welcome', jsonb_build_object('user_id', new.id));
  end if;
  return new;
end $$;
create trigger on_auth_user_confirmed after insert or update of email_confirmed_at on auth.users
  for each row execute function public.user_confirmed_welcome();

revoke all on function public.lead_assigned(), public.squad_host_assigned(), public.user_confirmed_welcome(), public.leads_reset_reminder() from public, anon, authenticated;

-- Follow-up reminders every 5 minutes.
select cron.unschedule('lead-reminders') where exists (select 1 from cron.job where jobname = 'lead-reminders');
select cron.schedule('lead-reminders', '*/5 * * * *', $$
  select public.call_edge_function('reminders', '{}'::jsonb)
  where exists (select 1 from public.leads where follow_up_at <= now() and reminded_at is null and not lost)
$$);
