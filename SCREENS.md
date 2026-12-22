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

These are now in Figma too: page **02 · CRM v2**, section **"Added screens (16–30)"**, below the original 15. They were imported from the working app and built from the file's components: Rail, Chip, IconButton, ArrowButton, Avatar, Field and the icon set. 13 icons the app needed (star, settings, close, chevron-down, send, copy, minus, logout, mail, link, chevron, back, arrow-right) were added to "Components & icons (v2)".

Each one is either a step of the cover's main flow ("Instagram DM → New lead → Leads → Lead detail → **Quote** → Squad detail → Travelled → **Review**") or a button in the Figma screens that led nowhere.

| # | Screen | Route | Type | Why it was needed | Figma node |
|---|---|---|---|---|---|
| 16 | Sign in (WhatsApp OTP) | `/sign-in` | Public page | "Advisor sign in" on screen 11; no way into the app | 67:8388 |
| 17 | Quote builder + WhatsApp preview | `/leads/:id/quote` | Page | "Quote" step of the main flow; "Send quote" on screen 07 | 74:2919 |
| 18 | Trip review | `/squads/:id/review` | Page | "Review" step of the main flow; "Review asked" cards on screen 06 | 67:1954 |
| 19 | Public squad page | `/s/:slug` | Public page | The link advisors share on screen 15 (`jetsetterss.com/s/meera-rd`) | 67:2705 |
| 20 | New squad | `?modal=new-squad` | Modal | "New squad" on screen 02 | 67:2906 |
| 21 | Collect deposits | `?modal=collect-deposits` | Modal | "Collect deposits" on screen 03 | 67:3387 |
| 22 | Invite advisor | `?modal=invite-advisor` | Modal | "Invite advisor" on screen 04 | 67:3990 |
| 23 | Plan a post | `?modal=plan-post` | Modal | "Plan a post" and post cards on screen 05 | 67:4764 |
| 24 | New campaign | `?modal=new-campaign` | Modal | "New campaign" on screen 08 | 67:5212 |
| 25 | Add client | `?modal=add-client` | Modal | "Add client" on screen 10 | 67:6000 |
| 26 | Search (command palette) | `?modal=search` | Overlay | Search buttons on screens 01, 02, 04, 06, 10 | 67:6410 |
| 27 | Share this view | `?modal=share` | Modal | "Share" button on every top bar | 67:7924 |
| 28 | Settings | `/settings` | Page | Sliders button on screen 01; no settings, team, programme rules or sign out anywhere | 67:7143 |
| 29 | Advisor app · My leads | `/app/leads` | Mobile | Chat tab in the app's bottom bar | 67:7518 |
| 30 | Advisor app · Me | `/app/me` | Mobile | Profile tab in the app's bottom bar | 67:7660 |

Also added: a 404 page for unknown links.

## Tablet screens (30)

Every screen also has a tablet layout (iPad portrait, 834 wide; the layout holds up to 1100px).
In Figma they are on page **02 · CRM v2**, section **"Tablet screens (iPad portrait, 834 wide)"**, named `v2 · T01 Today (tablet)` to `v2 · T30 Advisor app · Me (tablet)`, and built from the same components.

What changes at tablet width:
- Top bar keeps one line (team avatars hide); the rail stays 96px.
- Dashboard: KPI cards stack; Lead sources columns tighten.
- Squads: table fits without sideways scrolling (host shown as avatar).
- Content: account names sit above each row so all seven days fit.
- Campaigns: the 30-day plan fits the card.
- Leads: exactly three full columns visible.
- Sign in: centred brand and form column. Become an advisor: full-width form.
- Advisor app: full screen with a centred 640px column instead of the phone preview.

## Components in Figma

| Component | Variants / properties |
|---|---|
| Chip | State: Default, Active, Primary, Soft, Ghost · Size: Medium 46, Small 34, XSmall 26 · Label · Show icon · Icon |
| Field | State: Default, Filled, Focused · Label · Value |
| Rail | Includes Settings at the bottom; set the active page's button to ink |
| Toggle | State: On, Off |
| Tag | Tone: Teal, Soft, Ember, White, Ink · Label (24px status tag) |
| Stepper | Value (quantity stepper, e.g. group size) |
| IconButton, ArrowButton, Avatar, KpiCard, PostCard v2, LeadCard v2 | as designed |
| Icons | 35: the original 22 plus star, settings, close, chevron-down, send, copy, minus, logout, mail, link, chevron, back, arrow-right |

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
