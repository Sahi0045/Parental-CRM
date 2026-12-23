-- ONE OS — don't email the founder about their own workspaces when they claim ONE OS (or anyone adding themselves).
create or replace function public.mail_member_oneos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not new.is_founder
     and new.user_id is distinct from auth.uid()
     and not exists (select 1 from public.members_oneos where user_id = new.user_id and is_founder) then
    perform public.call_edge_function('oneos-mail', jsonb_build_object('kind', 'member_added', 'user_id', new.user_id, 'workspace', new.workspace, 'role', new.role));
  end if;
  return new;
end $$;
revoke execute on function public.mail_member_oneos() from public, anon, authenticated;
