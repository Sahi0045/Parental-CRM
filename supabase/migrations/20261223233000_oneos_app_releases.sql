-- ONE OS Android app releases. Recording a release emails everyone on the team (Resend, via oneos-mail)
-- with the download link, and powers the public /download page and the in-app "update available" bar.

alter table public.email_log_oneos drop constraint if exists email_log_oneos_kind_check;
alter table public.email_log_oneos add constraint email_log_oneos_kind_check check (kind in (
  'reply', 'member_added', 'approval_requested', 'approval_decided', 'test',
  'welcome', 'signin_code', 'signin_alert', 'task_assigned', 'task_done',
  'reminder_task', 'reminder_event', 'reminder_approval', 'invite', 'app_update'));

create table if not exists public.app_releases_oneos (
  id           uuid primary key default gen_random_uuid(),
  version      text not null unique check (version ~ '^\d+\.\d+\.\d+$'),
  version_code integer not null unique check (version_code > 0),
  notes        text not null default '' check (length(notes) <= 2000),
  apk_url      text not null,
  size_bytes   bigint,
  notify       boolean not null default true,
  notified_at  timestamptz,
  created_at   timestamptz not null default now()
);
alter table public.app_releases_oneos enable row level security;
-- Anyone may see what the latest version is (the public download page needs it). Nobody writes from the app.
create policy "app_releases_oneos readable" on public.app_releases_oneos for select to anon, authenticated using (true);
grant select on public.app_releases_oneos to anon, authenticated;

create or replace function public.mail_app_release_oneos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.notify then
    perform public.call_edge_function('oneos-mail', jsonb_build_object('kind', 'app_update', 'release_id', new.id));
  end if;
  return new;
end $$;
revoke execute on function public.mail_app_release_oneos() from public, anon, authenticated;

drop trigger if exists app_releases_oneos_mail on public.app_releases_oneos;
create trigger app_releases_oneos_mail after insert on public.app_releases_oneos
  for each row execute function public.mail_app_release_oneos();

comment on table public.app_releases_oneos is 'ONE OS Android releases. Insert a row (scripts/release.mjs does it) to notify the team by email.';
comment on column public.profiles_oneos.prefs is 'Per-person settings. email_alerts, reminders, signin_alerts, app_updates (booleans, default true).';
