-- ONE OS security fixes from the 24 Dec audit. Touches only *_oneos objects.
-- Anyone can create an account in the shared project (the Jetsetterss studio allows sign-up), and every ONE OS
-- member — even a plain "Member" in one business — can write to that business's tables. These rules make sure
-- a member can't use ONE OS to reach people outside their business, pretend to be someone else, or flood inboxes.

-- 1. Notifications are written only by the database (task, invite and approval triggers). The app never inserts
--    them, so members lose the insert right: before, a member could send any account a notification whose link
--    was "//other-site", which the app shows as an outside link. Links must also stay inside the app.
drop policy if exists "notifications_oneos raise" on public.notifications_oneos;
revoke insert, update, delete on public.notifications_oneos from authenticated;
alter table public.notifications_oneos drop constraint if exists notifications_oneos_link_check;
alter table public.notifications_oneos add constraint notifications_oneos_link_check
  check (link ~ '^/[A-Za-z0-9/_?=&.#-]*$' and link !~ '^//');

-- 2. Approvals: you can only ask in your own name (the email to deciders names the requester).
drop policy if exists "approvals_oneos request" on public.approvals_oneos;
create policy "approvals_oneos request" on public.approvals_oneos for insert to authenticated
  with check (public.is_member_oneos(workspace) and status = 'pending' and decided_by is null and decided_at is null
              and requested_by = (select auth.uid()) and not is_sample);

-- 3. Profiles: each person reads their own row. (Tidy-up, not a leak: the old co-member rule only ever matched
--    for the founder, because members_oneos hides other people's rows from members.) Team pages use
--    team_tracker_oneos / workspace_people_oneos, which return names and roles.
drop policy if exists "profiles_oneos read" on public.profiles_oneos;
create policy "profiles_oneos read" on public.profiles_oneos for select to authenticated
  using (id = (select auth.uid()));

-- 4. Who a row belongs to can't be changed after it is created. Before, a member could move a meeting to any
--    account (then ONE OS emailed that account a reminder with the member's text), or make someone else the
--    creator of a task (then that person got the "task done" email and lost nothing, but the member gained delete).
create or replace function public.keep_owner_oneos() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_table_name = 'events_oneos' then new.owner_id := old.owner_id;
  elsif tg_table_name = 'tasks_oneos' then new.created_by := old.created_by; new.is_sample := old.is_sample;
  end if;
  return new;
end $$;
revoke execute on function public.keep_owner_oneos() from public, anon, authenticated;
drop trigger if exists events_oneos_keep_owner on public.events_oneos;
create trigger events_oneos_keep_owner before update on public.events_oneos for each row execute function public.keep_owner_oneos();
drop trigger if exists tasks_oneos_keep_owner on public.tasks_oneos;
create trigger tasks_oneos_keep_owner before update on public.tasks_oneos for each row execute function public.keep_owner_oneos();
alter table public.tasks_oneos alter column created_by set default auth.uid();

-- 5. Caps on what one person can send through ONE OS in an hour. Each of these inserts emails someone.
create index if not exists approvals_oneos_requested_by_idx on public.approvals_oneos (requested_by, created_at desc);
create index if not exists messages_oneos_sent_by_idx on public.messages_oneos (sent_by, created_at desc);
create index if not exists tasks_oneos_created_by_idx on public.tasks_oneos (created_by, created_at desc);

create or replace function public.rate_limit_oneos() returns trigger
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); n integer; cap integer;
begin
  if me is null then return new; end if;   -- the database itself and server functions aren't capped
  if tg_table_name = 'approvals_oneos' then
    cap := 20; select count(*) into n from public.approvals_oneos where requested_by = me and created_at > now() - interval '1 hour';
  elsif tg_table_name = 'messages_oneos' then
    cap := 60; select count(*) into n from public.messages_oneos where sent_by = me and from_me and created_at > now() - interval '1 hour';
  elsif tg_table_name = 'tasks_oneos' then
    cap := 60; select count(*) into n from public.tasks_oneos where created_by = me and created_at > now() - interval '1 hour';
  else return new;
  end if;
  if n >= cap then raise exception 'You’ve sent a lot in the last hour. Please try again a little later.' using errcode = 'P0001'; end if;
  return new;
end $$;
revoke execute on function public.rate_limit_oneos() from public, anon, authenticated;
drop trigger if exists approvals_oneos_rate on public.approvals_oneos;
create trigger approvals_oneos_rate before insert on public.approvals_oneos for each row execute function public.rate_limit_oneos();
drop trigger if exists messages_oneos_rate on public.messages_oneos;
create trigger messages_oneos_rate before insert on public.messages_oneos for each row execute function public.rate_limit_oneos();
drop trigger if exists tasks_oneos_rate on public.tasks_oneos;
create trigger tasks_oneos_rate before insert on public.tasks_oneos for each row execute function public.rate_limit_oneos();

-- 6. Adding someone by email gives access straight away only if that account has confirmed its email.
--    Otherwise anyone could create an unconfirmed account with a colleague's address before the founder adds
--    them, and receive that colleague's access. An unconfirmed account gets an invitation instead, which
--    accept_invites_oneos() applies once the address is confirmed.
create or replace function public.invite_member_oneos(p_email text, p_name text, p_workspace text, p_role text) returns json
language plpgsql security definer set search_path = public, auth as $$
declare e text := lower(btrim(p_email)); target uuid; inv public.invites_oneos;
begin
  if not public.is_founder_oneos() then raise exception 'Only the founder can add people'; end if;
  if e !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 254 then raise exception 'Enter a valid email address'; end if;
  if p_workspace not in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine') then raise exception 'Unknown workspace'; end if;
  p_role := btrim(coalesce(p_role, ''));
  if length(p_role) < 2 or length(p_role) > 60 then raise exception 'Give a role between 2 and 60 characters'; end if;
  select id into target from auth.users where lower(email) = e and email_confirmed_at is not null;
  if target is not null then
    insert into public.members_oneos (user_id, workspace, role) values (target, p_workspace, p_role)
    on conflict (user_id, workspace) do update set role = excluded.role where not public.members_oneos.is_founder;
    update public.invites_oneos set status = 'accepted', accepted_at = now() where lower(email) = e and workspace = p_workspace and status = 'pending';
    insert into public.audit_oneos (user_id, workspace, action, detail) values (auth.uid(), p_workspace, 'Added member', json_build_object('email', e, 'role', p_role));
    return json_build_object('result', 'added');
  end if;
  insert into public.invites_oneos (email, name, workspace, role) values (e, left(btrim(coalesce(p_name, '')), 80), p_workspace, p_role)
  on conflict (lower(email), workspace) where status = 'pending'
  do update set role = excluded.role, name = excluded.name, token = gen_random_uuid(), expires_at = now() + interval '14 days', invited_by = auth.uid()
  returning * into inv;
  perform public.call_edge_function('oneos-mail', jsonb_build_object('kind', 'invite', 'invite_id', inv.id));
  insert into public.audit_oneos (user_id, workspace, action, detail) values (auth.uid(), p_workspace, 'Invited', json_build_object('email', e, 'role', p_role));
  return json_build_object('result', 'invited');
end $$;

create or replace function public.add_member_oneos(p_email text, p_workspace text, p_role text) returns uuid
language plpgsql security definer set search_path = public, auth as $$
declare target uuid;
begin
  if not public.is_founder_oneos() then raise exception 'Only the founder can add people'; end if;
  if p_workspace not in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine') then raise exception 'Unknown workspace'; end if;
  p_role := btrim(coalesce(p_role, ''));
  if length(p_role) < 2 or length(p_role) > 60 then raise exception 'Give a role between 2 and 60 characters'; end if;
  select id into target from auth.users where lower(email) = lower(btrim(p_email)) and email_confirmed_at is not null;
  if target is null then raise exception 'No confirmed account uses that email yet. Send them an invitation instead.'; end if;
  insert into public.members_oneos (user_id, workspace, role) values (target, p_workspace, p_role)
  on conflict (user_id, workspace) do update set role = excluded.role
  where not public.members_oneos.is_founder;
  insert into public.audit_oneos (user_id, workspace, action, detail)
  values (auth.uid(), p_workspace, 'Added member', json_build_object('member', target, 'role', p_role));
  return target;
end $$;

-- 7. The team tracker shows email addresses to the founder only (Owners and Admins still see names and task counts).
create or replace function public.team_tracker_oneos()
returns table (user_id uuid, name text, email text, workspace text, role text, is_founder boolean, open_tasks bigint, overdue_tasks bigint, done_7d bigint)
language sql stable security definer set search_path = public, auth as $$
  with f as (select distinct user_id from public.members_oneos where is_founder), me as (select public.is_founder_oneos() as founder)
  select m.user_id, coalesce(nullif(p.name, ''), nullif(u.raw_user_meta_data->>'name', ''), split_part(u.email::text, '@', 1)),
    case when (select founder from me) then u.email::text end, m.workspace, m.role,
    (m.is_founder or m.user_id in (select user_id from f)),
    (select count(*) from public.tasks_oneos t where t.assignee_id = m.user_id and t.workspace = m.workspace and t.status = 'open'),
    (select count(*) from public.tasks_oneos t where t.assignee_id = m.user_id and t.workspace = m.workspace and t.status = 'open' and t.due_at < now()),
    (select count(*) from public.tasks_oneos t where t.assignee_id = m.user_id and t.workspace = m.workspace and t.status = 'done' and t.done_at > now() - interval '7 days')
  from public.members_oneos m join auth.users u on u.id = m.user_id left join public.profiles_oneos p on p.id = m.user_id
  where (select founder from me) or public.can_decide_oneos(m.workspace)
  order by m.workspace, (m.user_id in (select user_id from f)) desc, m.role
$$;

-- 8. The "new version" email button can only point at an APK on an https site.
alter table public.app_releases_oneos drop constraint if exists app_releases_oneos_apk_url_check;
alter table public.app_releases_oneos add constraint app_releases_oneos_apk_url_check
  check (apk_url ~ '^https://[a-z0-9.-]+/[A-Za-z0-9/_.-]+\.apk$');

-- 9. Profile fields people type are capped like the rest (email here is display-only; ONE OS mails auth.users).
alter table public.profiles_oneos drop constraint if exists profiles_oneos_email_len;
alter table public.profiles_oneos add constraint profiles_oneos_email_len check (length(email) <= 254);
alter table public.profiles_oneos drop constraint if exists profiles_oneos_prefs_size;
alter table public.profiles_oneos add constraint profiles_oneos_prefs_size check (pg_column_size(prefs) <= 4096);
