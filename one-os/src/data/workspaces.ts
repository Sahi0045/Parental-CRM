// Workspace metadata and navigation. All figures in this app are illustrative demo data.
export type WsId = 'hq' | 'nivixpe' | 'jetsetterss' | 'vimex' | 'dine' | 'personal'
export type Tone = WsId | 'good' | 'warning' | 'critical' | 'info'

/** Section tab: [label, path, icon, one-line highlight] */
export type Tab = [string, string, string, string?]
export interface Workspace { id: WsId; name: string; short: string; role: string; line: string; icon: string; home: string; tabs: Tab[] }

export const WORKSPACES: Workspace[] = [
  { id: 'hq', name: 'HQ', short: 'H', role: 'Founder view', line: 'All four businesses at a glance', icon: 'grid', home: '/hq',
    tabs: [['HQ', '/hq', 'grid'], ['Approvals', '/approvals', 'checksq', '5 waiting'], ['Tasks', '/tasks', 'target', 'Assigned work'], ['Flow', '/flow', 'zap', '3 running'], ['CRM', '/crm', 'users', '146 open deals'], ['Projects', '/projects', 'folder', '4 initiatives'],
      ['Finance', '/finance', 'rupee', '₹86Cr cash'], ['People', '/people', 'users', '612 people'], ['Documents', '/documents', 'file', '4 recent'], ['Analytics', '/analytics', 'trend', '+16% MoM']] },
  { id: 'nivixpe', name: 'NivixPe', short: 'N', role: 'Founder & CEO', line: 'Payments infrastructure', icon: 'bank', home: '/nivixpe',
    tabs: [['Overview', '/nivixpe', 'grid'], ['Investors', '/nivixpe/investors/aurora-ventures', 'users', 'Series A · ₹98Cr in talks'], ['Regulatory', '/nivixpe/regulatory', 'shield', '4 open filings'],
      ['Product', '/nivixpe/product', 'zap', '38 live APIs'], ['Engineering', '/nivixpe/engineering', 'laptop', '99.98% uptime'], ['Board', '/nivixpe/board', 'brief', 'Meeting Jan 8'], ['Sales', '/nivixpe/sales', 'trend', '₹38Cr pipeline']] },
  { id: 'jetsetterss', name: 'Jetsetterss', short: 'J', role: 'Marketing Head', line: 'Travel marketing', icon: 'plane', home: '/jetsetterss',
    tabs: [['Overview', '/jetsetterss', 'grid'], ['Partnerships', '/jetsetterss/partnerships', 'link', '86 partners'], ['Campaigns', '/jetsetterss/campaigns/monsoon-escapes', 'mega', 'Top ROI 5.2×'],
      ['Advisors', '/jetsetterss/advisors', 'users', '214 advisors'], ['Coupons', '/jetsetterss/coupons', 'rupee', '1 leak risk'], ['Merchandise', '/jetsetterss/merchandise', 'target', '₹7.4L in Dec'],
      ['Commissions', '/jetsetterss/commissions', 'wallet', '₹14.2L to approve'], ['Intelligence', '/jetsetterss/intelligence', 'trend', '3 new signals']] },
  { id: 'vimex', name: 'Vimex', short: 'V', role: 'Founder', line: 'Fleet and mobility', icon: 'truck', home: '/vimex',
    tabs: [['Overview', '/vimex', 'grid'], ['Trips', '/vimex/trips/vx-2291', 'pin', '1,284 today'], ['Fleet', '/vimex/fleet', 'truck', '87% on road'], ['Drivers', '/vimex/drivers', 'users', '398 active'],
      ['Billing', '/vimex/billing', 'file', '₹11.2L overdue'], ['Fuel', '/vimex/fuel', 'zap', '+8% vs plan'], ['Customers', '/vimex/customers', 'brief', '3 key accounts']] },
  { id: 'dine', name: 'Dine Space', short: 'D', role: 'Founder', line: 'Restaurant discovery', icon: 'utensils', home: '/dine',
    tabs: [['Overview', '/dine', 'grid'], ['Restaurants', '/dine/restaurants/the-saffron-room', 'utensils', '1,326 live'], ['Offers', '/dine/offers', 'mega', '3 live offers'], ['Cities', '/dine/cities', 'pin', '6 cities'],
      ['Customers', '/dine/customers', 'users', '1.9L diners'], ['Payments', '/dine/payments', 'wallet', '₹1.2Cr due Dec 31'], ['Support', '/dine/support', 'help', '41 open tickets']] },
  { id: 'personal', name: 'Personal', short: 'S', role: 'Only you', line: 'Goals, journal, travel, contacts', icon: 'user', home: '/me',
    tabs: [['Today', '/me', 'sun'], ['Goals', '/me/goals', 'target', '3 on track'], ['Journal', '/me/journal', 'book', '3 entries'], ['Travel', '/me/travel', 'plane', '2 trips'], ['Contacts', '/me/contacts', 'users', '1 due']] },
]
export const BUSINESSES = WORKSPACES.filter(w => !['hq', 'personal'].includes(w.id))
/** The section tab a path belongs to (detail pages match their list's tab). */
export function tabFor(path: string): Tab | undefined {
  for (const w of WORKSPACES) for (const t of w.tabs) { if (t[1] === path) return t }
  for (const w of WORKSPACES) for (const t of w.tabs) { const parent = t[1].split('/').length > 3 ? t[1].replace(/\/[^/]+$/, '') : null; if (parent && path.startsWith(parent + '/')) return t }
}
export const ws = (id: WsId) => WORKSPACES.find(w => w.id === id)!

export function wsFromPath(path: string): WsId {
  for (const w of WORKSPACES) if (w.id !== 'hq' && (path === w.home || path.startsWith(w.home + '/'))) return w.id
  return 'hq'
}
export const toneVars = (t: Tone): React.CSSProperties => ({ ['--c' as string]: `var(--one-${t})`, ['--s' as string]: `var(--one-${t}-soft)` })

export const SHARED_TABS: Tab[] = [['Tasks', '/tasks', 'checksq'], ['Inbox', '/inbox', 'inbox'], ['Calendar', '/calendar', 'cal'], ['ONE AI', '/ai', 'sparkle'], ['Notifications', '/notifications', 'bell']]
