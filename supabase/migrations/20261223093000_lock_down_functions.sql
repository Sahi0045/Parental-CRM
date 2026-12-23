-- Supabase grants new functions to anon by default; only the public-page functions should be callable signed out.
revoke execute on function public.delete_own_account() from anon;
revoke execute on function public.is_team(), public.is_team_admin() from anon;

create or replace function public.delete_own_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if (select team_role from public.profiles where id = auth.uid()) = 'Owner'
     and (select count(*) from public.profiles where team_role = 'Owner') <= 1 then
    raise exception 'You are the only owner. Make someone else an owner first.';
  end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_own_account() from anon, public;
grant execute on function public.delete_own_account() to authenticated;
