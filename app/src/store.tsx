/* One saved data store for the whole app.
 *
 * Everything the user creates or changes (leads, stage moves, chat messages, squads,
 * clients, posts, campaigns, advisor invites, deposits, reviews, settings, read state)
 * lives here and is saved to localStorage, so it shows on every screen and survives a reload.
 * The sample data in data.ts is only the starting point; Settings → "Reset sample data" restores it.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  leads as seedLeads, squads as seedSquads, clients as seedClients, posts as seedPosts,
  notifications as seedNotifications, republicDayTravellers, type Lead, type Squad, type Client,
  type PostType, type Stage, type NoteKind,
} from './data'
import type { IconName } from './components/Icon'

/* ---------- types ---------- */
export type ChatMessage = { from: 'in' | 'out'; text: string; time: string }
export type StoredLead = Lead & {
  createdAt: string
  messages?: ChatMessage[]
  lost?: boolean
  phone?: string
  groupType?: string
  dates?: string
  destination?: string
  quote?: { pricePerPerson: number; seats: number; total: number; sentAt: string }
}
export type Traveller = { name: string; short: string; paid: boolean; linkSentAt?: string; reviewAskedAt?: string }
export type StoredSquad = Squad & { createdAt: string; roster?: Traveller[]; transport?: string; price?: number }
export type StoredClient = Client & { createdAt: string; phone?: string; notes?: string }
export type Post = { id: string; account: 'jetsetterss' | 'advisors'; day: number; type: PostType; title: string; time?: string; theme?: string; caption?: string; squadId?: string; status: 'draft' | 'scheduled' }
export type Campaign = { id: string; name: string; goal: string; from: string; to: string; channels: string[]; offer?: string; callsPerWeek?: number; messagesPerWeek?: number; createdAt: string }
export type Invite = { id: string; name: string; phone: string; city: string; niche?: string; source: 'invite' | 'application'; people?: string; instagram?: string; createdAt: string }
export type Note = { id: string; day: 'Today' | 'Yesterday' | 'Earlier'; kind: NoteKind; icon: IconName; tone: string; title: string; sub: string; time: string; unread: boolean; to: string }

export type State = {
  version: 1
  leads: StoredLead[]
  squads: StoredSquad[]
  clients: StoredClient[]
  posts: Post[]
  campaigns: Campaign[]
  invites: Invite[]
  notifications: Note[]
  settings: Record<string, unknown>
}

/* ---------- seed ---------- */
const NOW = '2026-12-20T09:00:00+05:30'
/** True for records that came with the sample data (not created in the app). */
export const isSeed = (x: { createdAt?: string }) => x.createdAt === NOW
const namePool = ['Aarav Singh', 'Ishita Rao', 'Kabir Malhotra', 'Pooja Nair', 'Rahul Bhatia', 'Sneha Kulkarni', 'Vivek Chauhan', 'Zoya Khan', 'Manav Arora', 'Diya Sethi', 'Arnav Gupta', 'Kritika Jain', 'Rohan Das', 'Tanya Bose']
function seedRoster(s: Squad): Traveller[] {
  if (s.id === 'republic-day-squad') return republicDayTravellers.map((t) => ({ ...t }))
  const paid = s.status === 'Quote sent' || s.status === 'Enquiring' ? 0 : s.status === 'Filling' ? Math.round(s.travellers * 0.6) : s.travellers
  return namePool.slice(0, s.travellers).map((name, i) => ({ name, short: name.split(' ')[0], paid: i < paid }))
}
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
export const newId = (prefix = '') => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

function seed(): State {
  const posts: Post[] = []
  ;(['jetsetterss', 'advisors'] as const).forEach((account) =>
    seedPosts[account].forEach((p, i) => posts.push({ id: `${account}-${i}`, account, day: 21 + i, type: p.type, title: p.title, status: 'scheduled' })),
  )
  return {
    version: 1,
    leads: seedLeads.map((l) => ({ ...l, createdAt: NOW })),
    squads: seedSquads.map((s) => ({ ...s, createdAt: NOW, roster: seedRoster(s) })),
    clients: seedClients.map((c) => ({ ...c, createdAt: NOW })),
    posts,
    campaigns: [{ id: 'republic-day-push', name: 'Republic Day push', goal: '3 groups booked', from: '2026-12-08', to: '2027-01-06', channels: ['Phone', 'WhatsApp', 'Email', 'Instagram'], offer: 'republic-day-squad', createdAt: NOW }],
    invites: [],
    notifications: seedNotifications.map((n, i) => ({ ...n, id: 'n' + i, day: n.day as Note['day'] })),
    settings: {},
  }
}

/* ---------- persistence ---------- */
const KEY = 'jetsetterss-studio:v1'
function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const saved = JSON.parse(raw) as Partial<State>
      if (saved && saved.version === 1) {
        const base = seed()
        const merged: State = { ...base, ...saved, settings: { ...base.settings, ...(saved.settings ?? {}) } }
        for (const k of ['leads', 'squads', 'clients', 'posts', 'campaigns', 'invites', 'notifications'] as const) {
          if (!Array.isArray(merged[k])) (merged as Record<string, unknown>)[k] = base[k]
        }
        merged.leads = merged.leads.map((l) => ({ ...l, createdAt: l.createdAt ?? NOW }))
        merged.clients = merged.clients.map((c) => ({ ...c, createdAt: c.createdAt ?? NOW }))
        // squads saved before every sample squad had a roster get theirs back
        merged.squads = merged.squads.map((q) => ({ ...q, createdAt: q.createdAt ?? NOW, roster: q.roster ?? base.squads.find((b) => b.id === q.id)?.roster ?? [] }))
        return merged
      }
    }
  } catch { /* storage unavailable or corrupt: fall back to sample data */ }
  return seed()
}
function save(s: State) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private mode / quota: keep working in memory */ }
}

/* ---------- context ---------- */
type Ctx = {
  state: State
  /** Replace state with the result of fn (fn must not mutate its argument). */
  update: (fn: (s: State) => State) => void
  actions: ReturnType<typeof makeActions>
}
const StoreCtx = createContext<Ctx | null>(null)

const nowTime = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
const nowIso = () => new Date().toISOString()

const nextRef = (prefix: string, refs: string[], start: number) => {
  const nums = refs.filter((r) => r.startsWith(prefix)).map((r) => parseInt(r.slice(prefix.length), 10)).filter((n) => !isNaN(n))
  return prefix + String(Math.max(start, ...nums) + 1).padStart(4, '0')
}

function makeActions(update: Ctx['update'], get: () => State) {
  const notify = (n: Omit<Note, 'id' | 'day' | 'time' | 'unread'> & { time?: string }) =>
    update((s) => ({ ...s, notifications: [{ id: newId('n'), day: 'Today', time: n.time ?? 'now', unread: true, ...n }, ...s.notifications] }))

  return {
    notify,

    /* leads */
    addLead(input: Partial<StoredLead> & { name: string }): StoredLead {
      const base = slug(input.name) || 'lead'
      const lead: StoredLead = {
        id: base + '-' + newId(), ref: nextRef('JS-LD-', get().leads.map((l) => l.ref), 412),
        kind: 'Group trip', seats: 10, value: 0, source: 'WhatsApp', next: 'Say hello on WhatsApp', stage: 'New enquiry',
        createdAt: nowIso(), ...input,
      }
      update((s) => ({ ...s, leads: [lead, ...s.leads] }))
      notify({ kind: 'Leads', icon: 'user', tone: 'white', title: `New lead: ${lead.name}`, sub: `${lead.kind} · ${lead.seats} seats · ${lead.source}`, to: `/leads/${lead.id}` })
      return lead
    },
    updateLead(id: string, patch: Partial<StoredLead> | ((l: StoredLead) => Partial<StoredLead>)) {
      update((s) => ({ ...s, leads: s.leads.map((l) => (l.id === id ? { ...l, ...(typeof patch === 'function' ? patch(l) : patch) } : l)) }))
    },
    moveLead(id: string, stage: Stage) {
      update((s) => ({ ...s, leads: s.leads.map((l) => (l.id === id ? { ...l, stage, lost: false } : l)) }))
    },
    sendMessage(id: string, text: string) {
      const msg: ChatMessage = { from: 'out', text, time: nowTime() }
      update((s) => ({ ...s, leads: s.leads.map((l) => (l.id === id ? { ...l, messages: [...(l.messages ?? []), msg] } : l)) }))
    },

    /* squads */
    addSquad(input: Partial<StoredSquad> & { name: string; to: string }): StoredSquad {
      const sq: StoredSquad = {
        id: slug(input.name) + '-' + newId(), ref: nextRef('JS-' + input.to.slice(0, 3).toUpperCase() + '-', get().squads.map((q) => q.ref), 130),
        from: 'Delhi', dates: 'Dates to be set', travellers: 0, seats: 10, status: 'Filling', host: 'Meera Joshi', value: 0,
        createdAt: nowIso(), roster: [], ...input,
      }
      update((s) => ({ ...s, squads: [sq, ...s.squads] }))
      notify({ kind: 'Other', icon: 'mountain', tone: 'white', title: `Squad created: ${sq.name}`, sub: `${sq.from} → ${sq.to} · ${sq.seats} seats`, to: `/squads/${sq.id}` })
      return sq
    },
    updateSquad(id: string, patch: Partial<StoredSquad> | ((q: StoredSquad) => Partial<StoredSquad>)) {
      update((s) => ({ ...s, squads: s.squads.map((q) => (q.id === id ? { ...q, ...(typeof patch === 'function' ? patch(q) : patch) } : q)) }))
    },
    /** Mark deposit links as sent to these travellers of a squad. */
    sendDepositLinks(squadId: string, names: string[]) {
      const at = nowIso()
      update((s) => ({ ...s, squads: s.squads.map((q) => (q.id === squadId ? { ...q, roster: (q.roster ?? []).map((t) => (names.includes(t.name) ? { ...t, linkSentAt: at } : t)) } : q)) }))
      notify({ kind: 'Payments', icon: 'rupee', tone: 'ink', title: `Deposit links sent to ${names.length}`, sub: names.map((n) => n.split(' ')[0]).join(', '), to: `/squads/${squadId}` })
    },
    /** A seat held from the public squad page: adds the person to the roster and the head count. */
    holdSeat(squadId: string, name: string, people: number) {
      update((s) => ({ ...s, squads: s.squads.map((q) => {
        if (q.id !== squadId) return q
        const added: Traveller[] = Array.from({ length: Math.max(1, people) }, (_, i) => ({ name: i === 0 ? name : `${name} +${i}`, short: i === 0 ? name.split(' ')[0] : `${name.split(' ')[0]} +${i}`, paid: false }))
        return { ...q, roster: [...(q.roster ?? []), ...added], travellers: q.travellers + added.length }
      }) }))
    },
    markDepositPaid(squadId: string, name: string) {
      update((s) => ({ ...s, squads: s.squads.map((q) => (q.id === squadId ? { ...q, roster: (q.roster ?? []).map((t) => (t.name === name ? { ...t, paid: true } : t)) } : q)) }))
    },
    askReviews(squadId: string, names: string[]) {
      const at = nowIso()
      update((s) => ({ ...s, squads: s.squads.map((q) => (q.id === squadId ? { ...q, roster: (q.roster ?? []).map((t) => (names.includes(t.name) ? { ...t, reviewAskedAt: at } : t)) } : q)) }))
    },

    /* clients */
    addClient(input: Partial<StoredClient> & { name: string }): StoredClient {
      const c: StoredClient = { id: slug(input.name) + '-' + newId(), role: 'Organiser', city: '', trips: 0, lastTrip: 'No trips yet', lifetime: 0, source: 'WhatsApp', createdAt: nowIso(), ...input }
      update((s) => ({ ...s, clients: [c, ...s.clients] }))
      return c
    },

    /* content & campaigns */
    addPost(input: Omit<Post, 'id'>): Post {
      const p: Post = { id: newId('p'), ...input }
      update((s) => ({ ...s, posts: [...s.posts, p] }))
      return p
    },
    updatePost(id: string, patch: Partial<Post>) { update((s) => ({ ...s, posts: s.posts.map((p) => (p.id === id ? { ...p, ...patch } : p)) })) },
    addCampaign(input: Omit<Campaign, 'id' | 'createdAt'>): Campaign {
      const c: Campaign = { id: slug(input.name) + '-' + newId(), createdAt: nowIso(), ...input }
      update((s) => ({ ...s, campaigns: [c, ...s.campaigns] }))
      return c
    },

    /* advisors */
    addInvite(input: Omit<Invite, 'id' | 'createdAt'>): Invite {
      const inv: Invite = { id: newId('i'), createdAt: nowIso(), ...input }
      update((s) => ({ ...s, invites: [inv, ...s.invites] }))
      notify(input.source === 'application'
        ? { kind: 'Advisors', icon: 'users', tone: 'white', title: 'New advisor application', sub: `${input.name}, ${input.city}${input.people ? ' · ' + input.people + ' people a year' : ''}`, to: '/advisors' }
        : { kind: 'Advisors', icon: 'send', tone: 'white', title: `Invite sent to ${input.name}`, sub: `${input.city}${input.niche ? ' · ' + input.niche : ''}`, to: '/advisors' })
      return inv
    },

    /* notifications & settings */
    markAllRead() { update((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, unread: false })) })) },
    markRead(id: string) { update((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, unread: false } : n)) })) },
    saveSettings(patch: Record<string, unknown>) { update((s) => ({ ...s, settings: { ...s.settings, ...patch } })) },
    reset() { update(() => seed()) },
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load)
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } save(state) }, [state])
  // keep several open tabs in sync
  useEffect(() => {
    const h = (e: StorageEvent) => { if (e.key === KEY) setState(load()) }
    window.addEventListener('storage', h)
    return () => window.removeEventListener('storage', h)
  }, [])
  const ref = useRef(state); ref.current = state
  const update = useCallback((fn: (s: State) => State) => setState((s) => fn(s)), [])
  const actions = useMemo(() => makeActions(update, () => ref.current), [update])
  const value = useMemo(() => ({ state, update, actions }), [state, update, actions])
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}

/* ---------- handy selectors ---------- */
const num = (v: unknown, fallback: number) => { const n = Number(String(v ?? '').replace(/[^\d.]/g, '')); return n > 0 ? n : fallback }
/** Deposit per seat from Settings (₹9,750 by default). */
export const depositOf = (s: State) => num(s.settings.deposit, 9750)
/** Advisor seat bonus from Settings (₹1,000 by default). */
export const seatBonusOf = (s: State) => num(s.settings.seatBonus, 1000)
/** Days before travel the balance is due (14 by default). */
export const balanceDaysOf = (s: State) => num(s.settings.balanceDays, 14)
/* "24 – 27 Jan" → { start: 24, end: 27, month: 'Jan' }; free text like "Dates to be set" → null */
export function parseDates(dates: string) {
  const m = /^(\d{1,2})\s*[–-]\s*(\d{1,2})\s+([A-Za-z]{3,})/.exec(dates.trim())
  return m ? { start: parseInt(m[1], 10), end: parseInt(m[2], 10), month: m[3].slice(0, 3) } : null
}
export const unreadCount = (s: State) => s.notifications.filter((n) => n.unread).length
export const stageTotal = (leads: StoredLead[], stage: Stage) => {
  const list = leads.filter((l) => l.stage === stage && !l.lost)
  return { count: list.length, value: list.reduce((a, l) => a + l.value, 0) }
}
