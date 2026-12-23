-- Security fixes from the 24 Dec audit. Anyone can sign up and becomes an advisor, so "advisor" means "a stranger
-- with a mailbox": advisors now see only what their own work needs.

-- 1. Settings: advisors read the programme numbers and public business details only. Everything else
--    (email sync state, internal toggles) is team-only.
drop policy if exists "settings readable when signed in" on public.app_settings;
create policy "settings readable" on public.app_settings for select to authenticated
  using ((select public.is_team()) or key in ('deposit', 'seatBonus', 'balanceDays', 'marginMin', 'marginMax',
                                              'payoutDay', 'biz', 'bizEmail', 'waNumber', 'igMain', 'igAdv'));

-- 2. Notifications: only the team (and the database's own public-page functions) can ask for an email alert,
--    and every link stays inside the app.
drop policy if exists "signed in can notify" on public.notifications;
create policy "signed in can notify" on public.notifications for insert to authenticated
  with check (
    (select public.is_team())
    or ((recipient_id = (select auth.uid()) or recipient_id is null)
        and email_alert = false and link ~ '^/[A-Za-z0-9/_?=&.-]*$' and link !~ '^//')
  );

-- 3. People: advisors see themselves and the team, not each other's emails, phones or UPI IDs.
drop policy if exists "profiles readable when signed in" on public.profiles;
create policy "profiles readable" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_team()) or role = 'team');

-- 4. Invites become team access only once the invited address is confirmed, so nobody can sign up first
--    with someone else's invited email and keep the account.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  inv public.team_invites;
  first_account boolean;
  claim boolean;
begin
  select not exists (select 1 from public.profiles) into first_account;
  select * into inv from public.team_invites where email = lower(new.email);
  claim := inv.email is not null and new.email_confirmed_at is not null;   -- e.g. created already confirmed by an admin
  insert into public.profiles (id, email, name, phone, city, niche, role, team_role)
  values (
    new.id, lower(new.email),
    coalesce(nullif(meta ->> 'name', ''), coalesce(inv.name, ''), split_part(new.email, '@', 1)),
    nullif(meta ->> 'phone', ''),
    coalesce(meta ->> 'city', ''),
    nullif(meta ->> 'niche', ''),
    case when first_account or claim then 'team' else 'advisor' end,
    case when first_account then 'Owner' when claim then inv.team_role else null end
  );
  if claim then delete from public.team_invites where email = inv.email; end if;
  return new;
end $$;

create or replace function public.claim_invite_on_confirm() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv public.team_invites;
begin
  if new.email_confirmed_at is null or old.email_confirmed_at is not null then return new; end if;
  select * into inv from public.team_invites where email = lower(new.email);
  if inv.email is null then return new; end if;
  perform set_config('jetsetterss.claiming_invite', 'on', true);   -- lets the role guard allow this one change
  update public.profiles set role = 'team', team_role = inv.team_role where id = new.id and role = 'advisor';
  perform set_config('jetsetterss.claiming_invite', 'off', true);
  delete from public.team_invites where email = inv.email;
  return new;
end $$;
drop trigger if exists on_auth_user_confirmed_claim_invite on auth.users;
create trigger on_auth_user_confirmed_claim_invite after update of email_confirmed_at on auth.users
  for each row execute function public.claim_invite_on_confirm();
revoke all on function public.claim_invite_on_confirm() from public, anon, authenticated;

-- 5. Roles: only an Owner can make or remove an Owner (an Admin could promote themselves before).
create or replace function public.guard_profile_roles() returns trigger
language plpgsql security definer set search_path = public as $$
declare me_owner boolean;
begin
  if (new.role is distinct from old.role or new.team_role is distinct from old.team_role) then
    if current_setting('jetsetterss.claiming_invite', true) = 'on' then
      if new.team_role = 'Owner' then raise exception 'Invites cannot grant owner'; end if;
      return new;
    end if;
    if not public.is_team_admin() then
      raise exception 'Only a team owner or admin can change roles';
    end if;
    me_owner := exists (select 1 from public.profiles where id = auth.uid() and team_role = 'Owner');
    if (new.team_role = 'Owner') is distinct from (old.team_role = 'Owner') and not me_owner then
      raise exception 'Only an owner can make or remove owners';
    end if;
    if old.team_role = 'Owner' and new.team_role is distinct from 'Owner'
       and (select count(*) from public.profiles where team_role = 'Owner') <= 1 then
      raise exception 'The team needs at least one owner';
    end if;
  end if;
  if new.email is distinct from old.email then new.email := old.email; end if;
  return new;
end $$;

-- 6. Public pages: cap field sizes and stop one person (or a script) filling a squad or flooding the team.
create or replace function public.hold_seat(p_slug text, p_name text, p_phone text, p_people int) returns json
language plpgsql security definer set search_path = public as $$
declare
  s public.squads;
  left_seats int;
  held int;
  i int;
  lead_id uuid;
  digits text;
begin
  p_name := btrim(coalesce(p_name, ''));
  p_phone := btrim(coalesce(p_phone, ''));
  digits := regexp_replace(p_phone, '\D', '', 'g');
  if length(p_name) < 2 or length(p_name) > 80 then raise exception 'Please add your name'; end if;
  if length(digits) < 10 or length(p_phone) > 20 then raise exception 'Add a 10-digit WhatsApp number'; end if;
  p_people := greatest(1, least(coalesce(p_people, 1), 12));
  select * into s from public.squads where slug = p_slug and is_public for update;
  if s.id is null then raise exception 'This squad is no longer open'; end if;
  if exists (select 1 from public.travellers t where t.squad_id = s.id
             and right(regexp_replace(coalesce(t.phone, ''), '\D', '', 'g'), 10) = right(digits, 10)) then
    raise exception 'This number already holds a seat on this squad. We’ll be in touch on WhatsApp.';
  end if;
  if (select count(*) from public.leads where source = 'Squad page' and destination is not distinct from s.to_city
      and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Lots of people are holding seats right now. Please try again in a few minutes.';
  end if;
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
declare digits text;
begin
  p_name := btrim(coalesce(p_name, ''));
  p_phone := btrim(coalesce(p_phone, ''));
  digits := regexp_replace(p_phone, '\D', '', 'g');
  if length(p_name) < 2 or length(p_name) > 80 then raise exception 'Please add your name'; end if;
  if length(digits) < 10 or length(p_phone) > 20 then raise exception 'Add a 10-digit WhatsApp number'; end if;
  if exists (select 1 from public.advisor_applications a
             where right(regexp_replace(coalesce(a.phone, ''), '\D', '', 'g'), 10) = right(digits, 10)
               and a.created_at > now() - interval '1 day') then
    raise exception 'We already have your application. We’ll be in touch on WhatsApp.';
  end if;
  if (select count(*) from public.advisor_applications where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Lots of applications are coming in right now. Please try again in a few minutes.';
  end if;
  insert into public.advisor_applications (name, phone, city, people, instagram, source)
  values (p_name, p_phone, left(btrim(coalesce(p_city, '')), 80), left(p_people, 20), left(nullif(btrim(coalesce(p_instagram, '')), ''), 60), 'application');
  insert into public.notifications (kind, icon, tone, title, sub, link, email_alert)
  values ('Advisors', 'users', 'white', 'New advisor application',
          p_name || coalesce(', ' || nullif(btrim(p_city), ''), '') || ' · ' || p_phone, '/advisors', true);
end $$;
grant execute on function public.hold_seat(text, text, text, int), public.apply_as_advisor(text, text, text, text, text) to anon, authenticated;
