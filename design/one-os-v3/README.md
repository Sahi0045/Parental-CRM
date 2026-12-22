# ONE OS V3 — developer handoff

ONE OS is a private executive platform: one login for NivixPe, Jetsetterss, Vimex and Dine Space, a private personal workspace, an AI chief of staff (ONE AI), and a Pixel 10 Pro / Pixel Tablet / Wear OS companion.

This folder is everything an engineer needs to build it from the Figma designs.

| File | What it is |
|---|---|
| `README.md` | This spec: foundations, shell, components, states, flows, access rules, accessibility, release plan |
| [`SCREENS.md`](SCREENS.md) | Every screen with its route, workspace, release and links to the Light and Dark Figma frames |
| [`screens.json`](screens.json) | The same manifest, machine-readable (for route scaffolding or Storybook stories) |
| [`tokens.json`](tokens.json) | Design tokens (Light and Dark values, type, spacing, radius, layout, motion) |
| [`tokens.css`](tokens.css) | Tokens as CSS custom properties with Light/Dark and per-workspace accent switching |
| [`tailwind.preset.js`](tailwind.preset.js) | Tailwind preset that maps classes to those CSS variables |

**Figma:** [Jetsetterss-marketing-agent](https://www.figma.com/design/XwiiC2HGNTld46iv13PIQA/Jetsetterss-marketing-agent)

| Figma page | Contents |
|---|---|
| 03 · ONE OS V3 — Cover, design system & states | Cover, the design-system sheet, all components and icons, state screens S1–S6 |
| 04 · ONE OS V3 — Web (desktop) | Screens 01–66, Light rows on top and Dark rows below |
| 05 · ONE OS V3 — Tablet | T01–T66 landscape, P03/P04/P09/P10 portrait |
| 06 · ONE OS V3 — Phone (Pixel) | A1–A26, Wear OS W1–W2 |

Each page has clickable prototype flows. Press Present and pick a starting point, for example "Web — Welcome", "Tablet — Sign-in" or "Pixel — First launch".

> **All numbers, names and companies on the screens are illustrative.** Build against real data from the APIs described below, never the mock values.

---

## 1. Stack decision to confirm first

The product plan recommends **Next.js + React + TypeScript, Supabase (Postgres, Auth, Realtime, Storage, pgvector), Gemini behind an AI gateway, and React Native with Kotlin modules for Android.**

This repository currently holds a different app (Jetsetterss Advisor Studio, Vite + React). ONE OS should live in its own app, for example `one-os/` or a new repo. Both apps can share `design/one-os-v3/tokens.css`.

The tokens and specs below are framework-neutral. The Tailwind preset is optional.

---

## 2. Foundations

### 2.1 Tokens

Use tokens, never raw hex values. The names below are the CSS variables in `tokens.css`; the Figma variable names are listed in `tokens.json` under `figma`.

| Role | Token | Light | Dark | Use |
|---|---|---|---|---|
| Page background | `--one-canvas` | #F4F4F4 | #111214 | Behind every screen |
| Card surface | `--one-card` | #FFFFFF | #1B1C1F | Cards, panels, phone bottom nav |
| Inset | `--one-inset` | #F4F4F4 | #111214 | Inputs, progress tracks, selected rows inside cards |
| Primary text | `--one-text` | #333333 | #ECECEC | Text, and the **primary button fill**, which inverts in Dark |
| Secondary text | `--one-text-secondary` | #686868 | #A6A6A6 | Captions and sub-labels (5.6:1 and 7.0:1) |
| Divider | `--one-line` | #EBEBEB | #2C2D31 | Hairlines, outlines |
| Deep surface | `--one-deep` | #033A4C | #0E4152 | AI briefing cards, Welcome hero |
| Fixed dark | `--one-fixed-dark` | #333333 | #0B0B0C | Camera, fingerprint button, watch faces |
| Text on accent | `--one-on-accent` | #FFFFFF | #111214 | Text and icons on a business accent fill |
| Text on deep | `--one-on-deep` | #FFFFFF | #FFFFFF | Text and icons on `--one-deep` or `--one-fixed-dark` |

**Business accents.** Each has an `accent` and a `soft` tint, and each is also used for status.

| Workspace | Accent (L / D) | Soft (L / D) | Also used for |
|---|---|---|---|
| Executive HQ | #333333 / #ECECEC | #E9E9E9 / #2A2B2F | Neutral status ("Draft") |
| NivixPe | #3B4FC4 / #6274E6 | #E6E9FA / #232846 | — |
| Jetsetterss | #055B75 / #2B8FAD | #DCEBF1 / #133039 | Info status, focus ring, primary chips |
| Vimex | #9A6816 / #D69A35 | #F7EBD4 / #3A2D16 | Warning status |
| Dine Space | #BA5847 / #D9705C | #F6E2DD / #3C231F | Critical status |
| Personal | #537C5E / #74A583 | #E2EDE5 / #1E3326 | Good status |

**Three rules for text colour:**
1. On `--one-card`, `--one-canvas` or any `soft` tint, use `--one-text` or `--one-text-secondary`.
2. On a business `accent` fill, use `--one-on-accent`. It is white in Light and near-black in Dark, because the Dark accents are bright.
3. On `--one-deep` or `--one-fixed-dark`, use `--one-on-deep`, which is always white.

**Theming.**
- Light is the default.
- Dark applies when the OS prefers dark and the user hasn't picked Light, or when `<html data-theme="dark">` is set.
- Settings → Appearance writes `data-theme`: System removes the attribute, Light sets `light`, Dark sets `dark`.

**Workspace accent.** Set `data-workspace="nivixpe|jetsetterss|vimex|dine|personal|hq"` on the workspace root. Components read `--one-accent` and `--one-accent-soft`, so one component serves all businesses.

### 2.2 Typography — Outfit (Google Fonts), weights 400 and 500

| Style | Size / line height / tracking | Use |
|---|---|---|
| `display` | 64 / 100% / −3% | Hero numbers ("19 months", "₹2.1L"), Welcome headline. **Tablet sign-in screens use `heading` instead** |
| `heading` | 32 / 115% / −2% | Page greeting ("Good afternoon, Sahith."), phone titles |
| `metric` | 32 / 105% / −2% | Compact stat cards on tablet and phone |
| `title` | 24 / 120% / −1% | Card titles, accent-card statements |
| `body` | 14 / 145% | Default text |
| `body-strong` | 14 / 145%, weight 500 | Row titles, buttons, chip labels |
| `caption` | 12 / 140% | Sub-labels, meta, table headers |
| `micro` | 10 / 130% / +2%, weight 500 | Step labels (TRIGGER), bottom-nav labels |

Use `font-variant-numeric: tabular-nums` in tables, stats and times.

### 2.3 Spacing, radius, elevation

- **Spacing scale:** 4 · 8 · 12 · 16 · 20 · 24 · 28 · 32.
  - Card padding is 28 on desktop and 24 on tablet. Phone cards use 20.
  - Gaps between cards are 20 on desktop and 16 on tablet and phone.
- **Radius:** 28 desktop cards · 24 tablet and phone cards · 20 inner items (list rows, alert strips) · 18 letter tiles · 16 inputs · 999 pills (chips, buttons, badges, toggles).
- **Elevation:** none. Cards separate by colour against the canvas.
  - Only the phone bottom sheet has a shadow: y −8, blur 24, 8% black.
  - Dialogs sit on a 60% scrim. Use a plain RGBA overlay, not a token, so it works in both themes.

### 2.4 Layout and breakpoints

| Breakpoint | Frame in Figma | Shell | Grid |
|---|---|---|---|
| Desktop ≥ 1280 px | 1440 × 1024 | 96 px rail · 8–10 top tabs | Usually 3 columns (e.g. 400 / 542 / fill) or fill + 360; 20 px gaps |
| Tablet landscape 1024–1279 | 1280 × 800 | 80 px rail · max 5 tabs + **More** | 2 columns (fill + 320–340); fixed columns scale to about 80% of desktop |
| Tablet portrait 768–1023 | 800 × 1280 | 80 px rail | 1 column, cards stacked |
| Phone < 768 | 412 × 915 dp (Pixel 10 Pro) | Status bar · content · 5-item bottom nav | 1 column, 20 px margins |
| Wear OS | 260 round | — | One message and one action per screen |

**Overflow rule when shrinking.** Never shrink text to fit. Drop the lowest-priority rows first: the last table rows, then list rows. A card keeps at least 2 rows and links to the full view.

Every desktop screen fills one viewport without page scroll. If content grows, the column scrolls inside its card, never the whole page.

---

## 3. App shell

### 3.1 Rail (`V3/Rail` desktop, `V3/Rail Tablet`)

Top to bottom:
1. **ONE logo** → Executive HQ.
2. **Workspace tiles N, J, V, D, S** → NivixPe, Jetsetterss, Vimex, Dine Space, Personal. The active one is filled with its accent and shows a letter in `--one-on-accent`; the others use their soft tint with an accent-coloured letter.
3. **Divider.**
4. **Section icons:** Overview, Inbox, Calendar, Approvals, ONE AI, ONE Flow.
5. **Spacer.**
6. **Avatar** → My profile.

Sizes:

| | Desktop | Tablet |
|---|---|---|
| Rail width | 96 | 80 |
| Tile size | 44 | 40 |
| Gap between items | 12 | 8 |

`role="navigation"` with `aria-label="Workspaces and sections"`. Each tile gets an `aria-label` with the workspace name, plus `aria-current="page"` when active.

Show only the workspaces the user belongs to.

### 3.2 Top bar

- **Left:** section tabs as pills. Active tab = ink fill with `--one-on-primary` text; others = white pill.
- **Right:** workspace badge (`V3/BizBadge`) and a notifications icon button → Notification centre.
- **Tablet:** show the first 4 tabs plus the active tab, then a **More** tab. On the tablet prototype, More steps through each business's extra screens in turn; in the product it opens a menu listing the rest.
- `role="tablist"` / `role="tab"` with `aria-selected`.

### 3.3 Page header ("hero")

- Greeting or page title in `heading`, with one line of context in `body` secondary below it.
- Actions on the right: icon buttons, then one primary pill with a + icon.
- The search icon opens Universal search (also Ctrl/⌘ K).

### 3.4 Phone bottom navigation

Home → `home`, Business → `businesses`, AI → `ai`, Inbox → `inbox`, Profile → `profile`.

- The active item gets a 60 × 32 pill in `jetsetterss-soft`.
- Labels use `micro`. Hit area is at least 48 × 48.

---

## 4. Components

All live on the Figma page "03 · … Components & icons". Names match Figma.

| Component | Variants / props | States and behaviour |
|---|---|---|
| **V3/Button** | `Type` Primary, Secondary · `State` Default, Hover, Pressed, Focus, Disabled · props `Label`, `Show icon` | **Primary:** ink fill + on-primary label. Hover = fill at 88% opacity, Pressed = 76%, Focus = 3 px Jetsetterss ring, Disabled = `ink-soft` fill with secondary text. **Secondary:** card fill with a 1 px line; Hover/Pressed = ink outline and an inset fill on press. Height 48 (14/22 padding); full-width on phone. Loading = spinner replaces the icon, label stays, button disabled. |
| **Chip** (CRM v2) | `State` Default, Active, Primary, Soft · prop `Label` | Default = white pill; Active = ink (current tab); Primary = Jetsetterss fill with + icon (main action); Soft = canvas fill (secondary actions inside accent cards). Height 46. |
| **V3/BizBadge** | prop `Label`; colour overrides per workspace | Dot + label on the workspace soft tint. Also used for **status** badges using the status mapping in §2.1. Never wraps; truncate with an ellipsis after 24 characters. |
| **V3/Row** | props `Title`, `Sub`, `Meta`, `Icon` (instance swap) | 44 px icon circle (soft tint of the item's workspace), title `body-strong`, sub `caption` secondary, meta right-aligned `caption`. Whole row is one target, min height 56. Title truncates to 1 line, sub to 1 line. |
| **KpiCard** (desktop) → **Stat card** (tablet/phone) | `Label`, `Value`, `Sub` | Desktop KpiCard is 205 tall with an arrow button; tablet and phone use a compact stat card (label caption, value `metric`, sub caption). Values use short Indian units: ₹38.4L, ₹3.1Cr. |
| **Card** | Surface (card fill), Accent (business accent fill), Deep (`--one-deep`) | Header = title + sub + arrow icon button (opens the full view). Accent and Deep cards hold one statement, optional big number, up to 2 Soft chips; text follows the rules in §2.1. |
| **Table** | Header row in `caption` secondary; rows separated by 1 px line; cells: text, two-line (title + sub), BizBadge, status badge, progress | Row height about 58. First column flexible, others fixed. On narrower layouts remove rows (see §2.4), never columns. Rows are links to the detail screen when one exists. |
| **Progress bar** | width, value, accent | 6–10 px track in `--one-inset` with accent fill, rounded. Always paired with a visible % or count. `role="progressbar"` with `aria-valuenow`. |
| **Bar chart** | values, labels, highlight index | Bars 40–64 wide, 14 radius; highlighted bar in accent, others in `--one-inset`; value above, label below. Provide a data table alternative (`aria-describedby`). |
| **Toggle** | on / off | 44 × 26 pill, 20 px knob; on = Jetsetterss. `role="switch"` with `aria-checked`, label is the row text. |
| **Input** | label, value, error | 16 radius, `--one-inset` fill, 14/18 padding, label `caption` above. Error = critical outline plus caption message below ("Enter a 6-digit code"). |
| **Code input** | 6 boxes | 56 × 64 boxes; the current box has a 2 px Jetsetterss outline; supports paste of all 6 digits; auto-submit on the 6th. |
| **Workspace tile** | letter, accent | 40–64 px, 14–20 radius, accent fill, letter in on-accent. |
| **Dialog** | e.g. Passkey | Centred 480 wide, 28 radius, 60% scrim; focus trapped; Esc and Cancel close; first focus = primary action. |
| **Bottom sheet** (phone) | e.g. Approve | Top radius 32, grab handle, shadow; drag down to dismiss. |
| **Icons** | 24 px, 1.5 stroke, round caps | 23 V3 icons plus CRM v2 icons. Strokes are bound to `--one-text`; recolour via `currentColor`. |

---

## 5. Interactions and motion

| Element | Trigger | Behaviour |
|---|---|---|
| Screen change | Any navigation | Cross-fade (dissolve) **250 ms ease-out**. Respect `prefers-reduced-motion`: no fade, instant swap |
| Card arrow / row / table row | Click or tap | Opens the detail screen (prototype links show every destination) |
| Approve (money, contracts, deletes) | Click | Opens step-up: passkey or fingerprint prompt, then records an audit entry. Never approve on single click |
| Universal search | Ctrl/⌘ K or search icon | Overlay with grouped results; arrow keys move, Enter opens, Esc closes |
| Workspace switch | Rail tile, phone pills, Choose workspace | Keeps the current section if it exists in the target workspace, otherwise opens that workspace's Overview |
| Pixel home-screen ONE icon | Long-press | App shortcuts: NivixPe, Jetsetterss, Vimex, Dine Space |
| Phone bottom sheet | Drag down | Dismiss |
| Toast after an action | — | Bottom-centre, 4 s, polite live region: "Task created in Vimex" |

---

## 6. Content rules

- **Money:** Indian grouping and short units. ₹6,50,000 in detail views, ₹6.5L in cards, ₹3.1Cr above one crore. One decimal at most.
- **Dates and times:** "Tue 22 Dec", "15:00" (24-hour, IST). Relative within 7 days ("Yesterday", "Mon").
- **Truncation:**
  - Row titles and subs, badges, tab labels: 1 line with an ellipsis.
  - Card titles: 1 line.
  - Accent-card statements: up to 4 lines.
  - Tooltips show the full text.
- **Long text and other languages:** layouts must survive labels 40% longer (Hindi and Telugu are supported languages in Profile). Tabs overflow into More before they wrap.
- **Voice:** short, active sentences that say what happens ("Approve with fingerprint", "Sign out everywhere else"). Errors say what went wrong and what to do next.
- **Placeholder data:** the names (Fund A, Saffron Courtyard, drivers, advisors) are fictional. Do not ship them.

---

## 7. States and edge cases

Every data view needs these four states. Reference designs are on the system page.

| State | Reference | Rule |
|---|---|---|
| Empty | S1 (web), S6 (phone) | Illustration circle + one-line reason + primary action (and an AI alternative where it fits) |
| Loading | S2 | Skeleton cards matching the final layout; no spinners for page loads; skeletons stay at least 300 ms to avoid a flash |
| Error | S3 | Banner on top with the stale-data time and Retry; affected card shows the error in place; other workspaces keep working; auto-retry every 5 min |
| No permission | S4 | Explain which role limits access, offer Request access and a route to what they *can* see. Never show a blank page or a 404 |
| Offline (phone) | S5 | Cached briefings and approvals stay readable; actions queue and sync; show "Offline" in the status area |
| Session ended | 60, A26 | Keep drafts locally; sign in again returns to the same screen |
| Slow connection | — | Skeleton after 300 ms; long operations (exports, AI reports) run in the background with a toast when done |
| Missing values | — | Show "—" with a tooltip ("Not connected yet") rather than 0 |
| Very large lists | — | Tables paginate at 50 rows; cards show the top 3–5 with "View all" |

---

## 8. Sign-in, sessions and approvals

### 8.1 Web sign-in (screens 55 → 01 → 56 → 57 → 58)

1. **Welcome (55):** Sign in, or "I have an invitation" (→ 61).
2. **Sign-in (01):**
   - "Continue with passkey" starts **WebAuthn** with `userVerification: "required"` and shows the Passkey dialog (56).
   - "Continue with Google" uses OIDC and leads to First-time setup (50) on first login.
3. **Verify it's you (57):** required for founder and admin roles on new devices, or every 12 h. Options are a TOTP code or a push prompt to the paired Pixel (phone A22). Links go to Backup code / Lost your phone (→ 59).
4. **Welcome back — Choose workspace (58):** shows only the user's memberships with live counts. The "Open Executive HQ next time" toggle skips this step.

### 8.2 Other flows

- **Recovery (59):** backup code, security key, or admin-assisted (a second founder-level approver, 24 h review). After recovery, revoke the old device and notify each workspace's admins (audit log).
- **Invitation (61):** the role preview lists what is Allowed and Hidden. "Accept and create passkey" leads into 56. Invitations expire after 7 days.
- **Sessions:** 12 h maximum, refreshed while active. The Sign-in & devices page (64) lists sessions and revokes them instantly; "Sign out everywhere else" leads to 60 on other devices.
- **Step-up for sensitive actions:** approving spend, payments, contract signing, deleting records and role changes all require a fresh passkey or biometric (≤ 5 min). On Android this is the BiometricPrompt (Class 3); on Wear OS, approvals are confirmed on the phone (W2).

### 8.3 Phone

A21 Welcome → A10 Fingerprint sign-in → A23 Choose workspace → workspace home. A22 approves a sign-in started on another device; "This wasn't me" opens A25 and revokes that session.

---

## 9. Access control

- **Tenancy:** each company is a separate workspace. HQ is a *view* across workspaces, never its own data store. Personal is a private workspace owned by one user.
- **Memberships:** `user × workspace → role`. Example roles:
  - Founder & CEO (NivixPe): company admin.
  - Marketing Head (Jetsetterss): **department scope**. Marketing records only; finance and HR are hidden (see S4).
  - Founder (Vimex, Dine Space): company admin.
  - Owner (Personal).
- **Enforcement:** Postgres row-level security on every business table. Example:

```sql
-- every business row carries workspace_id (and department where relevant)
create policy member_read on public.campaigns for select using (
  exists (select 1 from memberships m
          where m.user_id = auth.uid()
            and m.workspace_id = campaigns.workspace_id
            and (m.scope = 'company' or m.department = campaigns.department))
);
```

- **HQ aggregates:** compute per workspace under the user's own permissions, then combine. Never use a service role that bypasses RLS.
- **NivixPe payment data:** read aggregates only through a scoped API; no card or customer PII in ONE OS.
- **Personal workspace:** no shared access, ever. Vault files need a fresh biometric and never sync to company workspaces.
- **Audit log:** every view of restricted data, approval, AI action, role change and sign-in. Shown on screen 12 and per user on 62/64.

### 9.1 What ONE AI may do (screen 09)

| Action | Rule |
|---|---|
| Summarise reports, find overdue tasks, draft emails, create tasks inside the user's role | Automatic |
| Schedule a meeting with external people | Confirm first |
| Send any external message | Approval each time (Send button; "sent only when you tap Send") |
| Approve spend, execute payments, delete critical records, change production systems | Human only; ONE AI can prepare, never perform |

ONE AI retrieves only from workspaces the user can access, and each answer shows its sources as workspace badges.

---

## 10. Platform notes

- **Android:**
  - Home-screen widgets (A5): Priorities, Approvals count, Businesses.
  - A Quick Settings tile ("ONE AI", "Capture").
  - App shortcuts for each workspace.
  - Actionable notifications via Firebase Cloud Messaging.
  - BiometricPrompt for sign-in and approvals.
  - A share-sheet target and camera scan (A6). Scan extracts fields but files nothing until the user confirms.
- **Gemini (A2):** voice requests go through the ONE OS AI gateway, which checks identity and role before running anything. Native Gemini-to-app invocation must be proven in a proof of concept before it ships; the in-app ONE AI chat (A13) works without it.
- **Wear OS (W1, W2):** briefing glance and approval prompts. Approvals are confirmed on the paired Pixel.
- **Tablet:** the same React app at the tablet breakpoints, or the React Native app on Pixel Tablet. Portrait layouts are designed for HQ, NivixPe, ONE AI and Approvals only; other screens should fall back to the landscape layout stacked into one column.

---

## 11. Accessibility (WCAG 2.2 AA)

- **Contrast** was measured for every token pair:
  - Body text: 12.6:1 Light, 14.4:1 Dark.
  - Secondary text: 5.6:1 and 7.0:1.
  - Text on accents: 4.6–7.6:1.
  - Text on deep surfaces: 11–12:1.

  Keep to the three text-colour rules in §2.1 and nothing will regress.
- **Focus:** visible 3 px Jetsetterss ring on every interactive element. Order is rail → top tabs → header actions → content left to right, top to bottom → phone bottom nav.
- **Keyboard:** everything reachable by Tab.
  - Arrow keys move within tablists, tables and the search results.
  - Esc closes dialogs and sheets.
  - Ctrl/⌘ K opens search.
- **Roles and labels:**
  - Rail = navigation; tabs = tablist.
  - Cards with an arrow = link with the card title as the name.
  - Status badges include the word ("Overdue"), not colour alone.
  - Charts have a text or table alternative.
  - Toggles = switch.
  - Approvals announce the result in a polite live region; errors use assertive.
- **Touch targets:** at least 44 × 44 on tablet and phone (rail items 40–48, bottom-nav pills 60 × 32 inside a 48-tall hit area).
- **Motion:** respect reduced motion. No auto-playing animation.

---

## 12. Release plan

Codes refer to [`SCREENS.md`](SCREENS.md). Tablet and phone counterparts ship with their web screen.

| Release | Scope | Screens |
|---|---|---|
| **R1 · MVP** | Sign-in journey, workspaces, HQ, four business overviews, personal, ONE AI (read + safe actions), approvals with step-up, inbox, calendar, projects, CRM, search, notifications, settings, profile pages, states; Android companion core | 01, 03–10, 22–24, 45, 47–50, 55–66, S1–S6 · phone A1, A3, A4, A7–A14, A19–A26 |
| **R2** | Business detail screens, finance, HR, documents, analytics, admin security, integrations hub, personal sub-pages, Android widgets, Gemini voice (after the PoC) | 12–21, 25–27, 46, 51–54 · phone A2, A5, A15–A18 |
| **R3** | Automation builder and the deeper business modules, scan, Wear OS | 11, 28–44 · phone A6, W1, W2 |

### Acceptance checks for R1

- Sign in with a passkey on desktop and on Pixel; founder roles get the second step; recovery works with a backup code.
- A Marketing Head user cannot reach Jetsetterss finance by URL or API (S4 shows); Personal data is invisible to everyone else.
- Every R1 screen matches its Figma frame in Light and Dark at desktop, tablet landscape and phone sizes.
- Approving money requires a fresh biometric and writes an audit entry.
- ONE AI answers only from permitted workspaces and shows its sources; it cannot send external messages without a tap.
- Empty, loading, error and no-permission states appear for every data card.

---

## 13. Open items

- **Portrait tablet:** designed for 4 screens only (HQ, NivixPe, ONE AI, Approvals).
- **Clipped title:** on tablet T45, "Pipeline by workspace" is cut off by the card edge. Allow the title to wrap or shorten it.
- **Product names:** ONE OS, ONE AI, ONE Flow and ONE Connect need trademark and domain checks before launch.
- **Real values to confirm with each business:**
  - role names and department scopes;
  - approval thresholds (e.g. refunds above ₹10,000);
  - session length;
  - which integrations each company authorises.
