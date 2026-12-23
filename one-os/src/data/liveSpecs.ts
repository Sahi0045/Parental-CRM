// Which page block reads which Supabase table when signed in. Keyed by page path, then block title.
// Jetsetterss blocks read the existing Jetsetterss tables (campaigns, profiles); everything else reads suffixed ONE OS tables.
import type { Cell } from './specs'
import type { Tone, WsId } from './workspaces'
import { inr, num, shortDate } from '../lib/live'

type R = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
export type RowItem = [string, string, string, string?, Tone?]
export type Binding =
  | { kind: 'table'; table: string; select?: string; order?: [string, boolean]; eq?: [string, string]; cols?: string[]; title?: string; map: (r: R) => Cell[] }
  | { kind: 'rows'; table: string; select?: string; order?: [string, boolean]; eq?: [string, string]; title?: string; map: (r: R) => RowItem }
  | { kind: 'stages'; table: string; select?: string; order?: [string, boolean]; title?: string; map: (r: R) => [string, string, number] }

const GOOD = ['Live', 'Active', 'On track', 'Filed', 'Paid', 'On trip', 'Healthy', 'Term sheet', 'Contract', 'Won', 'Approved', 'Signed', 'Done', 'Solved', 'Completed', 'On route', 'Available']
const WARN = ['Docs missing', 'Renewal', 'Ending', 'Awaiting you', 'Service due', 'Late payer', 'Pricing', 'First meeting', 'Delayed', 'Watch', 'Signing', 'To sign', 'Waiting', 'P2', 'Launching', 'With auditor']
const BAD = ['Leak risk', 'Overdue', 'Disputed', 'Bank mismatch', 'Failed', 'At risk', 'P1', 'Critical', 'Lost', 'Cancelled']
export const toneOf = (s: string): Tone => GOOD.includes(s) ? 'good' : WARN.includes(s) ? 'warning' : BAD.includes(s) ? 'critical' : 'info'
const st = (s: string | null | undefined): Cell => ({ b: s || '—', tone: toneOf(s || '') })
const two = (a: string, b?: string | null): Cell => ({ two: [a, b || ''] })
const wsName: Record<string, string> = { hq: 'HQ', nivixpe: 'NivixPe', jetsetterss: 'Jetsetterss', vimex: 'Vimex', dine: 'Dine Space' }
const wsCell = (w: string): Cell => ({ b: wsName[w] ?? w, tone: w as WsId })

export const LIVE: Record<string, Record<string, Binding>> = {
  /* NivixPe */
  '/nivixpe': { 'Investor pipeline': { kind: 'table', table: 'investors_nivixpe', order: ['ticket_inr', false], map: r => [two(r.name, r.lead_contact), st(r.stage), inr(r.ticket_inr)] } },
  '/nivixpe/regulatory': { Filings: { kind: 'table', table: 'filings_nivixpe', order: ['due_on', true], map: r => [r.name, r.regulator || '—', shortDate(r.due_on), st(r.status)] } },
  '/nivixpe/product': { Roadmap: { kind: 'table', table: 'roadmap_nivixpe', order: ['quarter', true], map: r => [r.feature, r.quarter || '—', { p: r.progress }] } },
  '/nivixpe/engineering': { Incidents: { kind: 'rows', table: 'incidents_nivixpe', order: ['started_at', false], map: r => [r.title, r.resolved_minutes != null ? `Resolved in ${r.resolved_minutes} min` : 'Open', shortDate(r.started_at), 'alert', r.resolved_minutes != null ? 'good' : 'critical'] } },
  '/nivixpe/board': {
    Upcoming: { kind: 'rows', table: 'board_items_nivixpe', eq: ['kind', 'Meeting'], order: ['on_date', true], map: r => [r.title, r.status, shortDate(r.on_date), 'cal', 'nivixpe'] },
    'Resolutions to sign': { kind: 'rows', table: 'board_items_nivixpe', eq: ['kind', 'Resolution'], order: ['on_date', false], map: r => [r.title, `Circulated ${shortDate(r.on_date)}`, r.status === 'To sign' ? 'Sign' : r.status, 'file', r.status === 'To sign' ? 'warning' : 'good'] },
  },
  '/nivixpe/sales': { 'Top deals': { kind: 'table', table: 'deals_nivixpe', order: ['annual_volume_inr', false], map: r => [two(r.merchant, r.segment), st(r.stage), inr(r.annual_volume_inr)] } },

  /* Jetsetterss — existing Jetsetterss tables first */
  '/jetsetterss': { Campaigns: { kind: 'table', table: 'campaigns', order: ['starts_on', false], cols: ['Campaign', 'Channels', 'Runs'], map: r => [two(r.name, r.goal), (r.channels ?? []).join(', ') || '—', `${shortDate(r.starts_on)} – ${shortDate(r.ends_on)}`] } },
  '/jetsetterss/advisors': { Leaderboard: { kind: 'table', table: 'profiles', select: 'id,name,city,niche,created_at,role', eq: ['role', 'advisor'], order: ['created_at', false], cols: ['Advisor', 'City', 'Niche', 'Joined'], title: 'Advisors', map: r => [two(r.name || 'Advisor', r.niche), r.city || '—', r.niche || '—', shortDate(r.created_at)] } },
  '/jetsetterss/partnerships': { Partners: { kind: 'table', table: 'partners_jetsetterss', order: ['bookings', false], map: r => [two(r.name, r.kind), r.kind, num(r.bookings), st(r.status)] } },
  '/jetsetterss/coupons': { 'Live codes': { kind: 'table', table: 'coupons_jetsetterss', order: ['uses', false], map: r => [r.code, r.discount || '—', num(r.uses), st(r.status)] } },
  '/jetsetterss/merchandise': { Stock: { kind: 'table', table: 'merch_jetsetterss', order: ['item', true], map: r => [r.item, inr(r.price_inr), { p: r.stock_pct }] } },
  '/jetsetterss/commissions': { 'December run': { kind: 'table', table: 'commissions_jetsetterss', order: ['amount_inr', false], title: 'Commission run', map: r => [r.payee, num(r.bookings), inr(r.amount_inr), st(r.status)] } },
  '/jetsetterss/intelligence': { Signals: { kind: 'rows', table: 'signals_jetsetterss', order: ['created_at', false], map: r => [r.title, r.detail, 'New', 'trend', r.tone] } },

  /* Vimex */
  '/vimex': { 'Live trips': { kind: 'table', table: 'trips_vimex', order: ['created_at', false], map: r => [two(r.code, r.route), r.driver_name || '—', r.status === 'Delayed' ? st('Delayed') : r.eta_minutes != null ? `${r.eta_minutes} min` : st(r.status)] } },
  '/vimex/fleet': { Vehicles: { kind: 'table', table: 'vehicles_vimex', order: ['health', true], map: r => [r.reg_no, r.model || '—', { p: r.health }, st(r.status)] } },
  '/vimex/drivers': { Drivers: { kind: 'table', table: 'drivers_vimex', order: ['trips', false], map: r => [two(r.name, r.city), num(r.trips), r.rating ?? '—', st(r.status)] } },
  '/vimex/billing': { Invoices: { kind: 'table', table: 'invoices_vimex', order: ['due_on', true], map: r => [r.customer, r.number, inr(r.amount_inr), st(r.status)] } },
  '/vimex/fuel': { 'Idling above 40 min/day': { kind: 'rows', table: 'fuel_logs_vimex', order: ['idle_minutes', false], title: 'Fuel log', map: r => [r.vehicle_reg, `${r.idle_minutes} min idle · ${inr(r.amount_inr)}`, shortDate(r.logged_on), 'clock', r.idle_minutes >= 50 ? 'critical' : r.idle_minutes >= 40 ? 'warning' : 'good'] } },
  '/vimex/customers': { Accounts: { kind: 'table', table: 'customers_vimex', order: ['revenue_month_inr', false], map: r => [r.name, num(r.trips_month), inr(r.revenue_month_inr), st(r.health)] } },

  /* Dine Space */
  '/dine': { 'Top restaurants': { kind: 'table', table: 'restaurants_dine', order: ['covers_month', false], map: r => [two(r.name, r.cuisine), r.city || '—', num(r.covers_month)] } },
  '/dine/offers': { 'Live offers': { kind: 'table', table: 'offers_dine', order: ['redemptions', false], map: r => [r.title, num(r.restaurants), num(r.redemptions), st(r.status)] } },
  '/dine/cities': { Cities: { kind: 'table', table: 'cities_dine', order: ['restaurants', false], map: r => [r.name, num(r.restaurants), r.reservations_month ? num(r.reservations_month) : '—', r.status === 'Launching' && r.launch_on ? st(`Launch ${shortDate(r.launch_on)}`) : st(r.status)] } },
  '/dine/payments': { 'Payout batch — Dec 31': { kind: 'table', table: 'payouts_dine', order: ['due_on', true], title: 'Payouts', map: r => [r.restaurant, inr(r.gross_inr), inr(r.net_inr), st(r.status)] } },
  '/dine/support': { Queue: { kind: 'rows', table: 'tickets_dine', order: ['priority', true], map: r => [r.title, `${r.requester} · ${r.status}`, r.priority, r.priority === 'P1' ? 'alert' : 'msg', r.priority === 'P1' ? 'critical' : r.priority === 'P2' ? 'warning' : 'dine'] } },

  /* Cross-business */
  '/crm': { Relationships: { kind: 'table', table: 'contacts_oneos', order: ['next_on', true], map: r => [two(r.name, r.org), wsCell(r.workspace), st(r.stage), shortDate(r.next_on)] } },
  '/projects': { Initiatives: { kind: 'table', table: 'projects_oneos', order: ['progress', false], map: r => [r.name, wsCell(r.workspace), r.owner_name || '—', { p: r.progress }] } },
  '/documents': { Recent: { kind: 'rows', table: 'documents_oneos', order: ['created_at', false], map: r => [r.name, `${wsName[r.workspace] ?? r.workspace}${r.note ? ' · ' + r.note : ''}`, shortDate(r.created_at), 'file', r.workspace] } },

  /* Personal — owner only */
  '/me/goals': { 'This year': { kind: 'stages', table: 'goals_personal', order: ['created_at', true], map: r => [r.title, r.target ? `${r.progress}% of ${r.target}` : `${r.progress}%`, r.progress] } },
  '/me/journal': { Entries: { kind: 'rows', table: 'journal_personal', order: ['created_at', false], map: r => [r.title, r.body.slice(0, 80), shortDate(r.created_at), 'book', 'personal'] } },
  '/me/travel': { Upcoming: { kind: 'rows', table: 'trips_personal', order: ['starts_on', true], map: r => [r.title, r.detail, shortDate(r.starts_on), 'plane', 'personal'] } },
  '/me/contacts': { 'Keep in touch': { kind: 'rows', table: 'contacts_personal', order: ['next_on', true], map: r => [r.name, r.note, shortDate(r.next_on), 'users', 'personal'] } },
}

/** Key numbers per page come from metrics_<company>. */
export const METRICS_TABLE: Partial<Record<WsId, string>> = { nivixpe: 'metrics_nivixpe', jetsetterss: 'metrics_jetsetterss', vimex: 'metrics_vimex', dine: 'metrics_dine' }
