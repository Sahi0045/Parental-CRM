-- The founder is the founder in every business, not only HQ: the Team page shows them as founder
-- everywhere, and nobody (the founder included) can remove the founder's access to a business.
create or replace function public.team_tracker_oneos()
returns table (user_id uuid, name text, email text, workspace text, role text, is_founder boolean, open_tasks bigint, overdue_tasks bigint, done_7d bigint)
language sql stable security definer set search_path = public, auth as $$
  with f as (select distinct user_id from public.members_oneos where is_founder)
  select m.user_id, coalesce(nullif(p.name, ''), nullif(u.raw_user_meta_data->>'name', ''), split_part(u.email::text, '@', 1)), u.email::text, m.workspace, m.role,
    (m.is_founder or m.user_id in (select user_id from f)),
    (select count(*) from public.tasks_oneos t where t.assignee_id = m.user_id and t.workspace = m.workspace and t.status = 'open'),
    (select count(*) from public.tasks_oneos t where t.assignee_id = m.user_id and t.workspace = m.workspace and t.status = 'open' and t.due_at < now()),
    (select count(*) from public.tasks_oneos t where t.assignee_id = m.user_id and t.workspace = m.workspace and t.status = 'done' and t.done_at > now() - interval '7 days')
  from public.members_oneos m join auth.users u on u.id = m.user_id left join public.profiles_oneos p on p.id = m.user_id
  where public.is_founder_oneos() or public.can_decide_oneos(m.workspace)
  order by m.workspace, (m.user_id in (select user_id from f)) desc, m.role
$$;

create or replace function public.remove_member_oneos(p_user uuid, p_workspace text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_founder_oneos() then raise exception 'Only the founder can remove people'; end if;
  if exists (select 1 from public.members_oneos where user_id = p_user and is_founder) then
    raise exception 'The founder keeps access to every business';
  end if;
  delete from public.members_oneos where user_id = p_user and workspace = p_workspace;
  insert into public.audit_oneos (user_id, workspace, action, detail)
  values (auth.uid(), p_workspace, 'Removed member', json_build_object('member', p_user));
end $$;
