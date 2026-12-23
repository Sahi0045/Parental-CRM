-- ONE OS — business tables, one suffix per company.
-- Jetsetterss keeps using its existing tables (campaigns, leads, clients, squads, travellers, profiles).
-- The *_jetsetterss tables below only cover ONE OS modules those tables don't have.
-- Amounts are stored in rupees (numeric); the app formats them as lakh/crore.

-- ================= NivixPe =================
create table public.investors_nivixpe (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  lead_contact text not null default '',
  stage text not null default 'First meeting' check (stage in ('First meeting', 'Partner call', 'Diligence', 'Term sheet', 'Closed', 'Passed')),
  ticket_inr numeric(16, 2) check (ticket_inr is null or ticket_inr >= 0),
  next_step text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.filings_nivixpe (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  regulator text not null default '',
  due_on date,
  status text not null default 'Drafting' check (status in ('Drafting', 'Docs missing', 'With auditor', 'On track', 'Filed')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.roadmap_nivixpe (
  id uuid primary key default gen_random_uuid(),
  feature text not null check (length(feature) between 1 and 120),
  quarter text not null default '' check (length(quarter) <= 12),
  progress integer not null default 0 check (progress between 0 and 100),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.incidents_nivixpe (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 140),
  severity text not null default 'Low' check (severity in ('Low', 'Medium', 'High', 'Critical')),
  started_at timestamptz not null default now(),
  resolved_minutes integer check (resolved_minutes is null or resolved_minutes >= 0),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.board_items_nivixpe (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('Meeting', 'Resolution')),
  title text not null check (length(title) between 1 and 140),
  on_date date,
  status text not null default 'Planned' check (status in ('Planned', 'To sign', 'Signed', 'Done')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.deals_nivixpe (
  id uuid primary key default gen_random_uuid(),
  merchant text not null check (length(merchant) between 1 and 120),
  segment text not null default '',
  stage text not null default 'Qualified' check (stage in ('Qualified', 'Demo', 'Pilot', 'Pricing', 'Contract', 'Won', 'Lost')),
  annual_volume_inr numeric(18, 2),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

-- ================= Jetsetterss (extras only) =================
create table public.partners_jetsetterss (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  kind text not null default 'Hotel' check (kind in ('Airline', 'Hotel', 'DMC', 'Cruise', 'Other')),
  bookings integer not null default 0 check (bookings >= 0),
  renews_on date,
  status text not null default 'Active' check (status in ('New', 'Active', 'Renewal', 'Paused')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.coupons_jetsetterss (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{3,24}$'),
  discount text not null default '' check (length(discount) <= 24),
  uses integer not null default 0 check (uses >= 0),
  max_uses integer check (max_uses is null or max_uses > 0),
  status text not null default 'Live' check (status in ('Live', 'Ending', 'Leak risk', 'Off')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.merch_jetsetterss (
  id uuid primary key default gen_random_uuid(),
  item text not null check (length(item) between 1 and 120),
  price_inr numeric(12, 2) not null default 0 check (price_inr >= 0),
  stock_pct integer not null default 100 check (stock_pct between 0 and 100),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.commissions_jetsetterss (
  id uuid primary key default gen_random_uuid(),
  payee text not null check (length(payee) between 1 and 120),
  period text not null default '' check (length(period) <= 20),
  bookings integer not null default 0 check (bookings >= 0),
  amount_inr numeric(14, 2) not null default 0 check (amount_inr >= 0),
  status text not null default 'Awaiting you' check (status in ('Awaiting you', 'Approved', 'Paid', 'Disputed')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.signals_jetsetterss (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 140),
  detail text not null default '' check (length(detail) <= 200),
  tone text not null default 'info' check (tone in ('good', 'info', 'warning', 'critical')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

-- ================= Vimex =================
create table public.vehicles_vimex (
  id uuid primary key default gen_random_uuid(),
  reg_no text not null unique check (length(reg_no) between 4 and 20),
  model text not null default '',
  city text not null default '',
  health integer not null default 100 check (health between 0 and 100),
  status text not null default 'Idle' check (status in ('On trip', 'Idle', 'Service due', 'In service')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.drivers_vimex (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  city text not null default '',
  trips integer not null default 0 check (trips >= 0),
  rating numeric(2, 1) check (rating is null or rating between 0 and 5),
  status text not null default 'Off duty' check (status in ('On trip', 'Available', 'Delayed', 'Off duty')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.customers_vimex (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  trips_month integer not null default 0 check (trips_month >= 0),
  revenue_month_inr numeric(14, 2) not null default 0,
  health text not null default 'Healthy' check (health in ('Healthy', 'Watch', 'Late payer', 'At risk')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.trips_vimex (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (length(code) between 3 and 20),
  route text not null default '',
  driver_name text not null default '',
  vehicle_reg text not null default '',
  customer text not null default '',
  fare_inr numeric(12, 2),
  eta_minutes integer check (eta_minutes is null or eta_minutes >= 0),
  status text not null default 'Scheduled' check (status in ('Scheduled', 'On route', 'Delayed', 'Completed', 'Cancelled')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.invoices_vimex (
  id uuid primary key default gen_random_uuid(),
  number text not null unique check (length(number) between 2 and 24),
  customer text not null default '',
  amount_inr numeric(14, 2) not null default 0 check (amount_inr >= 0),
  due_on date,
  status text not null default 'Sent' check (status in ('Draft', 'Sent', 'Overdue', 'Paid')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.fuel_logs_vimex (
  id uuid primary key default gen_random_uuid(),
  vehicle_reg text not null default '',
  litres numeric(8, 2) not null default 0 check (litres >= 0),
  amount_inr numeric(12, 2) not null default 0 check (amount_inr >= 0),
  idle_minutes integer not null default 0 check (idle_minutes >= 0),
  logged_on date not null default current_date,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

-- ================= Dine Space =================
create table public.restaurants_dine (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  cuisine text not null default '',
  city text not null default '',
  covers_month integer not null default 0 check (covers_month >= 0),
  rating numeric(2, 1) check (rating is null or rating between 0 and 5),
  plan text not null default 'Dine Basic',
  commission_pct numeric(4, 1) not null default 8 check (commission_pct between 0 and 50),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.offers_dine (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 120),
  restaurants integer not null default 0 check (restaurants >= 0),
  redemptions integer not null default 0 check (redemptions >= 0),
  ends_on date,
  status text not null default 'Live' check (status in ('Draft', 'Live', 'Ending', 'Ended')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.cities_dine (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 1 and 60),
  restaurants integer not null default 0 check (restaurants >= 0),
  reservations_month integer not null default 0 check (reservations_month >= 0),
  status text not null default 'Live' check (status in ('Signing', 'Launching', 'Live')),
  launch_on date,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.payouts_dine (
  id uuid primary key default gen_random_uuid(),
  restaurant text not null check (length(restaurant) between 1 and 120),
  gross_inr numeric(14, 2) not null default 0,
  net_inr numeric(14, 2) not null default 0,
  due_on date,
  status text not null default 'Scheduled' check (status in ('Scheduled', 'Paid', 'Failed', 'Bank mismatch')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.tickets_dine (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 140),
  requester text not null default '',
  priority text not null default 'P3' check (priority in ('P1', 'P2', 'P3')),
  status text not null default 'Open' check (status in ('Open', 'Waiting', 'Solved')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

-- ================= Key numbers per page (one table per company) =================
create table public.metrics_nivixpe (id uuid primary key default gen_random_uuid(), page text not null, label text not null, value text not null, delta text not null default '', sort integer not null default 0, is_sample boolean not null default false, updated_at timestamptz not null default now());
create table public.metrics_jetsetterss (id uuid primary key default gen_random_uuid(), page text not null, label text not null, value text not null, delta text not null default '', sort integer not null default 0, is_sample boolean not null default false, updated_at timestamptz not null default now());
create table public.metrics_vimex (id uuid primary key default gen_random_uuid(), page text not null, label text not null, value text not null, delta text not null default '', sort integer not null default 0, is_sample boolean not null default false, updated_at timestamptz not null default now());
create table public.metrics_dine (id uuid primary key default gen_random_uuid(), page text not null, label text not null, value text not null, delta text not null default '', sort integer not null default 0, is_sample boolean not null default false, updated_at timestamptz not null default now());

-- ================= RLS: each table is readable/writable by members of its company only =================
do $$
declare
  t record;
begin
  for t in
    select * from (values
      ('investors_nivixpe', 'nivixpe'), ('filings_nivixpe', 'nivixpe'), ('roadmap_nivixpe', 'nivixpe'), ('incidents_nivixpe', 'nivixpe'),
      ('board_items_nivixpe', 'nivixpe'), ('deals_nivixpe', 'nivixpe'), ('metrics_nivixpe', 'nivixpe'),
      ('partners_jetsetterss', 'jetsetterss'), ('coupons_jetsetterss', 'jetsetterss'), ('merch_jetsetterss', 'jetsetterss'),
      ('commissions_jetsetterss', 'jetsetterss'), ('signals_jetsetterss', 'jetsetterss'), ('metrics_jetsetterss', 'jetsetterss'),
      ('vehicles_vimex', 'vimex'), ('drivers_vimex', 'vimex'), ('customers_vimex', 'vimex'), ('trips_vimex', 'vimex'),
      ('invoices_vimex', 'vimex'), ('fuel_logs_vimex', 'vimex'), ('metrics_vimex', 'vimex'),
      ('restaurants_dine', 'dine'), ('offers_dine', 'dine'), ('cities_dine', 'dine'), ('payouts_dine', 'dine'),
      ('tickets_dine', 'dine'), ('metrics_dine', 'dine')
    ) as v(tbl, ws)
  loop
    execute format('alter table public.%I enable row level security', t.tbl);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_member_oneos(%L))', t.tbl || ' read', t.tbl, t.ws);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_member_oneos(%L))', t.tbl || ' insert', t.tbl, t.ws);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_member_oneos(%L)) with check (public.is_member_oneos(%L))', t.tbl || ' update', t.tbl, t.ws, t.ws);
    execute format('create policy %I on public.%I for delete to authenticated using (public.can_decide_oneos(%L))', t.tbl || ' delete', t.tbl, t.ws);
    execute format('revoke all on public.%I from anon', t.tbl);
    execute format('comment on table public.%I is %L', t.tbl, 'ONE OS · ' || t.ws || ' workspace. Members of that workspace only.');
  end loop;
end $$;

create index metrics_nivixpe_page_idx on public.metrics_nivixpe (page, sort);
create index metrics_jetsetterss_page_idx on public.metrics_jetsetterss (page, sort);
create index metrics_vimex_page_idx on public.metrics_vimex (page, sort);
create index metrics_dine_page_idx on public.metrics_dine (page, sort);
