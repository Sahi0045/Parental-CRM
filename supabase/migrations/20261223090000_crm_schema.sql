-- Jetsetterss Advisor Studio: CRM schema.
-- Everyone signs in with email and password. A profile is created for each account:
--   * the very first account is the Owner (team);
--   * an email the team invited (team_invites) joins the team with that role;
--   * everyone else is an advisor.
-- Team members see and edit everything. Advisors see their own leads, the squads and their own profile.
-- Two public pages (the shared squad page and Become an advisor) work without signing in, through
-- the security-definer functions at the end, never through direct table access.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles & team
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  name text not null default '',
  phone text,
  role text not null default 'advisor' check (role in ('team', 'advisor')),
  team_role text check (team_role in ('Owner', 'Admin', 'Sales', 'Operations')),
  city text not null default '',
  niche text,
  bio text,
  instagram text,
  upi text,
  notify_whatsapp boolean not null default true,
  notify_email boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.team_invites (
  email text primary key check (email = lower(email)),
  name text not null default '',
  team_role text not null default 'Sales' check (team_role in ('Admin', 'Sales', 'Operations')),
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create or replace function public.is_team() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'team')
$$;

create or replace function public.is_team_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'team' and team_role in ('Owner', 'Admin'))
$$;

-- New account → profile with the right role.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  inv public.team_invites;
  first_account boolean;
begin
  select not exists (select 1 from public.profiles) into first_account;
  select * into inv from public.team_invites where email = lower(new.email);
  insert into public.profiles (id, email, name, phone, city, niche, role, team_role)
  values (
    new.id, lower(new.email),
    coalesce(nullif(meta ->> 'name', ''), coalesce(inv.name, ''), split_part(new.email, '@', 1)),
    nullif(meta ->> 'phone', ''),
    coalesce(meta ->> 'city', ''),
    nullif(meta ->> 'niche', ''),
    case when first_account or inv.email is not null then 'team' else 'advisor' end,
    case when first_account then 'Owner' when inv.email is not null then inv.team_role else null end
  );
  if inv.email is not null then delete from public.team_invites where email = inv.email; end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Nobody can raise their own access: role and team role change only through a team admin,
-- and the last Owner can't be demoted.
create or replace function public.guard_profile_roles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.team_role is distinct from old.team_role) then
    if not public.is_team_admin() then
      raise exception 'Only a team owner or admin can change roles';
    end if;
    if old.team_role = 'Owner' and new.team_role is distinct from 'Owner'
       and (select count(*) from public.profiles where team_role = 'Owner') <= 1 then
      raise exception 'The team needs at least one owner';
    end if;
  end if;
  if new.email is distinct from old.email then new.email := old.email; end if;
  return new;
end $$;

create trigger profiles_guard_roles before update on public.profiles
  for each row execute function public.guard_profile_roles();

-- ---------------------------------------------------------------- pipeline
create sequence public.lead_ref_seq start 1;
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('JS-LD-' || lpad(nextval('public.lead_ref_seq')::text, 4, '0')),
  name text not null,
  kind text not null default 'Group trip',
  seats int not null default 10 check (seats between 1 and 500),
  value int not null default 0 check (value >= 0),
  source text not null default 'WhatsApp',
  next text not null default 'Say hello on WhatsApp',
  stage text not null default 'New enquiry' check (stage in ('New enquiry', 'Contacted', 'Quote sent', 'Deposit paid', 'Travelled')),
  city text,
  advisor_id uuid references public.profiles (id) on delete set null,
  advisor_name text,
  phone text,
  group_type text,
  dates text,
  destination text,
  wants text,
  lost boolean not null default false,
  quote jsonb,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index leads_advisor_idx on public.leads (advisor_id);

create table public.lead_messages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  direction text not null default 'out' check (direction in ('in', 'out')),
  body text not null check (length(body) between 1 and 4000),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index lead_messages_lead_idx on public.lead_messages (lead_id, created_at);

-- ---------------------------------------------------------------- squads
create sequence public.squad_ref_seq start 1;
create table public.squads (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  ref text not null unique default ('JS-SQ-' || lpad(nextval('public.squad_ref_seq')::text, 4, '0')),
  name text not null,
  from_city text not null default 'Delhi',
  to_city text not null,
  dates text not null default 'Dates to be set',
  seats int not null default 10 check (seats between 1 and 200),
  status text not null default 'Filling' check (status in ('Enquiring', 'Quote sent', 'Filling', 'Confirmed', 'Travelling', 'Travelled')),
  host_id uuid references public.profiles (id) on delete set null,
  host_name text,
  price int check (price >= 0),
  transport text,
  stay text,
  notes text,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.travellers (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.squads (id) on delete cascade,
  name text not null,
  phone text,
  paid boolean not null default false,
  link_sent_at timestamptz,
  review_asked_at timestamptz,
  review_stars int check (review_stars between 1 and 5),
  review_text text,
  created_at timestamptz not null default now()
);
create index travellers_squad_idx on public.travellers (squad_id);

-- ---------------------------------------------------------------- clients, content, campaigns
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null default 'Organiser' check (role in ('Organiser', 'Traveller')),
  city text not null default '',
  trips int not null default 0,
  last_trip text not null default 'No trips yet',
  lifetime int not null default 0,
  source text not null default 'WhatsApp',
  phone text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  account text not null check (account in ('jetsetterss', 'advisors')),
  scheduled_on date not null,
  type text not null check (type in ('Reel', 'Carousel', 'Story')),
  title text not null,
  time text,
  theme text,
  caption text,
  squad_id uuid references public.squads (id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'scheduled')),
  created_at timestamptz not null default now()
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  goal text not null default '',
  starts_on date not null,
  ends_on date not null,
  channels text[] not null default '{}',
  offer_squad_id uuid references public.squads (id) on delete set null,
  calls_per_week int,
  messages_per_week int,
  created_at timestamptz not null default now()
);

-- Advisor invites sent by the team, and applications from the public Become an advisor page.
create table public.advisor_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  city text not null default '',
  niche text,
  people text,
  instagram text,
  source text not null default 'application' check (source in ('invite', 'application')),
  status text not null default 'new' check (status in ('new', 'contacted', 'joined', 'declined')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- notifications & settings
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid references public.profiles (id) on delete cascade, -- null = the whole team
  kind text not null default 'Other' check (kind in ('Leads', 'Advisors', 'Payments', 'Other')),
  icon text not null default 'bell',
  tone text not null default 'white',
  title text not null,
  sub text not null default '',
  link text not null default '/',
  created_at timestamptz not null default now()
);
create table public.notification_reads (
  user_id uuid not null references public.profiles (id) on delete cascade,
  notification_id uuid not null references public.notifications (id) on delete cascade,
  primary key (user_id, notification_id)
);

create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- row level security
alter table public.profiles enable row level security;
alter table public.team_invites enable row level security;
alter table public.leads enable row level security;
alter table public.lead_messages enable row level security;
alter table public.squads enable row level security;
alter table public.travellers enable row level security;
alter table public.clients enable row level security;
alter table public.posts enable row level security;
alter table public.campaigns enable row level security;
alter table public.advisor_applications enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_reads enable row level security;
alter table public.app_settings enable row level security;

-- profiles: everyone signed in sees the team and advisors (names on leads and squads); you edit your own,
-- team admins edit anyone (role changes are checked by the trigger above).
create policy "profiles readable when signed in" on public.profiles for select to authenticated using (true);
create policy "edit own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "admins edit profiles" on public.profiles for update to authenticated using (public.is_team_admin()) with check (public.is_team_admin());

create policy "team reads invites" on public.team_invites for select to authenticated using (public.is_team());
create policy "admins manage invites" on public.team_invites for all to authenticated using (public.is_team_admin()) with check (public.is_team_admin());

-- leads: team everything; an advisor works their own leads.
create policy "team leads" on public.leads for all to authenticated using (public.is_team()) with check (public.is_team());
create policy "advisor reads own leads" on public.leads for select to authenticated using (advisor_id = auth.uid());
create policy "advisor adds own leads" on public.leads for insert to authenticated with check (advisor_id = auth.uid());
create policy "advisor updates own leads" on public.leads for update to authenticated using (advisor_id = auth.uid()) with check (advisor_id = auth.uid());

create policy "team messages" on public.lead_messages for all to authenticated using (public.is_team()) with check (public.is_team());
create policy "advisor messages on own leads" on public.lead_messages for all to authenticated
  using (exists (select 1 from public.leads l where l.id = lead_id and l.advisor_id = auth.uid()))
  with check (exists (select 1 from public.leads l where l.id = lead_id and l.advisor_id = auth.uid()));

-- squads: everyone signed in can see them (advisors share them); team edits; a host can update their squad.
create policy "squads readable when signed in" on public.squads for select to authenticated using (true);
create policy "team squads" on public.squads for all to authenticated using (public.is_team()) with check (public.is_team());
create policy "host updates own squad" on public.squads for update to authenticated using (host_id = auth.uid()) with check (host_id = auth.uid());

create policy "team travellers" on public.travellers for all to authenticated using (public.is_team()) with check (public.is_team());
create policy "host sees own travellers" on public.travellers for select to authenticated
  using (exists (select 1 from public.squads s where s.id = squad_id and s.host_id = auth.uid()));
create policy "host updates own travellers" on public.travellers for update to authenticated
  using (exists (select 1 from public.squads s where s.id = squad_id and s.host_id = auth.uid()));

create policy "team clients" on public.clients for all to authenticated using (public.is_team()) with check (public.is_team());
create policy "team posts" on public.posts for all to authenticated using (public.is_team()) with check (public.is_team());
create policy "team campaigns" on public.campaigns for all to authenticated using (public.is_team()) with check (public.is_team());
create policy "team applications" on public.advisor_applications for all to authenticated using (public.is_team()) with check (public.is_team());

create policy "read my notifications" on public.notifications for select to authenticated
  using (recipient_id = auth.uid() or (recipient_id is null and public.is_team()));
create policy "signed in can notify" on public.notifications for insert to authenticated
  with check (public.is_team() or recipient_id = auth.uid() or recipient_id is null);
create policy "own reads" on public.notification_reads for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "settings readable when signed in" on public.app_settings for select to authenticated using (true);
create policy "team edits settings" on public.app_settings for all to authenticated using (public.is_team()) with check (public.is_team());

-- ---------------------------------------------------------------- public pages (no sign-in)
-- The shared squad page: only public fields and a seat count, never traveller names.
create or replace function public.get_public_squad(p_slug text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', s.id, 'slug', s.slug, 'name', s.name, 'from', s.from_city, 'to', s.to_city, 'dates', s.dates,
    'seats', s.seats, 'taken', (select count(*) from public.travellers t where t.squad_id = s.id),
    'price', s.price, 'status', s.status, 'transport', s.transport, 'stay', s.stay,
    'host', s.host_name, 'hostCity', (select p.city from public.profiles p where p.id = s.host_id))
  from public.squads s where s.slug = p_slug and s.is_public
$$;

-- Hold seats from the public page: adds the people to the squad (up to the seats left) and a lead for the host.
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
  insert into public.notifications (kind, icon, tone, title, sub, link)
  values ('Leads', 'user', 'white', 'Seat held: ' || p_name, s.name || ' · ' || p_people || case when p_people = 1 then ' person' else ' people' end, '/leads/' || lead_id);
  return json_build_object('held', held, 'waitlisted', p_people - held, 'seatsLeft', left_seats - held);
end $$;

-- Apply from the public Become an advisor page.
create or replace function public.apply_as_advisor(p_name text, p_phone text, p_city text, p_people text, p_instagram text) returns void
language plpgsql security definer set search_path = public as $$
begin
  p_name := btrim(coalesce(p_name, ''));
  if length(p_name) < 2 or length(p_name) > 80 then raise exception 'Please add your name'; end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 10 then raise exception 'Add a 10-digit WhatsApp number'; end if;
  insert into public.advisor_applications (name, phone, city, people, instagram, source)
  values (p_name, btrim(p_phone), left(btrim(coalesce(p_city, '')), 80), left(p_people, 20), left(nullif(btrim(coalesce(p_instagram, '')), ''), 60), 'application');
  insert into public.notifications (kind, icon, tone, title, sub, link)
  values ('Advisors', 'users', 'white', 'New advisor application', p_name || coalesce(', ' || nullif(btrim(p_city), ''), ''), '/advisors');
end $$;

-- Delete your own account (keeps the records you worked on). The last Owner can't leave.
create or replace function public.delete_own_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if (select team_role from public.profiles where id = auth.uid()) = 'Owner'
     and (select count(*) from public.profiles where team_role = 'Owner') <= 1 then
    raise exception 'You are the only owner. Make someone else an owner first.';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.get_public_squad(text), public.hold_seat(text, text, text, int),
  public.apply_as_advisor(text, text, text, text, text), public.delete_own_account() from public;
grant execute on function public.get_public_squad(text), public.hold_seat(text, text, text, int),
  public.apply_as_advisor(text, text, text, text, text) to anon, authenticated;
grant execute on function public.delete_own_account() to authenticated;

-- ---------------------------------------------------------------- live updates for the whole team
alter publication supabase_realtime add table
  public.profiles, public.leads, public.lead_messages, public.squads, public.travellers, public.clients,
  public.posts, public.campaigns, public.advisor_applications, public.notifications, public.app_settings, public.team_invites;
