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
- `/sign-in` sign in (tap a sample account: Kunal for the team dashboard, Meera for the advisor app)
- `/app` the advisor mobile app (shown in a phone frame on desktop)
- `/s/meera-rd` the public squad page an advisor shares

## Structure

```
app/src/
  index.css            design tokens from Figma (colours, type, radii) and shared classes
  data.ts              sample data taken from the Figma screens
  components/          Icon set, shared UI (Chip, KPI card, ruler ticks, hatched bars…), shell, modal/drawer
  screens/             CRM pages and public pages
  overlays/            modals and drawers, opened with ?modal=<name>
  app/                 the advisor mobile app
design/figma/          screenshots of every Figma frame
```

## Saving

Everything you do in the app is saved in your browser (localStorage) and shows on every screen:
new leads, stage moves, WhatsApp messages, quotes, squads, deposit links, review requests, clients,
posts, campaigns, advisor invites and applications, notification read state and settings.
Settings → Data → "Reset sample data" puts the sample data back. The store lives in `app/src/store.tsx`.
There is no server yet, so data stays on the device it was entered on.

## Sign-in

Dashboard and advisor-app pages need an account (`app/src/auth.tsx`). Sign-in is phone number → 6-digit code;
new numbers set up a profile at `/welcome`. Accounts and sessions are kept in the browser, separate from the
sample data, and the code is shown on screen until WhatsApp is connected. Moving accounts to a real backend
(for example Supabase phone or email sign-in) only means swapping the functions in `auth.tsx`.

## Android app

The same build is wrapped as an Android app with Capacitor (`app/capacitor.config.ts`, project in `app/android`).
It opens at sign-in; advisors land in the advisor app and the team in the dashboard. Data is saved on the phone.

```bash
cd app
npm run android:apk       # builds the web app, syncs it into Android, builds the APK
npm run android:install   # installs it on a phone connected with USB debugging (adb)
```

Anyone can install it from https://jetsetterss-advisor-studio.vercel.app/get-app (linked from sign-in and
Become an advisor). To update that download, run `npm run android:publish` (builds the APK and copies it to
`app/public/downloads/jetsetterss.apk`), then commit and push; Vercel deploys it.

The APK lands at `app/android/app/build/outputs/apk/debug/app-debug.apk`. Needs Java 21 and the Android SDK
(`ANDROID_HOME`). The Android back button closes an open sheet or modal first, then goes back, and leaves the
app from a home screen.

## Deploys

The GitHub repo is connected to the Vercel project `jetsetterss-advisor-studio` (root directory `app`).
Every push to `main` deploys to https://jetsetterss-advisor-studio.vercel.app.

All names and numbers are sample data. The ₹11,999–13,499 Shimla Squad price is a draft that still needs costing.
