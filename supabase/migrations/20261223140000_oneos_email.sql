-- ONE OS — email through Resend, using the shared edge-function bridge (public.call_edge_function, Vault secrets).
-- All emails are sent by the `oneos-mail` edge function. Nothing here changes a Jetsetterss object.

-- Inbox: where an email reply goes, and what happened to it.
alter table public.threads_oneos add column if not exists contact_email text
  check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');
alter table public.messages_oneos drop constraint if exists messages_oneos_status_check;
alter table public.messages_oneos add constraint messages_oneos_status_check check (status in ('received', 'queued', 'sent', 'failed'));
alter table public.messages_oneos add column if not exists delivery_note text check (delivery_note is null or length(delivery_note) <= 300);

-- Every email ONE OS tries to send (the founder can read it).
create table public.email_log_oneos (
  id          bigint generated always as identity primary key,
  kind        text not null check (kind in ('reply', 'member_added', 'approval_requested', 'approval_decided', 'test')),
  workspace   text,
  recipient   text,
  subject     text,
  status      text not null check (status in ('sent', 'skipped', 'failed')),
  detail      text,
  provider_id text,
  created_at  timestamptz not null default now()
);
create index email_log_oneos_created_idx on public.email_log_oneos (created_at desc);
alter table public.email_log_oneos enable row level security;
create policy "email_log_oneos founder reads" on public.email_log_oneos for select to authenticated using (public.is_founder_oneos());
revoke all on public.email_log_oneos from anon;
revoke insert, update, delete on public.email_log_oneos from authenticated;

-- Triggers → oneos-mail. call_edge_function does nothing until the Vault secrets exist.
create or replace function public.mail_reply_oneos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.from_me and new.status = 'queued' and not new.is_sample then
    perform public.call_edge_function('oneos-mail', jsonb_build_object('kind', 'reply', 'message_id', new.id));
  end if;
  return new;
end $$;
create trigger messages_oneos_mail after insert on public.messages_oneos
  for each row execute function public.mail_reply_oneos();

create or replace function public.mail_member_oneos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not new.is_founder then
    perform public.call_edge_function('oneos-mail', jsonb_build_object('kind', 'member_added', 'user_id', new.user_id, 'workspace', new.workspace, 'role', new.role));
  end if;
  return new;
end $$;
create trigger members_oneos_mail after insert on public.members_oneos
  for each row execute function public.mail_member_oneos();

create or replace function public.mail_approval_oneos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and not new.is_sample then
    perform public.call_edge_function('oneos-mail', jsonb_build_object('kind', 'approval_requested', 'approval_id', new.id));
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status <> 'pending' and not new.is_sample then
    perform public.call_edge_function('oneos-mail', jsonb_build_object('kind', 'approval_decided', 'approval_id', new.id));
  end if;
  return new;
end $$;
create trigger approvals_oneos_mail after insert or update of status on public.approvals_oneos
  for each row execute function public.mail_approval_oneos();

revoke execute on function public.mail_reply_oneos(), public.mail_member_oneos(), public.mail_approval_oneos() from public, anon, authenticated;

-- People choose whether ONE OS emails them (profiles_oneos.prefs.email_alerts, default on).
comment on column public.profiles_oneos.prefs is 'Per-person settings. email_alerts (boolean, default true): approval and access emails.';

-- Members may set a thread’s contact email (threads policy already allows members to update their workspace’s threads).
