-- ONE OS — functions, live updates and optional sample data.
-- Accounts are shared with Jetsetterss (same auth.users). ONE OS never signs anyone up by itself.

-- ---------- Founder and members ----------
-- The existing Jetsetterss Owner claims the ONE OS founder role once. After that nobody else can.
create or replace function public.claim_founder_oneos() returns void
language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid(); my_email text;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if exists (select 1 from public.members_oneos where is_founder) then raise exception 'ONE OS already has a founder'; end if;
  if not exists (select 1 from public.profiles where id = me and team_role = 'Owner') then
    raise exception 'Only the Jetsetterss account owner can set up ONE OS';
  end if;
  select email into my_email from auth.users where id = me;
  insert into public.members_oneos (user_id, workspace, role, is_founder) values
    (me, 'hq', 'Founder', true), (me, 'nivixpe', 'Founder & CEO', false), (me, 'jetsetterss', 'Marketing Head', false),
    (me, 'vimex', 'Founder', false), (me, 'dine', 'Founder', false)
  on conflict (user_id, workspace) do update set role = excluded.role, is_founder = excluded.is_founder;
  insert into public.profiles_oneos (id, email, name)
  select me, coalesce(my_email, ''), coalesce((select name from public.profiles where id = me), '')
  on conflict (id) do nothing;
  insert into public.audit_oneos (user_id, workspace, action) values (me, 'hq', 'Claimed founder');
end $$;

-- Whether this project still needs a founder (so the app can offer the claim step).
create or replace function public.founder_status_oneos() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'has_founder', exists (select 1 from public.members_oneos where is_founder),
    'can_claim', not exists (select 1 from public.members_oneos where is_founder)
                 and exists (select 1 from public.profiles where id = auth.uid() and team_role = 'Owner'))
$$;

-- Founder adds an existing account to a workspace.
create or replace function public.add_member_oneos(p_email text, p_workspace text, p_role text) returns uuid
language plpgsql security definer set search_path = public, auth as $$
declare target uuid;
begin
  if not public.is_founder_oneos() then raise exception 'Only the founder can add people'; end if;
  if p_workspace not in ('hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine') then raise exception 'Unknown workspace'; end if;
  p_role := btrim(coalesce(p_role, ''));
  if length(p_role) < 2 or length(p_role) > 60 then raise exception 'Give a role between 2 and 60 characters'; end if;
  select id into target from auth.users where lower(email) = lower(btrim(p_email));
  if target is null then raise exception 'No account uses that email yet. They need to create one first.'; end if;
  insert into public.members_oneos (user_id, workspace, role) values (target, p_workspace, p_role)
  on conflict (user_id, workspace) do update set role = excluded.role
  where not public.members_oneos.is_founder;
  insert into public.audit_oneos (user_id, workspace, action, detail)
  values (auth.uid(), p_workspace, 'Added member', json_build_object('member', target, 'role', p_role));
  return target;
end $$;

create or replace function public.remove_member_oneos(p_user uuid, p_workspace text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_founder_oneos() then raise exception 'Only the founder can remove people'; end if;
  delete from public.members_oneos where user_id = p_user and workspace = p_workspace and not is_founder;
  insert into public.audit_oneos (user_id, workspace, action, detail)
  values (auth.uid(), p_workspace, 'Removed member', json_build_object('member', p_user));
end $$;

-- Founder's people list, with emails (emails never leave auth.users otherwise).
create or replace function public.list_members_oneos()
returns table (user_id uuid, email text, name text, workspace text, role text, is_founder boolean)
language sql stable security definer set search_path = public, auth as $$
  select m.user_id, u.email::text, coalesce(p.name, ''), m.workspace, m.role, m.is_founder
  from public.members_oneos m join auth.users u on u.id = m.user_id left join public.profiles_oneos p on p.id = m.user_id
  where public.is_founder_oneos()
  order by m.workspace, m.role
$$;

-- ---------- Approvals ----------
create or replace function public.decide_approval_oneos(p_id uuid, p_decision text, p_note text default null)
returns public.approvals_oneos
language plpgsql security definer set search_path = public as $$
declare a public.approvals_oneos;
begin
  if p_decision not in ('approved', 'declined') then raise exception 'Decision must be approved or declined'; end if;
  select * into a from public.approvals_oneos where id = p_id for update;
  if a.id is null then raise exception 'Approval not found'; end if;
  if not public.can_decide_oneos(a.workspace) then raise exception 'You can’t decide approvals in this workspace'; end if;
  if a.status <> 'pending' then raise exception 'Already %', a.status; end if;
  update public.approvals_oneos
     set status = p_decision, decided_by = auth.uid(), decided_at = now(), decision_note = nullif(btrim(coalesce(p_note, '')), '')
   where id = p_id returning * into a;
  insert into public.audit_oneos (user_id, workspace, action, detail)
  values (auth.uid(), a.workspace, initcap(p_decision) || ' approval', json_build_object('approval', a.id, 'title', a.title, 'amount', a.amount_label));
  return a;
end $$;

-- ---------- Live updates ----------
do $$
declare t text;
begin
  foreach t in array array['approvals_oneos', 'events_oneos', 'threads_oneos', 'messages_oneos', 'notifications_oneos'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------- Sample data (founder only, flagged is_sample, removable) ----------
create or replace function public.load_sample_data_oneos() returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  d date := (now() at time zone 'Asia/Kolkata')::date;
  t1 uuid; t2 uuid; t3 uuid; t4 uuid;
begin
  if not public.is_founder_oneos() then raise exception 'Only the founder can load sample data'; end if;
  perform public.clear_sample_data_oneos();

  insert into public.approvals_oneos (workspace, title, sub, kind, icon, amount_label, amount_inr, is_sample) values
    ('jetsetterss', 'Commission run — December', 'Jetsetterss · 214 advisors', 'Payout', 'wallet', '₹14.2L', 1420000, true),
    ('nivixpe', 'ESOP pool expansion', 'NivixPe · board resolution', 'Resolution', 'file', '8%', null, true),
    ('vimex', 'Service — TS09 EA 4412', 'Vimex · Innova, overdue', 'Spend', 'truck', '₹38K', 38000, true),
    ('dine', 'NYE waitlist at 40 restaurants', 'Dine Space · offer change', 'Offer', 'utensils', '40', null, true),
    ('dine', 'Admin access for Kavya R.', 'Dine Space · business admin', 'Access', 'shield', 'Role', null, true);

  insert into public.events_oneos (workspace, owner_id, title, starts_at, minutes, location, people, note, is_call, is_sample) values
    ('hq', me, 'Daily brief with ONE AI', (d + time '09:00') at time zone 'Asia/Kolkata', 30, 'Phone', '{}', '3 decisions waiting.', false, true),
    ('nivixpe', me, 'Board prep with CFO', (d + time '10:30') at time zone 'Asia/Kolkata', 45, 'NivixPe office · Room 2', '{"Arjun K.","Meera S."}', 'Bring Q4 burn and runway slides.', false, true),
    ('jetsetterss', me, 'Creative review — Monsoon Escapes', (d + time '11:30') at time zone 'Asia/Kolkata', 60, 'Studio', '{"Zoya F."}', null, false, true),
    ('nivixpe', me, 'Aurora diligence call', (d + time '14:00') at time zone 'Asia/Kolkata', 60, 'Google Meet', '{"Priya M."}', 'Open points: 1× preference, 8% ESOP top-up.', true, true),
    ('vimex', me, 'Fleet ops check-in', (d + time '16:30') at time zone 'Asia/Kolkata', 30, 'Google Meet', '{"Imran H."}', null, true, true),
    ('personal', me, 'Evening run · 8 km', (d + time '18:30') at time zone 'Asia/Kolkata', 60, 'KBR Park', '{}', null, false, true),
    ('vimex', me, 'Fleet ops stand-up', (d + 1 + time '09:30') at time zone 'Asia/Kolkata', 30, 'Google Meet', '{"Dispatch"}', null, true, true),
    ('jetsetterss', me, 'Vistara Holidays renewal', (d + 1 + time '15:30') at time zone 'Asia/Kolkata', 45, 'Zoom', '{"Arvind S."}', null, true, true),
    ('dine', me, 'Chennai launch review', (d + 2 + time '11:00') at time zone 'Asia/Kolkata', 60, 'Dine Space HQ', '{"Kavya R."}', null, false, true),
    ('vimex', me, 'Zentech QBR', (d + 3 + time '10:00') at time zone 'Asia/Kolkata', 90, 'Zentech, HITEC City', '{"Neha G."}', null, false, true),
    ('dine', me, 'NYE ops war-room', (d + 4 + time '11:00') at time zone 'Asia/Kolkata', 120, 'Dine Space HQ', '{"Support leads"}', null, false, true);

  insert into public.threads_oneos (workspace, contact_name, contact_org, subject, channel, unread, is_sample) values
    ('nivixpe', 'Priya M.', 'Aurora Ventures', 'Term sheet v3 — two open points', 'Email', true, true) returning id into t1;
  insert into public.threads_oneos (workspace, contact_name, contact_org, subject, channel, unread, is_sample) values
    ('jetsetterss', 'Arvind S.', 'Vistara Holidays', 'Renewal pricing for 2027', 'Email', true, true) returning id into t2;
  insert into public.threads_oneos (workspace, contact_name, contact_org, subject, channel, unread, is_sample) values
    ('vimex', 'Neha G.', 'Zentech', 'Adding 60 more cabs from Jan', 'WhatsApp', false, true) returning id into t3;
  insert into public.threads_oneos (workspace, contact_name, contact_org, subject, channel, unread, is_sample) values
    ('dine', 'Harpreet S.', 'The Saffron Room', 'NYE featured slot', 'WhatsApp', false, true) returning id into t4;
  insert into public.messages_oneos (thread_id, from_me, body, status, sent_by, is_sample, created_at) values
    (t1, true, 'Sharing our redlines on v2. Main asks: ESOP top-up and board composition.', 'sent', me, true, now() - interval '2 days'),
    (t1, false, 'Thanks — we’ll take these to the partners on Wednesday.', 'received', null, true, now() - interval '1 day'),
    (t1, false, 'Counsel has gone through v3. We can move on the ESOP top-up but would like to keep the 1× preference. Can we close on Monday?', 'received', null, true, now() - interval '3 hours'),
    (t2, false, 'Sharing revised rates for the summer block. We’d like a 3-year commitment this time.', 'received', null, true, now() - interval '4 hours'),
    (t3, false, 'Our Pune office opens in January; can Vimex cover the same SLA there? About 60 cabs.', 'received', null, true, now() - interval '1 day'),
    (t4, false, 'We would love the top slot for New Year’s Eve. Happy to fund the offer.', 'received', null, true, now() - interval '1 day');
  update public.threads_oneos set unread = false where id in (t3, t4);

  insert into public.notifications_oneos (workspace, title, sub, icon, tone, link, is_sample) values
    ('jetsetterss', 'Commission run is ready', 'Jetsetterss · needs fingerprint', 'wallet', 'jetsetterss', '/approvals', true),
    ('vimex', 'Trip VX-2280 delayed', 'Vimex · 22 min behind', 'alert', 'critical', '/vimex/trips/vx-2280', true),
    ('nivixpe', 'Term sheet v3 redlines', 'NivixPe · from counsel', 'file', 'nivixpe', '/nivixpe/investors/aurora-ventures', true),
    ('dine', 'P1 ticket — double charge', 'Dine Space · support', 'alert', 'warning', '/dine/support', true);

  insert into public.contacts_oneos (workspace, name, org, stage, next_on, is_sample) values
    ('nivixpe', 'Priya M.', 'Aurora Ventures', 'Term sheet', d + 1, true), ('jetsetterss', 'Arvind S.', 'Vistara Holidays', 'Renewal', d + 3, true),
    ('vimex', 'Neha G.', 'Zentech Systems', 'Expansion', d + 11, true), ('dine', 'Harpreet S.', 'The Saffron Room', 'Feature deal', d + 13, true);
  insert into public.projects_oneos (workspace, name, owner_name, progress, is_sample) values
    ('nivixpe', 'Series A close', 'You', 72, true), ('dine', 'Dine Space Chennai launch', 'Kavya', 58, true),
    ('vimex', 'EV pilot — 40 vehicles', 'Imran', 35, true), ('jetsetterss', 'Summer campaign plan', 'You', 20, true);
  insert into public.documents_oneos (workspace, name, note, is_sample) values
    ('nivixpe', 'Aurora term sheet v3.pdf', 'Shared with counsel', true), ('jetsetterss', 'Atlas DMC renewal.docx', '', true),
    ('vimex', 'Zentech MSA.pdf', 'Signed', true), ('dine', 'Chennai launch plan.key', '', true);

  insert into public.investors_nivixpe (name, lead_contact, stage, ticket_inr, next_step, is_sample) values
    ('Aurora Ventures', 'Priya M.', 'Term sheet', 450000000, 'Agree preference', true), ('Kestrel Capital', 'Partner call', 'Diligence', 250000000, 'Send data room', true),
    ('Banyan Growth', 'Intro via board', 'First meeting', 200000000, 'Book meeting', true), ('Northgate', 'Angel syndicate', 'Diligence', 80000000, 'Share model', true);
  insert into public.filings_nivixpe (name, regulator, due_on, status, is_sample) values
    ('PA renewal', 'RBI', d + 18, 'Docs missing', true), ('Quarterly MIS', 'RBI', d + 23, 'Drafting', true),
    ('SOC 2 Type II', 'Auditor', d + 67, 'On track', true), ('DPDP notice', 'MeitY', d + 98, 'Filed', true);
  insert into public.roadmap_nivixpe (feature, quarter, progress, is_sample) values
    ('UPI Autopay v2', 'Q1', 80, true), ('Merchant dashboard redesign', 'Q1', 55, true), ('Cross-border payouts', 'Q2', 20, true), ('Smart routing', 'Q2', 35, true);
  insert into public.incidents_nivixpe (title, severity, started_at, resolved_minutes, is_sample) values
    ('Settlement delay — Axis', 'High', now() - interval '3 days', 18, true), ('Webhook retries spike', 'Medium', now() - interval '8 days', 6, true);
  insert into public.board_items_nivixpe (kind, title, on_date, status, is_sample) values
    ('Meeting', 'Q4 board meeting', d + 16, 'Planned', true), ('Resolution', 'ESOP pool expansion', d - 5, 'To sign', true), ('Resolution', 'Bank mandate update', d - 10, 'To sign', true);
  insert into public.deals_nivixpe (merchant, segment, stage, annual_volume_inr, is_sample) values
    ('Zestly Foods', 'QSR · 420 outlets', 'Contract', 94000000, true), ('UrbanKart', 'E-commerce', 'Pilot', 71000000, true), ('Medivia', 'Pharmacy chain', 'Pricing', 48000000, true);
  insert into public.metrics_nivixpe (page, label, value, delta, sort, is_sample) values
    ('/nivixpe', 'Monthly volume', '₹412Cr', '+18% vs Nov', 1, true), ('/nivixpe', 'Merchants live', '2,184', '+126 this month', 2, true),
    ('/nivixpe', 'Runway', '22 mo', 'at current burn', 3, true), ('/nivixpe', 'Uptime', '99.98%', '30-day', 4, true);

  insert into public.partners_jetsetterss (name, kind, bookings, renews_on, status, is_sample) values
    ('Vistara Holidays', 'Airline', 612, d + 120, 'Active', true), ('Taj Leisure', 'Hotel', 488, d + 200, 'Active', true),
    ('Atlas DMC', 'DMC', 301, d + 22, 'Renewal', true), ('Seabird Cruises', 'Cruise', 96, d + 340, 'New', true);
  insert into public.coupons_jetsetterss (code, discount, uses, status, is_sample) values
    ('MONSOON15', '15%', 842, 'Live', true), ('FIRSTTRIP', '₹1,500', 1204, 'Live', true), ('KASHMIR10', '10%', 216, 'Ending', true), ('STAFF50', '50%', 61, 'Leak risk', true);
  insert into public.merch_jetsetterss (item, price_inr, stock_pct, is_sample) values
    ('Passport wallet', 899, 18, true), ('Carry-on tag set', 349, 64, true), ('Neck pillow', 1199, 41, true), ('Travel journal', 599, 12, true);
  insert into public.commissions_jetsetterss (payee, period, bookings, amount_inr, status, is_sample) values
    ('Ananya R.', 'Dec', 64, 192000, 'Awaiting you', true), ('Karthik V.', 'Dec', 52, 156000, 'Awaiting you', true),
    ('Atlas DMC', 'Dec', 301, 240000, 'Awaiting you', true), ('Zoya F.', 'Dec', 41, 123000, 'Disputed', true);
  insert into public.signals_jetsetterss (title, detail, tone, is_sample) values
    ('Bali fares down 12%', 'IndiGo added daily non-stop', 'good', true), ('Competitor sale — Goa', '20% off till Dec 31', 'warning', true),
    ('Visa-free Thailand extended', 'Through 2027', 'info', true);
  insert into public.metrics_jetsetterss (page, label, value, delta, sort, is_sample) values
    ('/jetsetterss', 'Bookings (Dec)', '3,912', '+22% vs Nov', 1, true), ('/jetsetterss', 'Marketing ROI', '4.6×', 'blended', 2, true),
    ('/jetsetterss', 'CAC', '₹1,240', '−9%', 3, true), ('/jetsetterss', 'Partners live', '86', '+7', 4, true);

  insert into public.vehicles_vimex (reg_no, model, city, health, status, is_sample) values
    ('TS09 EB 7781', 'Ertiga', 'Hyderabad', 92, 'On trip', true), ('TS09 EA 4412', 'Innova', 'Hyderabad', 48, 'Service due', true),
    ('TS07 UB 1180', 'Tata Ace', 'Hyderabad', 71, 'On trip', true), ('KA01 MK 2290', 'Dzire', 'Bengaluru', 85, 'Idle', true);
  insert into public.drivers_vimex (name, city, trips, rating, status, is_sample) values
    ('Ravi K.', 'Hyderabad', 1842, 4.9, 'On trip', true), ('Salim A.', 'Hyderabad', 1210, 4.8, 'On trip', true), ('Prakash N.', 'Bengaluru', 960, 4.6, 'Delayed', true);
  insert into public.customers_vimex (name, trips_month, revenue_month_inr, health, is_sample) values
    ('Zentech Systems', 3120, 3800000, 'Healthy', true), ('Orbit Logistics', 1940, 2900000, 'Healthy', true), ('Medline Labs', 820, 1100000, 'Late payer', true);
  insert into public.trips_vimex (code, route, driver_name, vehicle_reg, customer, fare_inr, eta_minutes, status, is_sample) values
    ('VX-2291', 'HITEC City → Airport', 'Ravi K.', 'TS09 EB 7781', 'Zentech Systems', 1240, 18, 'On route', true),
    ('VX-2288', 'Gachibowli → Kondapur', 'Salim A.', 'TS07 UB 1180', 'Orbit Logistics', 420, 6, 'On route', true),
    ('VX-2280', 'Warehouse run', 'Prakash N.', 'KA01 MK 2290', 'Medline Labs', 980, 22, 'Delayed', true);
  insert into public.invoices_vimex (number, customer, amount_inr, due_on, status, is_sample) values
    ('INV-1182', 'Zentech Systems', 640000, d - 3, 'Paid', true), ('INV-1176', 'Medline Labs', 410000, d - 12, 'Overdue', true), ('INV-1171', 'Orbit Logistics', 890000, d + 9, 'Sent', true);
  insert into public.fuel_logs_vimex (vehicle_reg, litres, amount_inr, idle_minutes, logged_on, is_sample) values
    ('TS09 EA 4412', 48, 4860, 58, d, true), ('KA01 MK 2290', 36, 3650, 47, d, true), ('TS07 UB 1180', 30, 3040, 42, d, true);
  insert into public.metrics_vimex (page, label, value, delta, sort, is_sample) values
    ('/vimex', 'Trips today', '1,284', '+6% vs last Mon', 1, true), ('/vimex', 'Fleet utilisation', '87%', '412 of 474', 2, true),
    ('/vimex', 'On-time', '94.1%', '7-day', 3, true), ('/vimex', 'Revenue (Dec)', '₹2.3Cr', '+11%', 4, true);

  insert into public.restaurants_dine (name, cuisine, city, covers_month, rating, plan, commission_pct, is_sample) values
    ('The Saffron Room', 'North Indian', 'Hyderabad', 2410, 4.7, 'Dine Pro', 8, true), ('Koi & Kin', 'Pan-Asian', 'Bengaluru', 1980, 4.6, 'Dine Pro', 8, true),
    ('Olive Courtyard', 'Mediterranean', 'Mumbai', 1744, 4.5, 'Dine Basic', 10, true);
  insert into public.offers_dine (title, restaurants, redemptions, ends_on, status, is_sample) values
    ('NYE early bird 20%', 40, 3812, d + 8, 'Live', true), ('Weekday lunch ₹299', 210, 9406, d + 40, 'Live', true), ('Dessert on us', 64, 1120, d + 3, 'Ending', true);
  insert into public.cities_dine (name, restaurants, reservations_month, status, launch_on, is_sample) values
    ('Hyderabad', 412, 16200, 'Live', null, true), ('Bengaluru', 366, 13900, 'Live', null, true), ('Mumbai', 298, 10400, 'Live', null, true),
    ('Pune', 140, 4100, 'Live', null, true), ('Chennai', 64, 0, 'Launching', d + 28, true), ('Delhi NCR', 46, 0, 'Signing', null, true);
  insert into public.payouts_dine (restaurant, gross_inr, net_inr, due_on, status, is_sample) values
    ('The Saffron Room', 410000, 380000, d + 8, 'Scheduled', true), ('Koi & Kin', 340000, 310000, d + 8, 'Scheduled', true), ('Bombay Brasserie', 120000, 110000, d + 8, 'Bank mismatch', true);
  insert into public.tickets_dine (title, requester, priority, status, is_sample) values
    ('Refund — double charge', 'Diner · Hyderabad', 'P1', 'Open', true), ('Table not honoured', 'Koi & Kin', 'P2', 'Open', true), ('Menu update request', 'Olive Courtyard', 'P3', 'Waiting', true);
  insert into public.metrics_dine (page, label, value, delta, sort, is_sample) values
    ('/dine', 'Reservations (Dec)', '48,210', '+31%', 1, true), ('/dine', 'Restaurants live', '1,326', '+84', 2, true),
    ('/dine', 'GMV', '₹6.8Cr', '+19%', 3, true), ('/dine', 'Cities', '6', '2 launching', 4, true);

  insert into public.goals_personal (owner_id, title, progress, target, is_sample) values
    (me, 'Run a half marathon', 76, '21 km', true), (me, 'Read 24 books', 71, '24 books', true), (me, 'Two family trips', 50, '2 trips', true);
  insert into public.journal_personal (owner_id, title, body, is_sample) values
    (me, 'Clarity on Series A', 'Aurora feels right. Push for 1× pref.', true), (me, 'Team offsite ideas', 'Coorg, March, all four teams.', true);
  insert into public.trips_personal (owner_id, title, detail, starts_on, is_sample) values
    (me, 'Bengaluru — board meeting', '6E 512', d + 15, true), (me, 'Dubai — family', 'via Jetsetterss', d + 53, true);
  insert into public.contacts_personal (owner_id, name, note, next_on, is_sample) values
    (me, 'Amma', 'Call on Sundays', d + ((7 - extract(dow from d)::int) % 7), true), (me, 'Vikram (mentor)', 'Last met 5 weeks ago', d, true);

  insert into public.audit_oneos (user_id, workspace, action) values (me, 'hq', 'Loaded sample data');
end $$;

create or replace function public.clear_sample_data_oneos() returns void
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if not public.is_founder_oneos() then raise exception 'Only the founder can clear sample data'; end if;
  foreach t in array array['approvals_oneos', 'events_oneos', 'threads_oneos', 'notifications_oneos', 'contacts_oneos', 'projects_oneos', 'documents_oneos',
    'investors_nivixpe', 'filings_nivixpe', 'roadmap_nivixpe', 'incidents_nivixpe', 'board_items_nivixpe', 'deals_nivixpe', 'metrics_nivixpe',
    'partners_jetsetterss', 'coupons_jetsetterss', 'merch_jetsetterss', 'commissions_jetsetterss', 'signals_jetsetterss', 'metrics_jetsetterss',
    'vehicles_vimex', 'drivers_vimex', 'customers_vimex', 'trips_vimex', 'invoices_vimex', 'fuel_logs_vimex', 'metrics_vimex',
    'restaurants_dine', 'offers_dine', 'cities_dine', 'payouts_dine', 'tickets_dine', 'metrics_dine'] loop
    execute format('delete from public.%I where is_sample', t);
  end loop;
  delete from public.goals_personal where is_sample and owner_id = auth.uid();
  delete from public.journal_personal where is_sample and owner_id = auth.uid();
  delete from public.trips_personal where is_sample and owner_id = auth.uid();
  delete from public.contacts_personal where is_sample and owner_id = auth.uid();
end $$;

-- ---------- Who can call what ----------
revoke execute on function public.claim_founder_oneos(), public.founder_status_oneos(), public.add_member_oneos(text, text, text),
  public.remove_member_oneos(uuid, text), public.list_members_oneos(), public.decide_approval_oneos(uuid, text, text),
  public.load_sample_data_oneos(), public.clear_sample_data_oneos() from anon, public;
grant execute on function public.claim_founder_oneos(), public.founder_status_oneos(), public.add_member_oneos(text, text, text),
  public.remove_member_oneos(uuid, text), public.list_members_oneos(), public.decide_approval_oneos(uuid, text, text),
  public.load_sample_data_oneos(), public.clear_sample_data_oneos() to authenticated;

-- ONE OS reads the Jetsetterss tables through their own policies (team members only). Nothing about them changes here.
