# ONE OS backend (Supabase)

ONE OS uses the **CRM** Supabase project (`zdnllnjoqqraigxqjool`, Mumbai), the same project as the Jetsetterss advisor studio.
One account works in both apps. ONE OS only **adds** objects; it never changes a Jetsetterss table, function, policy or trigger.

## Naming: one suffix per owner

| Suffix | What | Examples |
|---|---|---|
| *(none)* | Jetsetterss studio — existing tables, read by ONE OS as-is | `campaigns`, `leads`, `clients`, `squads`, `profiles` |
| `_oneos` | Shared core | `members_oneos`, `profiles_oneos`, `approvals_oneos`, `events_oneos`, `threads_oneos`, `messages_oneos`, `notifications_oneos`, `contacts_oneos`, `projects_oneos`, `documents_oneos`, `chat_messages_oneos`, `audit_oneos` |
| `_nivixpe` | NivixPe | `investors_`, `filings_`, `roadmap_`, `incidents_`, `board_items_`, `deals_`, `metrics_` |
| `_jetsetterss` | Jetsetterss modules the studio doesn't have | `partners_`, `coupons_`, `merch_`, `commissions_`, `signals_`, `metrics_` |
| `_vimex` | Vimex | `vehicles_`, `drivers_`, `customers_`, `trips_`, `invoices_`, `fuel_logs_`, `metrics_` |
| `_dine` | Dine Space | `restaurants_`, `offers_`, `cities_`, `payouts_`, `tickets_`, `metrics_` |
| `_personal` | Private to each person | `goals_`, `journal_`, `trips_`, `contacts_` |

Amounts are stored in rupees (`numeric`); the app shows them as K / L / Cr. Key numbers per page live in `metrics_<company>` (`page`, `label`, `value`, `delta`, `sort`).

## Who sees what (row level security on every table)

- **Founder** (one person, `members_oneos.is_founder`): every workspace.
- **Members**: only the workspaces they were added to, with a role. `Founder`, `Owner` or `Admin` roles can approve and delete in that workspace.
- **Personal** tables and personal calendar events: the owner only — not even the founder.
- **Signed-out visitors**: nothing, except `setup_open_oneos()` (is the first-time setup still open? yes/no).
- **Jetsetterss tables** keep their own rules: ONE OS shows them only to Jetsetterss team members.
- Approvals change only through `decide_approval_oneos()`, which writes `audit_oneos`.

## First-time setup

1. Create the first account (ONE OS sign-in → "Create the first account", or the Jetsetterss studio). The Jetsetterss trigger makes the first account the **Owner**.
2. Sign in to ONE OS → **Become the founder** (`claim_founder_oneos()`, Owner only, once).
3. Choose **Start empty** or **Load sample data** (`load_sample_data_oneos()`; rows are flagged `is_sample` and removed with `clear_sample_data_oneos()` — Settings → Data and access).
4. Add people: Settings → **People and access** (`add_member_oneos(email, workspace, role)`). They need an account first.

## Things to know

- **Shared accounts.** Every new account gets a Jetsetterss `profiles` row from the studio's `handle_new_user` trigger (role `advisor`). ONE OS therefore never signs people up after setup; the founder adds existing accounts.
- **Password reset** emails link to the Jetsetterss studio (the project's site URL). The new password works in both apps.
- **Inbox replies** to Email threads send through Resend once its key is set; WhatsApp replies stay queued (no provider yet). ONE AI answers are canned demo replies.
- **Demo mode** ("Explore the demo") never touches the database.

## Email (Resend)

ONE OS sends email through the `oneos-mail` edge function, reusing the Jetsetterss studio's Resend client and the database bridge `call_edge_function()` (Vault secrets `project_url`, `functions_secret`).

| When | Who gets it |
|---|---|
| You reply in an **Email** thread | The contact (`threads_oneos.contact_email`), with your email as reply-to. The message turns *sent* or *not sent* with the reason. WhatsApp replies stay queued. |
| The founder adds someone to a business | That person |
| Someone requests an approval | The founder and that business's Founder/Owner/Admin members (not the requester) |
| An approval is decided | The person who asked |
| Settings → Send a test email | The founder |

People can turn these off in Settings → Notifications → Email me (`profiles_oneos.prefs.email_alerts`). Sample data never sends email. Every attempt is in `email_log_oneos` (founder only), and Settings shows the latest status.

**To switch it on** set the function secrets once (shared with the studio):

```
supabase secrets set RESEND_API_KEY=re_... EMAIL_FROM="ONE OS <hello@your-verified-domain>" --project-ref zdnllnjoqqraigxqjool
```

Optional: `EMAIL_FROM_ONEOS` (a different ONE OS sender), `EMAIL_REPLY_TO`, `ONEOS_URL` (links in emails; default the Vercel site). The sender's domain must be verified in Resend.

## Migrations

All migrations live in `supabase/migrations/` and are shared with the Jetsetterss studio (copies kept identical in both checkouts):

```
20261223090000_crm_schema.sql            Jetsetterss
20261223093000_lock_down_functions.sql   Jetsetterss
20261223120000_oneos_core.sql            ONE OS core + personal + RLS
20261223120100_oneos_companies.sql       NivixPe / Jetsetterss extras / Vimex / Dine + RLS
20261223120200_oneos_functions.sql       founder, members, approvals, realtime, sample data
20261223121000_oneos_hardening.sql       grants, setup_open_oneos()
20261223130000_email_and_broadcasts.sql  Jetsetterss
20261223140000_oneos_email.sql           ONE OS email triggers, delivery status, email log
20261223141000_oneos_email_fix.sql       no self-emails when the founder sets up
```

Before `supabase db push`, make sure your folder has every version the remote has (`supabase migration list --linked`).
Regenerate types after a schema change: `supabase gen types typescript --linked --schema public > one-os/src/lib/db.types.ts`.

## Configuration

The app falls back to the CRM project URL and publishable key. To point at another project, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (see `.env.example`). The publishable key is safe in the client; never ship the secret key.
