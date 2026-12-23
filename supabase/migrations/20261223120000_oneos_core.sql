-- ONE OS — shared core. Lives next to the Jetsetterss CRM tables in the same project.
-- Naming rule: every ONE OS table ends in a suffix (_oneos, _personal, _nivixpe, _jetsetterss, _vimex, _dine)
-- so nothing here can collide with the existing Jetsetterss tables (profiles, leads, campaigns, squads, ...).
-- This migration only ADDS objects. It never alters or drops a Jetsetterss table, function or policy.

-- ---------- Workspaces and membership ----------
create table public.members_oneos (
  user_id     uuid not null references auth.users(id) on delete cascade,
  workspace   text not null check (workspace in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine')),
  role        text not null default 'Member' check (length(role) between 1 and 60),
  is_founder  boolean not null default false,
  created_at  timestamptz not null default now(),
  primary key (user_id, workspace)
);
comment on table public.members_oneos is 'Who can open which ONE OS workspace. A founder row (workspace hq, is_founder) can open all of them.';
create index members_oneos_workspace_idx on public.members_oneos (workspace);
create unique index members_oneos_one_founder on public.members_oneos ((true)) where is_founder;

create table public.profiles_oneos (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null default '' check (length(name) <= 80),
  title       text not null default '' check (length(title) <= 160),
  email       text not null default '',
  phone       text check (phone is null or length(phone) <= 32),
  city        text not null default '' check (length(city) <= 80),
  bio         text not null default '' check (length(bio) <= 600),
  home_path   text not null default '/hq' check (home_path ~ '^/[a-z0-9/-]*$'),
  theme       text not null default 'system' check (theme in ('system', 'light', 'dark')),
  prefs       jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.profiles_oneos is 'ONE OS profile and preferences. Separate from the Jetsetterss public.profiles table.';

-- ---------- Helpers (security definer so policies can read membership without recursion) ----------
create or replace function public.is_founder_oneos() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members_oneos where user_id = auth.uid() and is_founder)
$$;

create or replace function public.is_member_oneos(ws text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members_oneos where user_id = auth.uid() and (workspace = ws or is_founder))
$$;

create or replace function public.can_decide_oneos(ws text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.members_oneos
    where user_id = auth.uid() and (is_founder or (workspace = ws and role in ('Founder', 'Owner', 'Admin')))
  )
$$;

create or replace function public.touch_updated_at_oneos() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;

create trigger profiles_oneos_touch before update on public.profiles_oneos
  for each row execute function public.touch_updated_at_oneos();

-- ---------- Approvals ----------
create table public.approvals_oneos (
  id            uuid primary key default gen_random_uuid(),
  workspace     text not null check (workspace in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine')),
  title         text not null check (length(title) between 2 and 140),
  sub           text not null default '' check (length(sub) <= 200),
  kind          text not null default 'Spend' check (kind in ('Payout', 'Spend', 'Resolution', 'Offer', 'Access', 'Contract')),
  icon          text not null default 'file',
  amount_label  text not null default '' check (length(amount_label) <= 24),
  amount_inr    numeric(16, 2) check (amount_inr is null or amount_inr >= 0),
  status        text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  requested_by  uuid default auth.uid() references auth.users(id) on delete set null,
  decided_by    uuid references auth.users(id) on delete set null,
  decided_at    timestamptz,
  decision_note text check (decision_note is null or length(decision_note) <= 400),
  is_sample     boolean not null default false,
  created_at    timestamptz not null default now()
);
create index approvals_oneos_ws_status_idx on public.approvals_oneos (workspace, status, created_at desc);

-- ---------- Calendar ----------
create table public.events_oneos (
  id          uuid primary key default gen_random_uuid(),
  workspace   text not null check (workspace in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine', 'personal')),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (length(title) between 1 and 140),
  starts_at   timestamptz not null,
  minutes     integer not null default 30 check (minutes between 5 and 1440),
  location    text not null default '' check (length(location) <= 140),
  people      text[] not null default '{}',
  note        text check (note is null or length(note) <= 600),
  is_call     boolean not null default false,
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index events_oneos_ws_time_idx on public.events_oneos (workspace, starts_at);
create index events_oneos_owner_idx on public.events_oneos (owner_id);

-- ---------- Inbox ----------
create table public.threads_oneos (
  id            uuid primary key default gen_random_uuid(),
  workspace     text not null check (workspace in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine')),
  contact_name  text not null check (length(contact_name) between 1 and 80),
  contact_org   text not null default '' check (length(contact_org) <= 80),
  subject       text not null default '' check (length(subject) <= 160),
  channel       text not null default 'Email' check (channel in ('Email', 'WhatsApp')),
  unread        boolean not null default true,
  last_at       timestamptz not null default now(),
  is_sample     boolean not null default false,
  created_at    timestamptz not null default now()
);
create index threads_oneos_ws_last_idx on public.threads_oneos (workspace, last_at desc);

create table public.messages_oneos (
  id          uuid primary key default gen_random_uuid(),
  thread_id   uuid not null references public.threads_oneos(id) on delete cascade,
  from_me     boolean not null default true,
  body        text not null check (length(body) between 1 and 4000),
  status      text not null default 'queued' check (status in ('received', 'queued', 'sent')),
  sent_by     uuid default auth.uid() references auth.users(id) on delete set null,
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index messages_oneos_thread_idx on public.messages_oneos (thread_id, created_at);

create or replace function public.bump_thread_oneos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.threads_oneos set last_at = new.created_at, unread = case when new.from_me then unread else true end
  where id = new.thread_id;
  return new;
end $$;
create trigger messages_oneos_bump after insert on public.messages_oneos
  for each row execute function public.bump_thread_oneos();

-- ---------- Notifications ----------
create table public.notifications_oneos (
  id          uuid primary key default gen_random_uuid(),
  workspace   text not null check (workspace in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine')),
  user_id     uuid references auth.users(id) on delete cascade,   -- null = everyone in the workspace
  title       text not null check (length(title) between 1 and 140),
  sub         text not null default '' check (length(sub) <= 200),
  icon        text not null default 'bell',
  tone        text not null default 'hq',
  link        text not null default '/hq' check (link ~ '^/'),
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index notifications_oneos_ws_idx on public.notifications_oneos (workspace, created_at desc);
create index notifications_oneos_user_idx on public.notifications_oneos (user_id) where user_id is not null;

create table public.notification_reads_oneos (
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  notification_id  uuid not null references public.notifications_oneos(id) on delete cascade,
  read_at          timestamptz not null default now(),
  primary key (user_id, notification_id)
);
create index notification_reads_oneos_notification_idx on public.notification_reads_oneos (notification_id);

-- ---------- Cross-business CRM, projects, documents ----------
create table public.contacts_oneos (
  id          uuid primary key default gen_random_uuid(),
  workspace   text not null check (workspace in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine')),
  name        text not null check (length(name) between 1 and 80),
  org         text not null default '' check (length(org) <= 80),
  stage       text not null default 'New' check (length(stage) <= 40),
  next_on     date,
  value_inr   numeric(16, 2),
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index contacts_oneos_ws_idx on public.contacts_oneos (workspace);

create table public.projects_oneos (
  id          uuid primary key default gen_random_uuid(),
  workspace   text not null check (workspace in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine')),
  name        text not null check (length(name) between 1 and 120),
  owner_name  text not null default '',
  progress    integer not null default 0 check (progress between 0 and 100),
  due_on      date,
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index projects_oneos_ws_idx on public.projects_oneos (workspace);

create table public.documents_oneos (
  id          uuid primary key default gen_random_uuid(),
  workspace   text not null check (workspace in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine')),
  name        text not null check (length(name) between 1 and 160),
  note        text not null default '' check (length(note) <= 200),
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index documents_oneos_ws_idx on public.documents_oneos (workspace);

-- ---------- ONE AI chat history (private to each person) ----------
create table public.chat_messages_oneos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role        text not null check (role in ('user', 'assistant')),
  body        text not null check (length(body) between 1 and 8000),
  links       jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now()
);
create index chat_messages_oneos_user_idx on public.chat_messages_oneos (user_id, created_at);

-- ---------- Audit log (written only by functions) ----------
create table public.audit_oneos (
  id          bigint generated always as identity primary key,
  user_id     uuid references auth.users(id) on delete set null,
  workspace   text,
  action      text not null,
  detail      jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index audit_oneos_created_idx on public.audit_oneos (created_at desc);

-- ---------- Personal workspace (owner only — not even the founder role can read someone else's) ----------
create table public.goals_personal (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (length(title) between 1 and 120),
  progress    integer not null default 0 check (progress between 0 and 100),
  target      text not null default '' check (length(target) <= 80),
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);
create table public.journal_personal (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (length(title) between 1 and 120),
  body        text not null default '' check (length(body) <= 8000),
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);
create table public.trips_personal (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (length(title) between 1 and 120),
  detail      text not null default '' check (length(detail) <= 200),
  starts_on   date,
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);
create table public.contacts_personal (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (length(name) between 1 and 80),
  note        text not null default '' check (length(note) <= 200),
  next_on     date,
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index goals_personal_owner_idx on public.goals_personal (owner_id);
create index journal_personal_owner_idx on public.journal_personal (owner_id, created_at desc);
create index trips_personal_owner_idx on public.trips_personal (owner_id);
create index contacts_personal_owner_idx on public.contacts_personal (owner_id);

-- ---------- Row level security ----------
alter table public.members_oneos enable row level security;
alter table public.profiles_oneos enable row level security;
alter table public.approvals_oneos enable row level security;
alter table public.events_oneos enable row level security;
alter table public.threads_oneos enable row level security;
alter table public.messages_oneos enable row level security;
alter table public.notifications_oneos enable row level security;
alter table public.notification_reads_oneos enable row level security;
alter table public.contacts_oneos enable row level security;
alter table public.projects_oneos enable row level security;
alter table public.documents_oneos enable row level security;
alter table public.chat_messages_oneos enable row level security;
alter table public.audit_oneos enable row level security;
alter table public.goals_personal enable row level security;
alter table public.journal_personal enable row level security;
alter table public.trips_personal enable row level security;
alter table public.contacts_personal enable row level security;

-- Membership: you see your own rows; the founder sees and manages everyone's (writes go through functions).
create policy "members_oneos read" on public.members_oneos for select to authenticated
  using (user_id = (select auth.uid()) or public.is_founder_oneos());

-- Profiles: your own; members of a shared workspace can read names/titles.
create policy "profiles_oneos read" on public.profiles_oneos for select to authenticated
  using (id = (select auth.uid()) or exists (
    select 1 from public.members_oneos me join public.members_oneos them on them.workspace = me.workspace or me.is_founder
    where me.user_id = (select auth.uid()) and them.user_id = profiles_oneos.id));
create policy "profiles_oneos insert own" on public.profiles_oneos for insert to authenticated
  with check (id = (select auth.uid()));
create policy "profiles_oneos update own" on public.profiles_oneos for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Approvals: members read and raise requests; decisions only through decide_approval_oneos().
create policy "approvals_oneos read" on public.approvals_oneos for select to authenticated
  using (public.is_member_oneos(workspace));
create policy "approvals_oneos request" on public.approvals_oneos for insert to authenticated
  with check (public.is_member_oneos(workspace) and status = 'pending' and decided_by is null);

-- Calendar: personal events are owner-only; business events are shared with the workspace.
create policy "events_oneos read" on public.events_oneos for select to authenticated
  using (case when workspace = 'personal' then owner_id = (select auth.uid()) else public.is_member_oneos(workspace) end);
create policy "events_oneos insert" on public.events_oneos for insert to authenticated
  with check (owner_id = (select auth.uid()) and (workspace = 'personal' or public.is_member_oneos(workspace)));
create policy "events_oneos update" on public.events_oneos for update to authenticated
  using (owner_id = (select auth.uid()) or (workspace <> 'personal' and public.can_decide_oneos(workspace)))
  with check (workspace = 'personal' and owner_id = (select auth.uid()) or workspace <> 'personal' and public.is_member_oneos(workspace));
create policy "events_oneos delete" on public.events_oneos for delete to authenticated
  using (owner_id = (select auth.uid()) or (workspace <> 'personal' and public.can_decide_oneos(workspace)));

-- Inbox
create policy "threads_oneos member" on public.threads_oneos for all to authenticated
  using (public.is_member_oneos(workspace)) with check (public.is_member_oneos(workspace));
create policy "messages_oneos read" on public.messages_oneos for select to authenticated
  using (exists (select 1 from public.threads_oneos t where t.id = thread_id and public.is_member_oneos(t.workspace)));
create policy "messages_oneos write" on public.messages_oneos for insert to authenticated
  with check (from_me and status = 'queued' and sent_by = (select auth.uid())
    and exists (select 1 from public.threads_oneos t where t.id = thread_id and public.is_member_oneos(t.workspace)));

-- Notifications
create policy "notifications_oneos read" on public.notifications_oneos for select to authenticated
  using (user_id = (select auth.uid()) or (user_id is null and public.is_member_oneos(workspace)));
create policy "notifications_oneos raise" on public.notifications_oneos for insert to authenticated
  with check (public.is_member_oneos(workspace));
create policy "notification_reads_oneos own" on public.notification_reads_oneos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- CRM, projects, documents: shared within the workspace.
create policy "contacts_oneos member" on public.contacts_oneos for all to authenticated
  using (public.is_member_oneos(workspace)) with check (public.is_member_oneos(workspace));
create policy "projects_oneos member" on public.projects_oneos for all to authenticated
  using (public.is_member_oneos(workspace)) with check (public.is_member_oneos(workspace));
create policy "documents_oneos member" on public.documents_oneos for all to authenticated
  using (public.is_member_oneos(workspace)) with check (public.is_member_oneos(workspace));

-- ONE AI chat: yours only.
create policy "chat_messages_oneos own" on public.chat_messages_oneos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Audit: founder reads; nobody writes directly.
create policy "audit_oneos founder reads" on public.audit_oneos for select to authenticated
  using (public.is_founder_oneos());

-- Personal: owner only.
create policy "goals_personal own" on public.goals_personal for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "journal_personal own" on public.journal_personal for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "trips_personal own" on public.trips_personal for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "contacts_personal own" on public.contacts_personal for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Signed-out visitors get nothing from ONE OS tables.
revoke all on public.members_oneos, public.profiles_oneos, public.approvals_oneos, public.events_oneos, public.threads_oneos,
  public.messages_oneos, public.notifications_oneos, public.notification_reads_oneos, public.contacts_oneos, public.projects_oneos,
  public.documents_oneos, public.chat_messages_oneos, public.audit_oneos, public.goals_personal, public.journal_personal,
  public.trips_personal, public.contacts_personal from anon;
revoke all on public.audit_oneos from authenticated;
grant select on public.audit_oneos to authenticated;
revoke insert, update, delete on public.members_oneos from authenticated;
revoke update, delete on public.approvals_oneos from authenticated;
revoke update, delete on public.messages_oneos from authenticated;

revoke execute on function public.is_founder_oneos(), public.is_member_oneos(text), public.can_decide_oneos(text),
  public.touch_updated_at_oneos(), public.bump_thread_oneos() from anon, public;
grant execute on function public.is_founder_oneos(), public.is_member_oneos(text), public.can_decide_oneos(text) to authenticated;
