# Jetsetterss Advisor Studio

A marketing CRM and advisor network for Jetsetterss: sell Shimla Squads and group trips, recruit and train advisors, and run Instagram and outreach campaigns from one place.

The UI is built from the Figma file "Jetsetterss-marketing-agent" (page **02 · CRM v2**). See [SCREENS.md](SCREENS.md) for every screen and its route.

## Run it

```bash
cd app
npm install
npm run dev
```

Open http://localhost:5173. Useful entry points:

- `/` the team dashboard
- `/become-an-advisor` the public advisor page
- `/sign-in` sign in, `/sign-up` create an account (the first account becomes the Owner)
- `/app` the advisor mobile app (shown in a phone frame on desktop)
- `/s/meera-rd` the public squad page an advisor shares

## Structure

```
app/src/
  index.css            design tokens from Figma (colours, type, radii) and shared classes
  store.tsx            data layer on Supabase (read, save, live updates)
  auth.tsx             email/password sign-in and profiles
  data.ts              shared types, stages, formatting helpers
  components/          Icon set, shared UI (Chip, KPI card, ruler ticks, hatched bars…), shell, modal/drawer
  screens/             CRM pages and public pages
  overlays/            modals and drawers, opened with ?modal=<name>
  app/                 the advisor mobile app
design/figma/          screenshots of every Figma frame
```

## Backend (Supabase)

Data and accounts live in the Supabase project **CRM** (`zdnllnjoqqraigxqjool`, Mumbai). The schema, security
rules and functions are in `supabase/migrations`; auth settings in `supabase/config.toml`.

- **Sign-in:** email and password (`app/src/auth.tsx`). No confirmation email, so sign-up works straight away.
  "Forgot password?" sends a reset link by email.
- **Roles:** set by the database, never by the app. The first account is the **Owner**; people invited from
  Settings → Team join the team with that role when they sign up with that email; everyone else is an
  **advisor**. Only an owner or admin can change roles, and the last owner can't be removed.
- **Who sees what** (row-level security): the team sees and edits everything; an advisor sees their own leads,
  the squads and squads they host, and their own notifications.
- **Public pages** work signed out through three functions only: `get_public_squad` (no traveller names),
  `hold_seat` and `apply_as_advisor`.
- **Live:** changes by anyone appear on every open screen (Supabase Realtime). The app's data layer is
  `app/src/store.tsx`; database types are generated into `app/src/db.types.ts`.

```bash
supabase db push                                                  # apply new migrations
supabase config push --project-ref zdnllnjoqqraigxqjool           # apply auth settings
supabase gen types typescript --linked --schema public > app/src/db.types.ts
```

The app uses the project's publishable key, which is safe in browser code; never put the secret key in the app.
Supabase's built-in email sends only a few emails an hour, so password-reset emails can be delayed until a
custom SMTP provider (for example Resend) is added in the Supabase dashboard.

## Email (Resend) and edge functions

Edge functions in `supabase/functions` send email through Resend. They are deployed; they start sending as soon
as the keys below are added. Until then everything still works and each email is logged as "skipped".

| Function | What it sends | Called by |
|---|---|---|
| `team-invite` | Invite email with a sign-up link (email prefilled) | Settings → Team → Invite (owners/admins) |
| `alerts` | Instant email when someone holds a seat on a squad page or applies to be an advisor | Database trigger on `notifications` |
| `daily-summary` | 9:00 IST summary: new leads, follow-ups, quotes, seats left, deposits due, applications | `pg_cron` daily, or "Send me today's summary" in Settings |
| `broadcast` | Resend Broadcast to all advisors, clients with an email, or the team (with unsubscribe) | Campaigns → Email broadcasts |
| `email-status` | Whether email is set up, plus the latest sends | Settings → Email |

Alerts and the daily summary go to people who turned on email notifications in their profile. Sign-in emails
(password reset, email change, password changed) also go through Resend with the branded templates in
`supabase/templates`.

**Now:** email is on, sending as `Jetsetterss <hello@updates.sangavo.com>` (the verified Resend domain). To move to
a Jetsetterss domain, verify it in Resend and run the script again with the new `EMAIL_FROM`.

**Turn it on** after verifying your sending domain at https://resend.com/domains and signing in to the
Supabase CLI with `supabase login`. Run from the repository root:

```bash
bash supabase/setup-email.sh
```

It asks for `RESEND_API_KEY` (a Full access key, needed for broadcasts), `EMAIL_FROM`
(e.g. `Jetsetterss <hello@jetsetterss.com>`) and an optional `EMAIL_REPLY_TO`. It checks that the domain can
send in Resend, applies the branded Supabase SMTP settings, and stores the Edge Function secrets. The key is
entered at a hidden prompt and kept out of the repository. After activation, use Settings → Email →
Send me today's summary to check delivery. Optional secret `APP_URL` changes where email links point.

The database calls the functions through `public.call_edge_function`, using a URL and shared secret kept in
Supabase Vault (`project_url`, `functions_secret`, already set). Redeploy functions after editing them:

```bash
supabase functions deploy --project-ref zdnllnjoqqraigxqjool --use-api
```

The ONE OS migrations (`*_oneos_*.sql`) belong to the unified CRM that shares this Supabase project; keep them
in `supabase/migrations` so `supabase db push` sees the full history.

## Android app

The same build is wrapped as an Android app with Capacitor (`app/capacitor.config.ts`, project in `app/android`).
It opens at sign-in; advisors land in the advisor app and the team in the dashboard. It uses the same Supabase
backend as the website.

```bash
cd app
npm run android:apk       # builds the web app, syncs it into Android, builds the APK
npm run android:install   # installs it on a phone connected with USB debugging (adb)
```

Anyone can install it from https://jetsetterss-advisor-studio.vercel.app/get-app (linked from sign-in and
Become an advisor).

**Releasing an update** (from `app/`, with a clean working tree):

```bash
npm run android:release -- "First change" "Second change"
```

This raises the version (1.2.2 → 1.2.3), builds the APK into `app/public/downloads/jetsetterss.apk`, commits and
pushes (Vercel deploys it), waits until the website serves the new file, then calls
`announce_app_release()`. Everyone with an account gets an in-app alert, everyone with email on gets an
"app is ready" email from Resend with the download link, and older apps show an **Update** banner at the top.
Each version is announced once. Options: `VERSION=1.3.0` picks the version; `NO_ANNOUNCE=1` releases quietly
(announce later with `npm run android:announce`); `npm run android:announce -- test you@example.com` sends one
test copy and records nothing. Releases are in the `app_releases` table.

`npm run android:publish` alone just rebuilds the APK into the download folder, with no version change or emails.

The APK lands at `app/android/app/build/outputs/apk/debug/app-debug.apk`. Needs Java 21 and the Android SDK
(`ANDROID_HOME`). The Android back button closes an open sheet or modal first, then goes back, and leaves the
app from a home screen.

## Deploys

The GitHub repo is connected to the Vercel project `jetsetterss-advisor-studio` (root directory `app`).
Every push to `main` deploys to https://jetsetterss-advisor-studio.vercel.app.


