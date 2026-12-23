-- ONE OS — hardening after the first deploy.

-- Trigger functions run on their own; nobody needs to call them through the API.
revoke execute on function public.bump_thread_oneos() from authenticated, anon, public;
revoke execute on function public.touch_updated_at_oneos() from authenticated, anon, public;

-- Signed-out check used by the sign-in page: may a new person create the first account?
-- True only until ONE OS has a founder. Reveals nothing else.
create or replace function public.setup_open_oneos() returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.members_oneos where is_founder)
$$;
revoke execute on function public.setup_open_oneos() from public;
grant execute on function public.setup_open_oneos() to anon, authenticated;

comment on function public.claim_founder_oneos() is 'One-time: the Jetsetterss Owner becomes the ONE OS founder with access to every workspace.';
comment on function public.add_member_oneos(text, text, text) is 'Founder only: give an existing account access to one workspace.';
comment on function public.decide_approval_oneos(uuid, text, text) is 'Approve or decline. Founder, or Owner/Admin/Founder role in that workspace. Writes audit_oneos.';
comment on function public.load_sample_data_oneos() is 'Founder only: illustrative rows flagged is_sample = true. clear_sample_data_oneos() removes them.';
