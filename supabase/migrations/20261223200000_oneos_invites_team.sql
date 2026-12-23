-- ONE OS — invite people by email (no account needed yet) and a team tracker.
-- Touches only *_oneos objects. Accounts are still created by the invitee (they choose their own password).

alter table public.email_log_oneos drop constraint if exists email_log_oneos_kind_check;
alter table public.email_log_oneos add constraint email_log_oneos_kind_check check (kind in (
  'reply', 'member_added', 'approval_requested', 'approval_decided', 'test',
  'welcome', 'signin_code', 'signin_alert', 'task_assigned', 'task_done',
  'reminder_task', 'reminder_event', 'reminder_approval', 'invite'));

create table public.invites_oneos (
  id          uuid primary key default gen_random_uuid(),
  email       text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  name        text not null default '' check (length(name) <= 80),
  workspace   text not null check (workspace in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine')),
  role        text not null check (length(role) between 2 and 60),
  token       uuid not null default gen_random_uuid(),
  invited_by  uuid default auth.uid() references auth.users(id) on delete set null,
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  expires_at  timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz,
  created_at  timestamptz not null default now()
);
create unique index invites_oneos_token_idx on public.invites_oneos (token);
create unique index invites_oneos_open_idx on public.invites_oneos (lower(email), workspace) where status = 'pending';
alter table public.invites_oneos enable row level security;
create policy "invites_oneos founder reads" on public.invites_oneos for select to authenticated using (public.is_founder_oneos());
revoke all on public.invites_oneos from anon;
revoke insert, update, delete on public.invites_oneos from authenticated;

-- Founder: give access now if the account exists, otherwise send an invitation.
create or replace function public.invite_member_oneos(p_email text, p_name text, p_workspace text, p_role text) returns json
language plpgsql security definer set search_path = public, auth as $$
declare e text := lower(btrim(p_email)); target uuid; inv public.invites_oneos;
begin
  if not public.is_founder_oneos() then raise exception 'Only the founder can add people'; end if;
  if e !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address'; end if;
  if p_workspace not in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine') then raise exception 'Unknown workspace'; end if;
  p_role := btrim(coalesce(p_role, ''));
  if length(p_role) < 2 or length(p_role) > 60 then raise exception 'Give a role between 2 and 60 characters'; end if;
  select id into target from auth.users where lower(email) = e;
  if target is not null then
    insert into public.members_oneos (user_id, workspace, role) values (target, p_workspace, p_role)
    on conflict (user_id, workspace) do update set role = excluded.role where not public.members_oneos.is_founder;
    update public.invites_oneos set status = 'accepted', accepted_at = now() where lower(email) = e and workspace = p_workspace and status = 'pending';
    insert into public.audit_oneos (user_id, workspace, action, detail) values (auth.uid(), p_workspace, 'Added member', json_build_object('email', e, 'role', p_role));
    return json_build_object('result', 'added');
  end if;
  insert into public.invites_oneos (email, name, workspace, role) values (e, btrim(coalesce(p_name, '')), p_workspace, p_role)
  on conflict (lower(email), workspace) where status = 'pending'
  do update set role = excluded.role, name = excluded.name, token = gen_random_uuid(), expires_at = now() + interval '14 days', invited_by = auth.uid()
  returning * into inv;
  perform public.call_edge_function('oneos-mail', jsonb_build_object('kind', 'invite', 'invite_id', inv.id));
  insert into public.audit_oneos (user_id, workspace, action, detail) values (auth.uid(), p_workspace, 'Invited', json_build_object('email', e, 'role', p_role));
  return json_build_object('result', 'invited');
end $$;

create or replace function public.resend_invite_oneos(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_founder_oneos() then raise exception 'Only the founder can resend invitations'; end if;
  update public.invites_oneos set token = gen_random_uuid(), expires_at = now() + interval '14 days' where id = p_id and status = 'pending';
  if not found then raise exception 'That invitation is no longer open'; end if;
  perform public.call_edge_function('oneos-mail', jsonb_build_object('kind', 'invite', 'invite_id', p_id));
end $$;

create or replace function public.revoke_invite_oneos(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_founder_oneos() then raise exception 'Only the founder can cancel invitations'; end if;
  update public.invites_oneos set status = 'revoked' where id = p_id and status = 'pending';
end $$;

-- Signed-out: what does this invitation link say? (The token itself is the secret.)
create or replace function public.invite_info_oneos(p_token uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce((
    select json_build_object('email', i.email, 'name', i.name, 'workspace', i.workspace, 'role', i.role,
      'inviter', coalesce(nullif(p.name, ''), 'Your founder'), 'valid', i.status = 'pending' and i.expires_at > now(),
      'status', i.status, 'expires_at', i.expires_at)
    from public.invites_oneos i left join public.profiles_oneos p on p.id = i.invited_by where i.token = p_token), json_build_object('valid', false))
$$;

-- Signed-in: turn every open invitation for my email into access.
create or replace function public.accept_invites_oneos() returns integer
language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid(); e text; n integer := 0; inv record;
begin
  if me is null then return 0; end if;
  select lower(email) into e from auth.users where id = me and email_confirmed_at is not null;
  if e is null then return 0; end if;
  for inv in select * from public.invites_oneos where lower(email) = e and status = 'pending' and expires_at > now() loop
    insert into public.members_oneos (user_id, workspace, role) values (me, inv.workspace, inv.role)
    on conflict (user_id, workspace) do update set role = excluded.role where not public.members_oneos.is_founder;
    update public.invites_oneos set status = 'accepted', accepted_at = now() where id = inv.id;
    insert into public.audit_oneos (user_id, workspace, action, detail) values (me, inv.workspace, 'Accepted invitation', json_build_object('role', inv.role));
    if inv.invited_by is not null then
      insert into public.notifications_oneos (workspace, user_id, title, sub, icon, tone, link)
      values (inv.workspace, inv.invited_by, 'Invitation accepted', e || ' joined as ' || inv.role, 'users', 'good', '/settings/people');
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Team tracker: people with their open / overdue / recently done tasks.
create or replace function public.team_tracker_oneos()
returns table (user_id uuid, name text, email text, workspace text, role text, is_founder boolean, open_tasks bigint, overdue_tasks bigint, done_7d bigint)
language sql stable security definer set search_path = public, auth as $$
  select m.user_id, coalesce(nullif(p.name, ''), nullif(u.raw_user_meta_data->>'name', ''), split_part(u.email::text, '@', 1)), u.email::text, m.workspace, m.role, m.is_founder,
    (select count(*) from public.tasks_oneos t where t.assignee_id = m.user_id and t.workspace = m.workspace and t.status = 'open'),
    (select count(*) from public.tasks_oneos t where t.assignee_id = m.user_id and t.workspace = m.workspace and t.status = 'open' and t.due_at < now()),
    (select count(*) from public.tasks_oneos t where t.assignee_id = m.user_id and t.workspace = m.workspace and t.status = 'done' and t.done_at > now() - interval '7 days')
  from public.members_oneos m join auth.users u on u.id = m.user_id left join public.profiles_oneos p on p.id = m.user_id
  where public.is_founder_oneos() or public.can_decide_oneos(m.workspace)
  order by m.workspace, m.is_founder desc, m.role
$$;

revoke execute on function public.invite_member_oneos(text, text, text, text), public.resend_invite_oneos(uuid), public.revoke_invite_oneos(uuid),
  public.accept_invites_oneos(), public.team_tracker_oneos(), public.invite_info_oneos(uuid) from public;
grant execute on function public.invite_member_oneos(text, text, text, text), public.resend_invite_oneos(uuid), public.revoke_invite_oneos(uuid),
  public.accept_invites_oneos(), public.team_tracker_oneos() to authenticated;
revoke execute on function public.invite_member_oneos(text, text, text, text), public.resend_invite_oneos(uuid), public.revoke_invite_oneos(uuid),
  public.accept_invites_oneos(), public.team_tracker_oneos() from anon;
grant execute on function public.invite_info_oneos(uuid) to anon, authenticated;
