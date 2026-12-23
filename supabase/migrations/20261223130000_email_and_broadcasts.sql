-- Email through Resend: broadcasts, instant alerts, the daily summary and an email log.
-- Edge functions (supabase/functions) do the sending; the database decides when:
--   * a notification marked email_alert (seat held, advisor application) calls the `alerts` function;
--   * pg_cron calls `daily-summary` every morning at 9:00 IST.
-- The function URL and a shared secret live in Supabase Vault (set up by supabase/setup-email.sh).

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- Clients can be emailed (broadcasts to clients).
alter table public.clients add column if not exists email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');

-- Broadcasts: one email to everyone in an audience, sent as a Resend Broadcast.
create table public.broadcasts (
  id uuid primary key default gen_random_uuid(),
  subject text not null check (length(subject) between 1 and 200),
  preheader text,
  body text not null check (length(body) between 1 and 20000),
  audience text not null check (audience in ('advisors', 'clients', 'team')),
  status text not null default 'draft' check (status in ('draft', 'sending', 'scheduled', 'sent', 'failed')),
  recipients int not null default 0,
  scheduled_at timestamptz,
  sent_at timestamptz,
  resend_id text,
  error text,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.broadcasts enable row level security;
create policy "team reads broadcasts" on public.broadcasts for select to authenticated using (public.is_team());
create policy "team drafts broadcasts" on public.broadcasts for insert to authenticated with check (public.is_team() and status = 'draft');
create policy "team edits drafts" on public.broadcasts for update to authenticated using (public.is_team() and status in ('draft', 'failed')) with check (public.is_team());
create policy "team deletes drafts" on public.broadcasts for delete to authenticated using (public.is_team() and status in ('draft', 'failed'));

-- Every email the functions send (or skip), for troubleshooting from Settings.
create table public.email_log (
  id uuid primary key default gen_random_uuid(),
  kind text not null,              -- invite | alert | summary | broadcast | test
  recipient text,
  subject text,
  status text not null,            -- sent | skipped | failed
  detail text,
  created_at timestamptz not null default now()
);
create index email_log_created_idx on public.email_log (created_at desc);
alter table public.email_log enable row level security;
create policy "admins read email log" on public.email_log for select to authenticated using (public.is_team_admin());

-- Instant email alerts for things that need a fast reply.
alter table public.notifications add column if not exists email_alert boolean not null default false;

create or replace function public.call_edge_function(fn text, payload jsonb) returns void
language plpgsql security definer set search_path = public, extensions, vault as $$
declare
  base text := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url');
  secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'functions_secret');
begin
  if base is null or secret is null then return; end if; -- email not set up yet: nothing to call
  perform net.http_post(
    url := base || '/functions/v1/' || fn,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-functions-secret', secret),
    body := payload,
    timeout_milliseconds := 10000);
end $$;
revoke all on function public.call_edge_function(text, jsonb) from public, anon, authenticated;

create or replace function public.notification_email_alert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email_alert then perform public.call_edge_function('alerts', jsonb_build_object('notification_id', new.id)); end if;
  return new;
end $$;
create trigger notifications_email_alert after insert on public.notifications
  for each row execute function public.notification_email_alert();

-- The public-page functions now mark their notifications for an instant email.
create or replace function public.hold_seat(p_slug text, p_name text, p_phone text, p_people int) returns json
language plpgsql security definer set search_path = public as $$
declare
  s public.squads;
  left_seats int;
  held int;
  i int;
  lead_id uuid;
begin
  p_name := btrim(coalesce(p_name, ''));
  p_phone := btrim(coalesce(p_phone, ''));
  if length(p_name) < 2 or length(p_name) > 80 then raise exception 'Please add your name'; end if;
  if length(regexp_replace(p_phone, '\D', '', 'g')) < 10 then raise exception 'Add a 10-digit WhatsApp number'; end if;
  p_people := greatest(1, least(coalesce(p_people, 1), 12));
  select * into s from public.squads where slug = p_slug and is_public for update;
  if s.id is null then raise exception 'This squad is no longer open'; end if;
  left_seats := greatest(s.seats - (select count(*) from public.travellers where squad_id = s.id), 0);
  held := least(p_people, left_seats);
  for i in 1..held loop
    insert into public.travellers (squad_id, name, phone)
    values (s.id, case when i = 1 then p_name else p_name || ' +' || (i - 1) end, case when i = 1 then p_phone end);
  end loop;
  insert into public.leads (name, phone, kind, seats, value, source, next, advisor_id, advisor_name, destination, dates, created_by)
  values (p_name, p_phone, 'Squad seat', p_people, p_people * coalesce(s.price, 0), 'Squad page', 'Confirm seat hold',
          s.host_id, s.host_name, s.to_city, s.dates, null)
  returning id into lead_id;
  insert into public.notifications (kind, icon, tone, title, sub, link, email_alert)
  values ('Leads', 'user', 'white', 'Seat held: ' || p_name,
          s.name || ' · ' || p_people || case when p_people = 1 then ' person' else ' people' end
            || case when held < p_people then ' (' || (p_people - held) || ' waitlisted)' else '' end || ' · ' || p_phone,
          '/leads/' || lead_id, true);
  return json_build_object('held', held, 'waitlisted', p_people - held, 'seatsLeft', left_seats - held);
end $$;

create or replace function public.apply_as_advisor(p_name text, p_phone text, p_city text, p_people text, p_instagram text) returns void
language plpgsql security definer set search_path = public as $$
begin
  p_name := btrim(coalesce(p_name, ''));
  if length(p_name) < 2 or length(p_name) > 80 then raise exception 'Please add your name'; end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 10 then raise exception 'Add a 10-digit WhatsApp number'; end if;
  insert into public.advisor_applications (name, phone, city, people, instagram, source)
  values (p_name, btrim(p_phone), left(btrim(coalesce(p_city, '')), 80), left(p_people, 20), left(nullif(btrim(coalesce(p_instagram, '')), ''), 60), 'application');
  insert into public.notifications (kind, icon, tone, title, sub, link, email_alert)
  values ('Advisors', 'users', 'white', 'New advisor application',
          p_name || coalesce(', ' || nullif(btrim(p_city), ''), '') || ' · ' || btrim(p_phone), '/advisors', true);
end $$;

grant execute on function public.hold_seat(text, text, text, int), public.apply_as_advisor(text, text, text, text, text) to anon, authenticated;

-- Daily summary every morning at 9:00 IST (03:30 UTC).
select cron.unschedule('daily-summary') where exists (select 1 from cron.job where jobname = 'daily-summary');
select cron.schedule('daily-summary', '30 3 * * *', $$select public.call_edge_function('daily-summary', '{}'::jsonb)$$);

alter publication supabase_realtime add table public.broadcasts;
