-- Android app releases. Each new version is announced once: everyone gets an email (Resend) and an in-app alert,
-- and the app shows an "Update available" banner when its own build is older than the newest release.

create table public.app_releases (
  version text primary key,                 -- versionName, e.g. 1.2.2
  code int not null unique,                 -- versionCode, always goes up
  notes text not null default '',           -- one line per change, shown in the email and the banner
  size text,                                -- e.g. 4.2 MB
  released_at timestamptz not null default now(),
  notified_at timestamptz,                  -- set when the emails went out (so it's sent once)
  notified_count int
);
alter table public.app_releases enable row level security;
-- Anyone can see what the latest version is (the app checks it, signed in or not). Only the database writes.
create policy "read releases" on public.app_releases for select to anon, authenticated using (true);

-- Record a release and send the announcement. Run it once the new APK is live on the website.
-- select public.announce_app_release('1.2.3', 6, 'Faster leads page', '4.2 MB');
create or replace function public.announce_app_release(p_version text, p_code int, p_notes text default '', p_size text default null)
returns text language plpgsql security definer set search_path = public as $$
begin
  insert into public.app_releases (version, code, notes, size) values (p_version, p_code, coalesce(p_notes, ''), p_size)
  on conflict (version) do update set notes = excluded.notes, size = coalesce(excluded.size, app_releases.size);
  perform public.call_edge_function('app-update', jsonb_build_object('version', p_version));
  return 'Announcing ' || p_version;
end $$;
revoke all on function public.announce_app_release(text, int, text, text) from public, anon, authenticated;

-- The versions already out, so the banner knows 1.2.2 is current. Marked as announced: no emails for these.
insert into public.app_releases (version, code, notes, size, notified_at, notified_count) values
  ('1.2.2', 5, 'Tasks for the whole team, a team tracker and due reminders', '4.2 MB', now(), 0)
on conflict do nothing;

alter publication supabase_realtime add table public.app_releases;
