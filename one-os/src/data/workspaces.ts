// Workspace metadata and navigation. All figures in this app are illustrative demo data.
export type WsId = 'hq' | 'nivixpe' | 'jetsetterss' | 'vimex' | 'dine' | 'personal'
export type Tone = WsId | 'good' | 'warning' | 'critical' | 'info'

export interface Workspace { id: WsId; name: string; short: string; role: string; line: string; icon: string; home: string; tabs: [string, string][] }

export const WORKSPACES: Workspace[] = [
  { id: 'hq', name: 'HQ', short: 'H', role: 'Founder view', line: 'All four businesses at a glance', icon: 'grid', home: '/hq',
    tabs: [['HQ', '/hq'], ['Approvals', '/approvals'], ['Flow', '/flow'], ['CRM', '/crm'], ['Projects', '/projects'], ['Finance', '/finance'], ['People', '/people'], ['Documents', '/documents'], ['Analytics', '/analytics']] },
  { id: 'nivixpe', name: 'NivixPe', short: 'N', role: 'Founder & CEO', line: 'Payments infrastructure', icon: 'bank', home: '/nivixpe',
    tabs: [['Overview', '/nivixpe'], ['Investors', '/nivixpe/investors/aurora-ventures'], ['Regulatory', '/nivixpe/regulatory'], ['Product', '/nivixpe/product'], ['Engineering', '/nivixpe/engineering'], ['Board', '/nivixpe/board'], ['Sales', '/nivixpe/sales']] },
  { id: 'jetsetterss', name: 'Jetsetterss', short: 'J', role: 'Marketing Head', line: 'Travel marketing', icon: 'plane', home: '/jetsetterss',
    tabs: [['Overview', '/jetsetterss'], ['Partnerships', '/jetsetterss/partnerships'], ['Campaigns', '/jetsetterss/campaigns/monsoon-escapes'], ['Advisors', '/jetsetterss/advisors'], ['Coupons', '/jetsetterss/coupons'], ['Merchandise', '/jetsetterss/merchandise'], ['Commissions', '/jetsetterss/commissions'], ['Intelligence', '/jetsetterss/intelligence']] },
  { id: 'vimex', name: 'Vimex', short: 'V', role: 'Founder', line: 'Fleet and mobility', icon: 'truck', home: '/vimex',
    tabs: [['Overview', '/vimex'], ['Trips', '/vimex/trips/vx-2291'], ['Fleet', '/vimex/fleet'], ['Drivers', '/vimex/drivers'], ['Billing', '/vimex/billing'], ['Fuel', '/vimex/fuel'], ['Customers', '/vimex/customers']] },
  { id: 'dine', name: 'Dine Space', short: 'D', role: 'Founder', line: 'Restaurant discovery', icon: 'utensils', home: '/dine',
    tabs: [['Overview', '/dine'], ['Restaurants', '/dine/restaurants/the-saffron-room'], ['Offers', '/dine/offers'], ['Cities', '/dine/cities'], ['Customers', '/dine/customers'], ['Payments', '/dine/payments'], ['Support', '/dine/support']] },
  { id: 'personal', name: 'Personal', short: 'S', role: 'Only you', line: 'Goals, journal, travel, contacts', icon: 'user', home: '/me',
    tabs: [['Today', '/me'], ['Goals', '/me/goals'], ['Journal', '/me/journal'], ['Travel', '/me/travel'], ['Contacts', '/me/contacts']] },
]
export const BUSINESSES = WORKSPACES.filter(w => !['hq', 'personal'].includes(w.id))
export const ws = (id: WsId) => WORKSPACES.find(w => w.id === id)!

export function wsFromPath(path: string): WsId {
  for (const w of WORKSPACES) if (w.id !== 'hq' && (path === w.home || path.startsWith(w.home + '/'))) return w.id
  return 'hq'
}
export const toneVars = (t: Tone): React.CSSProperties => ({ ['--c' as string]: `var(--one-${t})`, ['--s' as string]: `var(--one-${t}-soft)` })

export const SHARED_TABS: [string, string][] = [['Inbox', '/inbox'], ['Calendar', '/calendar'], ['ONE AI', '/ai'], ['Notifications', '/notifications']]
