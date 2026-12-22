# Jetsetterss Advisor Studio: screens list

Source: Figma file "Jetsetterss-marketing-agent", page **02 · CRM v2 (Behance direction)**, UI/UX v2 dated 20 Dec 2026.
Screenshots of every Figma frame are in [`design/figma/`](design/figma/).

The Figma file has 3 pages:

| Page | What it holds |
|---|---|
| 00 · Cover & style | v1 components: Button, Tag, Avatar, StatCard, LeadCard, Sidebar |
| 01 · CRM v1 (first draft) | 3 older screens: Today, Pipeline, Advisors (replaced by v2) |
| 02 · CRM v2 | **The current design**: cover, components and icons sheet, 15 screens |

Built screens use the v2 design only.

## Screens in the Figma file (15)

| # | Screen | Route | Type | Figma node |
|---|---|---|---|---|
| 01 | Today (dashboard) | `/` | Page | 10:349 |
| 02 | Squads | `/squads` | Page | 13:453 |
| 03 | Squad detail | `/squads/:id` | Page | 15:556 |
| 04 | Advisors | `/advisors` | Page | 17:676 |
| 05 | Content studio | `/content` | Page | 17:1292 |
| 06 | Leads (kanban) | `/leads` | Page | 25:886 |
| 07 | Lead detail + WhatsApp | `/leads/:id` | Page | 25:1165 |
| 08 | Campaigns | `/campaigns` | Page | 27:1157 |
| 09 | Advisor profile | `/advisors/:id` | Page | 27:1735 |
| 10 | Clients | `/clients` | Page | 30:1332 |
| 11 | Become an advisor | `/become-an-advisor` | Public page | 30:1585 |
| 12 | New lead | `?modal=new-lead` | Modal | 31:1472 |
| 13 | Notifications | `?modal=notifications` | Drawer | 31:1643 |
| 14 | Advisor app · Home | `/app` | Mobile | 32:1823 |
| 15 | Advisor app · Share a squad | `/app/share` | Mobile | 32:1941 |

## Screens missing from the Figma file, now added (15)

These are now in Figma too: page **02 · CRM v2**, section **"Added screens (16–30)"**, below the original 15. They were imported from the working app as editable layers.

Each one is either a step of the cover's main flow ("Instagram DM → New lead → Leads → Lead detail → **Quote** → Squad detail → Travelled → **Review**") or a button in the Figma screens that led nowhere.

| # | Screen | Route | Type | Why it was needed | Figma node |
|---|---|---|---|---|---|
| 16 | Sign in (WhatsApp OTP) | `/sign-in` | Public page | "Advisor sign in" on screen 11; no way into the app | 53:1562 |
| 17 | Quote builder + WhatsApp preview | `/leads/:id/quote` | Page | "Quote" step of the main flow; "Send quote" on screen 07 | 53:1657 |
| 18 | Trip review | `/squads/:id/review` | Page | "Review" step of the main flow; "Review asked" cards on screen 06 | 53:1919 |
| 19 | Public squad page | `/s/:slug` | Public page | The link advisors share on screen 15 (`jetsetterss.com/s/meera-rd`) | 53:2670 |
| 20 | New squad | `?modal=new-squad` | Modal | "New squad" on screen 02 | 53:2871 |
| 21 | Collect deposits | `?modal=collect-deposits` | Modal | "Collect deposits" on screen 03 | 53:3352 |
| 22 | Invite advisor | `?modal=invite-advisor` | Modal | "Invite advisor" on screen 04 | 53:3955 |
| 23 | Plan a post | `?modal=plan-post` | Modal | "Plan a post" and post cards on screen 05 | 53:4729 |
| 24 | New campaign | `?modal=new-campaign` | Modal | "New campaign" on screen 08 | 53:5177 |
| 25 | Add client | `?modal=add-client` | Modal | "Add client" on screen 10 | 53:5965 |
| 26 | Search (command palette) | `?modal=search` | Overlay | Search buttons on screens 01, 02, 04, 06, 10 | 53:6375 |
| 27 | Share this view | `?modal=share` | Modal | "Share" button on every top bar | 53:7108 |
| 28 | Settings | `/settings` | Page | Sliders button on screen 01; no settings, team, programme rules or sign out anywhere | 53:7572 |
| 29 | Advisor app · My leads | `/app/leads` | Mobile | Chat tab in the app's bottom bar | 53:7947 |
| 30 | Advisor app · Me | `/app/me` | Mobile | Profile tab in the app's bottom bar | 53:8089 |

Also added: a 404 page for unknown links.

## Navigation map

```
Rail (left)                    Top bar
  grid      → /                Dashboard · Squads · Leads · Advisors · Content · Campaigns   Share
  mountain  → /squads
  users     → /advisors
  user      → /clients
  camera    → /content
  megaphone → /campaigns
  bell      → Notifications drawer
  settings  → /settings  (new)

Main flow
  Instagram DM → New lead (12) → Leads (06) → Lead detail (07) → Quote (17)
  → Squad detail (03) + Collect deposits (21) → Travelled → Trip review (18)

Advisor side
  Become an advisor (11) → Sign in (16) → App home (14) → Share a squad (15) → Public squad page (19)
```
