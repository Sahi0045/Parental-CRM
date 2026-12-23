/* The app's data, kept in Supabase.
 *
 * Every screen reads from one in-memory copy (`state`) and changes it through `actions`. Each action
 * updates the screen straight away, then saves to Supabase; if the save fails the copy is reloaded and
 * the error is shown. A realtime subscription reloads the copy whenever a teammate changes something,
 * so every open screen and device stays in step. What each person can see is decided by the row-level
 * security rules in supabase/migrations: the team sees everything, an advisor their own leads and the squads.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Stage, NoteKind, PostType, SquadStatus } from './data'
import type { IconName } from './components/Icon'
import { supabase, errText } from './supabase'
import { useAuth, type Role, type TeamRole } from './auth'
import type { Database, Json } from './db.types'

type Tables = Database['public']['Tables']
type Row<T extends keyof Tables> = Tables[T]['Row']

/* ---------- types the screens use ---------- */
export type ChatMessage = { id?: string; from: 'in' | 'out'; text: string; time: string; at?: string }
export type Quote = { pricePerPerson: number; seats: number; total: number; sentAt: string }
export type StoredLead = {
  id: string; ref: string; name: string; kind: string; seats: number; value: number; source: string; next: string; stage: Stage
  city?: string; advisor?: string; advisorId?: string; createdAt: string; messages: ChatMessage[]; lost: boolean
  phone?: string; groupType?: string; dates?: string; destination?: string; wants?: string; quote?: Quote
  /** Reminder: when to follow up (emails the assignee then), an optional note, and whether it was sent. */
  followUpAt?: string; followUpNote?: string; remindedAt?: string
}
export type Traveller = {
  id: string; name: string; short: string; paid: boolean; phone?: string
  linkSentAt?: string; reviewAskedAt?: string; reviewStars?: number; reviewText?: string
}
export type StoredSquad = {
  id: string; slug: string; ref: string; name: string; from: string; to: string; dates: string; seats: number; status: SquadStatus
  host: string; hostId?: string; price?: number; transport?: string; stay?: string; notes?: string; isPublic: boolean; createdAt: string
  roster: Traveller[]
  /** Seats taken (people on the roster). */ travellers: number
  /** Price × people on the roster. */ value: number
}
export type StoredClient = {
  id: string; name: string; role: 'Organiser' | 'Traveller'; city: string; trips: number; lastTrip: string; lifetime: number
  source: string; createdAt: string; phone?: string; email?: string; notes?: string
}
export type Post = {
  id: string; account: 'jetsetterss' | 'advisors'; date: string /* yyyy-mm-dd */; type: PostType; title: string
  time?: string; theme?: string; caption?: string; squadId?: string; status: 'draft' | 'scheduled'
}
export type Campaign = {
  id: string; name: string; goal: string; from: string; to: string; channels: string[]; offer?: string
  callsPerWeek?: number; messagesPerWeek?: number; createdAt: string
}
export type Invite = {
  id: string; name: string; phone: string; city: string; niche?: string; source: 'invite' | 'application'
  people?: string; instagram?: string; status: string; createdAt: string
}
export type Note = {
  id: string; day: 'Today' | 'Yesterday' | 'Earlier'; kind: NoteKind; icon: IconName; tone: string
  title: string; sub: string; time: string; unread: boolean; to: string; at: string
}
export type Person = {
  id: string; name: string; email: string; phone: string; role: Role; teamRole?: TeamRole; city: string; niche?: string; createdAt: string
}
export type TeamInvite = { email: string; name: string; teamRole: TeamRole; createdAt: string }
export type TaskStatus = 'todo' | 'doing' | 'done'
export type TaskPriority = 'low' | 'normal' | 'high'
export type Task = {
  id: string; title: string; notes?: string; assigneeId?: string; dueAt?: string; priority: TaskPriority; status: TaskStatus
  leadId?: string; squadId?: string; remindedAt?: string; doneAt?: string; createdBy?: string; createdAt: string
}
export type Audience = 'advisors' | 'clients' | 'team'
export type Broadcast = {
  id: string; subject: string; preheader?: string; body: string; audience: Audience
  status: 'draft' | 'sending' | 'scheduled' | 'sent' | 'failed'; recipients: number
  scheduledAt?: string; sentAt?: string; error?: string; createdAt: string
}

export type State = {
  /** False until the first load from Supabase has finished. */
  loaded: boolean
  leads: StoredLead[]
  squads: StoredSquad[]
  clients: StoredClient[]
  posts: Post[]
  campaigns: Campaign[]
  invites: Invite[]
  notifications: Note[]
  settings: Record<string, unknown>
  people: Person[]
  teamInvites: TeamInvite[]
  broadcasts: Broadcast[]
  tasks: Task[]
}
const empty = (): State => ({ loaded: false, leads: [], squads: [], clients: [], posts: [], campaigns: [], invites: [], notifications: [], settings: {}, people: [], teamInvites: [], broadcasts: [], tasks: [] })

/* ---------- helpers ---------- */
export const newId = () => crypto.randomUUID()
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 48) || 'squad'
const short = (name: string) => name.split(' ')[0]
const und = <T,>(v: T | null | undefined) => (v ?? undefined) as T | undefined
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()
export const clock = (iso: string) => {
  const d = new Date(iso), now = new Date()
  if (isNaN(d.getTime())) return ''
  if (sameDay(d, now)) return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  const y = new Date(now); y.setDate(now.getDate() - 1)
  if (sameDay(d, y)) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
const dayOf = (iso: string): Note['day'] => {
  const d = new Date(iso), now = new Date(), y = new Date(now); y.setDate(now.getDate() - 1)
  return sameDay(d, now) ? 'Today' : sameDay(d, y) ? 'Yesterday' : 'Earlier'
}

/* ---------- rows → app objects ---------- */
type LeadRow = Row<'leads'> & { lead_messages?: Row<'lead_messages'>[] }
type SquadRow = Row<'squads'> & { travellers?: Row<'travellers'>[] }
const toLead = (r: LeadRow): StoredLead => ({
  id: r.id, ref: r.ref, name: r.name, kind: r.kind, seats: r.seats, value: r.value, source: r.source, next: r.next, stage: r.stage as Stage,
  city: und(r.city), advisor: und(r.advisor_name), advisorId: und(r.advisor_id), createdAt: r.created_at, lost: r.lost,
  phone: und(r.phone), groupType: und(r.group_type), dates: und(r.dates), destination: und(r.destination), wants: und(r.wants),
  quote: (r.quote ?? undefined) as Quote | undefined,
  followUpAt: und(r.follow_up_at), followUpNote: und(r.follow_up_note), remindedAt: und(r.reminded_at),
  messages: [...(r.lead_messages ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((m) => ({ id: m.id, from: m.direction as 'in' | 'out', text: m.body, time: clock(m.created_at), at: m.created_at })),
})
const toTraveller = (t: Row<'travellers'>): Traveller => ({
  id: t.id, name: t.name, short: short(t.name), paid: t.paid, phone: und(t.phone), linkSentAt: und(t.link_sent_at),
  reviewAskedAt: und(t.review_asked_at), reviewStars: und(t.review_stars), reviewText: und(t.review_text),
})
const toSquad = (r: SquadRow): StoredSquad => {
  const roster = [...(r.travellers ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)).map(toTraveller)
  return {
    id: r.id, slug: r.slug, ref: r.ref, name: r.name, from: r.from_city, to: r.to_city, dates: r.dates, seats: r.seats, status: r.status as SquadStatus,
    host: r.host_name ?? '', hostId: und(r.host_id), price: und(r.price), transport: und(r.transport), stay: und(r.stay), notes: und(r.notes),
    isPublic: r.is_public, createdAt: r.created_at, roster, travellers: roster.length, value: roster.length * (r.price ?? 0),
  }
}
const toClient = (r: Row<'clients'>): StoredClient => ({
  id: r.id, name: r.name, role: r.role as StoredClient['role'], city: r.city, trips: r.trips, lastTrip: r.last_trip, lifetime: r.lifetime,
  source: r.source, createdAt: r.created_at, phone: und(r.phone), email: und(r.email), notes: und(r.notes),
})
const toPost = (r: Row<'posts'>): Post => ({
  id: r.id, account: r.account as Post['account'], date: r.scheduled_on, type: r.type as PostType, title: r.title,
  time: und(r.time), theme: und(r.theme), caption: und(r.caption), squadId: und(r.squad_id), status: r.status as Post['status'],
})
const toCampaign = (r: Row<'campaigns'>): Campaign => ({
  id: r.id, name: r.name, goal: r.goal, from: r.starts_on, to: r.ends_on, channels: r.channels, offer: und(r.offer_squad_id),
  callsPerWeek: und(r.calls_per_week), messagesPerWeek: und(r.messages_per_week), createdAt: r.created_at,
})
const toInvite = (r: Row<'advisor_applications'>): Invite => ({
  id: r.id, name: r.name, phone: r.phone, city: r.city, niche: und(r.niche), source: r.source as Invite['source'],
  people: und(r.people), instagram: und(r.instagram), status: r.status, createdAt: r.created_at,
})
const toNote = (r: Row<'notifications'>, read: Set<string>): Note => ({
  id: r.id, day: dayOf(r.created_at), kind: r.kind as NoteKind, icon: r.icon as IconName, tone: r.tone, title: r.title, sub: r.sub,
  time: clock(r.created_at), unread: !read.has(r.id), to: r.link, at: r.created_at,
})
const toBroadcast = (r: Row<'broadcasts'>): Broadcast => ({
  id: r.id, subject: r.subject, preheader: und(r.preheader), body: r.body, audience: r.audience as Audience, status: r.status as Broadcast['status'],
  recipients: r.recipients, scheduledAt: und(r.scheduled_at), sentAt: und(r.sent_at), error: und(r.error), createdAt: r.created_at,
})
const toTask = (r: Row<'tasks'>): Task => ({
  id: r.id, title: r.title, notes: und(r.notes), assigneeId: und(r.assignee_id), dueAt: und(r.due_at), priority: r.priority as TaskPriority,
  status: r.status as TaskStatus, leadId: und(r.lead_id), squadId: und(r.squad_id), remindedAt: und(r.reminded_at), doneAt: und(r.done_at),
  createdBy: und(r.created_by), createdAt: r.created_at,
})
const toPerson = (p: Row<'profiles'>): Person => ({
  id: p.id, name: p.name, email: p.email, phone: p.phone ?? '', role: p.role as Role, teamRole: und(p.team_role) as TeamRole | undefined,
  city: p.city, niche: und(p.niche), createdAt: p.created_at,
})

/* Each part of the state loads on its own, so a live change reloads only the part it touched. */
type Slice = 'leads' | 'squads' | 'clients' | 'posts' | 'campaigns' | 'invites' | 'notifications' | 'settings' | 'people' | 'teamInvites' | 'broadcasts' | 'tasks'
const rows = async <T,>(q: PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> => {
  const r = await q
  if (r.error) throw r.error
  return r.data ?? []
}
const LOAD: Record<Slice, (userId: string) => Promise<Partial<State>>> = {
  leads: async () => ({ leads: (await rows<LeadRow>(supabase.from('leads').select('*, lead_messages(*)').order('created_at', { ascending: false }))).map(toLead) }),
  squads: async () => ({ squads: (await rows<SquadRow>(supabase.from('squads').select('*, travellers(*)').order('created_at', { ascending: false }))).map(toSquad) }),
  clients: async () => ({ clients: (await rows<Row<'clients'>>(supabase.from('clients').select('*').order('created_at', { ascending: false }))).map(toClient) }),
  posts: async () => ({ posts: (await rows<Row<'posts'>>(supabase.from('posts').select('*').order('scheduled_on'))).map(toPost) }),
  campaigns: async () => ({ campaigns: (await rows<Row<'campaigns'>>(supabase.from('campaigns').select('*').order('created_at', { ascending: false }))).map(toCampaign) }),
  invites: async () => ({ invites: (await rows<Row<'advisor_applications'>>(supabase.from('advisor_applications').select('*').order('created_at', { ascending: false }))).map(toInvite) }),
  notifications: async (userId) => {
    const [notes, reads] = await Promise.all([
      rows<Row<'notifications'>>(supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(200)),
      rows<{ notification_id: string }>(supabase.from('notification_reads').select('notification_id').eq('user_id', userId)),
    ])
    const read = new Set(reads.map((r) => r.notification_id))
    return { notifications: notes.map((n) => toNote(n, read)) }
  },
  settings: async () => ({ settings: Object.fromEntries((await rows<Row<'app_settings'>>(supabase.from('app_settings').select('*'))).map((x) => [x.key, x.value])) }),
  people: async () => ({ people: (await rows<Row<'profiles'>>(supabase.from('profiles').select('*').order('created_at'))).map(toPerson) }),
  teamInvites: async () => ({ teamInvites: (await rows<Row<'team_invites'>>(supabase.from('team_invites').select('*').order('created_at')))
    .map((t) => ({ email: t.email, name: t.name, teamRole: t.team_role as TeamRole, createdAt: t.created_at })) }),
  broadcasts: async () => ({ broadcasts: (await rows<Row<'broadcasts'>>(supabase.from('broadcasts').select('*').order('created_at', { ascending: false }))).map(toBroadcast) }),
  tasks: async () => ({ tasks: (await rows<Row<'tasks'>>(supabase.from('tasks').select('*').order('created_at', { ascending: false }))).map(toTask) }),
}
const ALL_SLICES = Object.keys(LOAD) as Slice[]
/** Which part of the state each live table feeds. */
const SLICE_OF: Record<(typeof TABLES)[number], Slice> = {
  leads: 'leads', lead_messages: 'leads', squads: 'squads', travellers: 'squads', clients: 'clients', posts: 'posts',
  campaigns: 'campaigns', advisor_applications: 'invites', notifications: 'notifications', app_settings: 'settings',
  profiles: 'people', team_invites: 'teamInvites', broadcasts: 'broadcasts', tasks: 'tasks',
}

/** Load the given parts (all of them on sign-in), in parallel. */
async function fetchSlices(userId: string, slices: Slice[]): Promise<Partial<State>> {
  const parts = await Promise.all(slices.map((k) => LOAD[k](userId)))
  return Object.assign({}, ...parts)
}

/* ---------- context ---------- */
type Ctx = {
  state: State
  /** Last save error, shown as a toast by <StoreErrors />. */
  error: { message: string; at: number } | null
  actions: ReturnType<typeof makeActions>
  reload: () => void
}
const StoreCtx = createContext<Ctx | null>(null)
const nowIso = () => new Date().toISOString()

type Update = (fn: (s: State) => State) => void
function makeActions(update: Update, get: () => State, me: () => string | undefined, fail: (e: unknown) => void) {
  /** Run a Supabase write; on failure report it (the reload puts the screen back to what was saved). */
  const save = async (p: PromiseLike<{ error: unknown }>) => { const { error } = await p; if (error) fail(error); return !error }

  const notify = (n: { kind: NoteKind; icon: IconName; tone: string; title: string; sub: string; to: string }) => {
    const id = newId()
    update((s) => ({ ...s, notifications: [{ id, day: 'Today', time: clock(nowIso()), unread: true, at: nowIso(), ...n }, ...s.notifications] }))
    save(supabase.from('notifications').insert({ id, kind: n.kind, icon: n.icon, tone: n.tone, title: n.title, sub: n.sub, link: n.to }))
  }
  const personByName = (name?: string) => (name ? get().people.find((p) => p.name === name) : undefined)
  const leadRow = (l: Partial<StoredLead>): Tables['leads']['Update'] => {
    const r: Tables['leads']['Update'] = {}
    const map: [keyof StoredLead, keyof Tables['leads']['Update']][] = [
      ['name', 'name'], ['kind', 'kind'], ['seats', 'seats'], ['value', 'value'], ['source', 'source'], ['next', 'next'], ['stage', 'stage'],
      ['city', 'city'], ['advisor', 'advisor_name'], ['advisorId', 'advisor_id'], ['lost', 'lost'], ['phone', 'phone'], ['groupType', 'group_type'],
      ['dates', 'dates'], ['destination', 'destination'], ['wants', 'wants'], ['quote', 'quote'],
      ['followUpAt', 'follow_up_at'], ['followUpNote', 'follow_up_note'],
    ]
    for (const [a, b] of map) if (a in l) (r as Record<string, unknown>)[b] = (l[a] ?? null) as Json
    return r
  }
  const travellerIds = (squadId: string, names: string[]) =>
    (get().squads.find((q) => q.id === squadId)?.roster ?? []).filter((t) => names.includes(t.name) || names.includes(t.id)).map((t) => t.id)
  const patchRoster = (squadId: string, ids: string[], patch: Partial<Traveller>) =>
    update((s) => ({ ...s, squads: s.squads.map((q) => (q.id === squadId ? { ...q, roster: q.roster.map((t) => (ids.includes(t.id) ? { ...t, ...patch } : t)) } : q)) }))

  return {
    notify,

    /* leads */
    addLead(input: Partial<StoredLead> & { name: string }): StoredLead {
      const advisor = input.advisorId ? get().people.find((p) => p.id === input.advisorId) : personByName(input.advisor)
      const lead: StoredLead = {
        id: newId(), ref: '', kind: 'Group trip', seats: 10, value: 0, source: 'WhatsApp', next: 'Say hello on WhatsApp', stage: 'New enquiry',
        createdAt: nowIso(), messages: [], lost: false, ...input, advisor: advisor?.name ?? input.advisor, advisorId: advisor?.id,
      }
      update((s) => ({ ...s, leads: [lead, ...s.leads] }))
      supabase.from('leads').insert({ id: lead.id, ...leadRow(lead), name: lead.name }).select('ref').single().then(({ data, error }) => {
        if (error) return fail(error)
        update((s) => ({ ...s, leads: s.leads.map((l) => (l.id === lead.id ? { ...l, ref: data.ref } : l)) }))
      })
      notify({ kind: 'Leads', icon: 'user', tone: 'white', title: `New lead: ${lead.name}`, sub: `${lead.kind} · ${lead.seats} seats · ${lead.source}`, to: `/leads/${lead.id}` })
      return lead
    },
    updateLead(id: string, patch: Partial<StoredLead> | ((l: StoredLead) => Partial<StoredLead>)) {
      const cur = get().leads.find((l) => l.id === id); if (!cur) return
      const p = typeof patch === 'function' ? patch(cur) : patch
      update((s) => ({ ...s, leads: s.leads.map((l) => (l.id === id ? { ...l, ...p } : l)) }))
      save(supabase.from('leads').update(leadRow(p)).eq('id', id))
    },
    moveLead(id: string, stage: Stage) {
      update((s) => ({ ...s, leads: s.leads.map((l) => (l.id === id ? { ...l, stage, lost: false } : l)) }))
      save(supabase.from('leads').update({ stage, lost: false }).eq('id', id))
    },
    sendMessage(id: string, text: string) {
      const msg: ChatMessage = { id: newId(), from: 'out', text, time: clock(nowIso()), at: nowIso() }
      update((s) => ({ ...s, leads: s.leads.map((l) => (l.id === id ? { ...l, messages: [...l.messages, msg] } : l)) }))
      save(supabase.from('lead_messages').insert({ id: msg.id, lead_id: id, direction: 'out', body: text }))
    },
    deleteLead(id: string) {
      update((s) => ({ ...s, leads: s.leads.filter((l) => l.id !== id) }))
      save(supabase.from('leads').delete().eq('id', id))
    },

    /* squads */
    addSquad(input: { name: string; to: string; from?: string; dates?: string; seats?: number; status?: SquadStatus; host?: string; hostId?: string; price?: number; transport?: string; stay?: string; notes?: string }): StoredSquad {
      const host = input.hostId ? get().people.find((p) => p.id === input.hostId) : personByName(input.host)
      const id = newId()
      const sq: StoredSquad = {
        id, slug: `${slugify(input.name)}-${id.slice(0, 4)}`, ref: '', name: input.name, from: input.from ?? 'Delhi', to: input.to,
        dates: input.dates ?? 'Dates to be set', seats: input.seats ?? 10, status: input.status ?? 'Filling', host: host?.name ?? input.host ?? '',
        hostId: host?.id, price: input.price, transport: input.transport, stay: input.stay, notes: input.notes, isPublic: true,
        createdAt: nowIso(), roster: [], travellers: 0, value: 0,
      }
      update((s) => ({ ...s, squads: [sq, ...s.squads] }))
      supabase.from('squads').insert({
        id, slug: sq.slug, name: sq.name, from_city: sq.from, to_city: sq.to, dates: sq.dates, seats: sq.seats, status: sq.status,
        host_id: sq.hostId ?? null, host_name: sq.host || null, price: sq.price ?? null, transport: sq.transport ?? null, stay: sq.stay ?? null, notes: sq.notes ?? null,
      }).select('ref').single().then(({ data, error }) => {
        if (error) return fail(error)
        update((s) => ({ ...s, squads: s.squads.map((q) => (q.id === id ? { ...q, ref: data.ref } : q)) }))
      })
      notify({ kind: 'Other', icon: 'mountain', tone: 'white', title: `Squad created: ${sq.name}`, sub: `${sq.from} → ${sq.to} · ${sq.seats} seats`, to: `/squads/${id}` })
      return sq
    },
    updateSquad(id: string, patch: Partial<Pick<StoredSquad, 'name' | 'from' | 'to' | 'dates' | 'seats' | 'status' | 'price' | 'transport' | 'stay' | 'notes' | 'isPublic' | 'host' | 'hostId'>>) {
      update((s) => ({ ...s, squads: s.squads.map((q) => (q.id === id ? { ...q, ...patch, value: q.travellers * ((patch.price ?? q.price) || 0) } : q)) }))
      const r: Tables['squads']['Update'] = {}
      if (patch.name !== undefined) r.name = patch.name
      if (patch.from !== undefined) r.from_city = patch.from
      if (patch.to !== undefined) r.to_city = patch.to
      if (patch.dates !== undefined) r.dates = patch.dates
      if (patch.seats !== undefined) r.seats = patch.seats
      if (patch.status !== undefined) r.status = patch.status
      if (patch.price !== undefined) r.price = patch.price
      if (patch.transport !== undefined) r.transport = patch.transport
      if (patch.stay !== undefined) r.stay = patch.stay
      if (patch.notes !== undefined) r.notes = patch.notes
      if (patch.isPublic !== undefined) r.is_public = patch.isPublic
      if (patch.host !== undefined) r.host_name = patch.host
      if (patch.hostId !== undefined) r.host_id = patch.hostId
      save(supabase.from('squads').update(r).eq('id', id))
    },
    addTraveller(squadId: string, name: string, phone?: string) {
      const t: Traveller = { id: newId(), name, short: short(name), paid: false, phone }
      update((s) => ({ ...s, squads: s.squads.map((q) => (q.id === squadId ? { ...q, roster: [...q.roster, t], travellers: q.travellers + 1, value: (q.travellers + 1) * (q.price ?? 0) } : q)) }))
      save(supabase.from('travellers').insert({ id: t.id, squad_id: squadId, name, phone: phone ?? null }))
      return t
    },
    removeTraveller(squadId: string, travellerId: string) {
      update((s) => ({ ...s, squads: s.squads.map((q) => (q.id === squadId ? { ...q, roster: q.roster.filter((t) => t.id !== travellerId), travellers: q.travellers - 1, value: (q.travellers - 1) * (q.price ?? 0) } : q)) }))
      save(supabase.from('travellers').delete().eq('id', travellerId))
    },
    /** Mark deposit links as sent to these travellers (names or ids). */
    sendDepositLinks(squadId: string, names: string[]) {
      const ids = travellerIds(squadId, names), at = nowIso()
      patchRoster(squadId, ids, { linkSentAt: at })
      save(supabase.from('travellers').update({ link_sent_at: at }).in('id', ids))
      notify({ kind: 'Payments', icon: 'rupee', tone: 'ink', title: `Deposit links sent to ${ids.length}`, sub: names.map(short).join(', '), to: `/squads/${squadId}` })
    },
    /** Hold seats as a signed-in user would from the public page (adds travellers and a lead). */
    async holdSeat(slug: string, name: string, phone: string, people: number) {
      const { data, error } = await supabase.rpc('hold_seat', { p_slug: slug, p_name: name, p_phone: phone, p_people: people })
      if (error) { fail(error); return null }
      return data as { held: number; waitlisted: number; seatsLeft: number }
    },
    markDepositPaid(squadId: string, name: string) {
      const ids = travellerIds(squadId, [name])
      patchRoster(squadId, ids, { paid: true })
      save(supabase.from('travellers').update({ paid: true }).in('id', ids))
    },
    askReviews(squadId: string, names: string[]) {
      const ids = travellerIds(squadId, names), at = nowIso()
      patchRoster(squadId, ids, { reviewAskedAt: at })
      save(supabase.from('travellers').update({ review_asked_at: at }).in('id', ids))
    },
    saveReview(squadId: string, travellerId: string, stars: number, text: string) {
      patchRoster(squadId, [travellerId], { reviewStars: stars, reviewText: text })
      save(supabase.from('travellers').update({ review_stars: stars, review_text: text || null }).eq('id', travellerId))
    },

    /* clients */
    addClient(input: Partial<StoredClient> & { name: string }): StoredClient {
      const c: StoredClient = { id: newId(), role: 'Organiser', city: '', trips: 0, lastTrip: 'No trips yet', lifetime: 0, source: 'WhatsApp', createdAt: nowIso(), ...input }
      update((s) => ({ ...s, clients: [c, ...s.clients] }))
      save(supabase.from('clients').insert({ id: c.id, name: c.name, role: c.role, city: c.city, trips: c.trips, last_trip: c.lastTrip, lifetime: c.lifetime, source: c.source, phone: c.phone ?? null, email: c.email?.trim().toLowerCase() || null, notes: c.notes ?? null }))
      return c
    },
    updateClient(id: string, patch: Partial<Pick<StoredClient, 'notes' | 'phone' | 'email' | 'city' | 'trips' | 'lastTrip' | 'lifetime'>>) {
      update((s) => ({ ...s, clients: s.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
      const r: Tables['clients']['Update'] = {}
      if (patch.notes !== undefined) r.notes = patch.notes
      if (patch.phone !== undefined) r.phone = patch.phone
      if (patch.email !== undefined) r.email = patch.email.trim().toLowerCase() || null
      if (patch.city !== undefined) r.city = patch.city
      if (patch.trips !== undefined) r.trips = patch.trips
      if (patch.lastTrip !== undefined) r.last_trip = patch.lastTrip
      if (patch.lifetime !== undefined) r.lifetime = patch.lifetime
      save(supabase.from('clients').update(r).eq('id', id))
    },

    /* content & campaigns */
    addPost(input: Omit<Post, 'id'>): Post {
      const p: Post = { id: newId(), ...input }
      update((s) => ({ ...s, posts: [...s.posts, p] }))
      save(supabase.from('posts').insert({ id: p.id, account: p.account, scheduled_on: p.date, type: p.type, title: p.title, time: p.time ?? null, theme: p.theme ?? null, caption: p.caption ?? null, squad_id: p.squadId ?? null, status: p.status }))
      return p
    },
    updatePost(id: string, patch: Partial<Post>) {
      update((s) => ({ ...s, posts: s.posts.map((p) => (p.id === id ? { ...p, ...patch } : p)) }))
      const r: Tables['posts']['Update'] = {}
      if (patch.account !== undefined) r.account = patch.account
      if (patch.date !== undefined) r.scheduled_on = patch.date
      if (patch.type !== undefined) r.type = patch.type
      if (patch.title !== undefined) r.title = patch.title
      if (patch.time !== undefined) r.time = patch.time
      if (patch.theme !== undefined) r.theme = patch.theme
      if (patch.caption !== undefined) r.caption = patch.caption
      if (patch.squadId !== undefined) r.squad_id = patch.squadId
      if (patch.status !== undefined) r.status = patch.status
      save(supabase.from('posts').update(r).eq('id', id))
    },
    deletePost(id: string) {
      update((s) => ({ ...s, posts: s.posts.filter((p) => p.id !== id) }))
      save(supabase.from('posts').delete().eq('id', id))
    },
    addCampaign(input: Omit<Campaign, 'id' | 'createdAt'>): Campaign {
      const c: Campaign = { id: newId(), createdAt: nowIso(), ...input }
      const offer = c.offer && get().squads.some((q) => q.id === c.offer) ? c.offer : null
      update((s) => ({ ...s, campaigns: [c, ...s.campaigns] }))
      save(supabase.from('campaigns').insert({ id: c.id, name: c.name, goal: c.goal, starts_on: c.from, ends_on: c.to, channels: c.channels, offer_squad_id: offer, calls_per_week: c.callsPerWeek ?? null, messages_per_week: c.messagesPerWeek ?? null }))
      return c
    },

    /* advisors */
    addInvite(input: Omit<Invite, 'id' | 'createdAt' | 'status'> & { status?: string }): Invite {
      const inv: Invite = { id: newId(), createdAt: nowIso(), status: 'new', ...input }
      update((s) => ({ ...s, invites: [inv, ...s.invites] }))
      save(supabase.from('advisor_applications').insert({ id: inv.id, name: inv.name, phone: inv.phone, city: inv.city, niche: inv.niche ?? null, source: inv.source, people: inv.people ?? null, instagram: inv.instagram ?? null }))
      notify({ kind: 'Advisors', icon: 'send', tone: 'white', title: `Invite sent to ${inv.name}`, sub: `${inv.city}${inv.niche ? ' · ' + inv.niche : ''}`, to: '/advisors' })
      return inv
    },
    setApplicationStatus(id: string, status: 'new' | 'contacted' | 'joined' | 'declined') {
      update((s) => ({ ...s, invites: s.invites.map((i) => (i.id === id ? { ...i, status } : i)) }))
      save(supabase.from('advisor_applications').update({ status }).eq('id', id))
    },

    /* team */
    inviteTeammate(email: string, name: string, teamRole: Exclude<TeamRole, 'Owner'>) {
      const e = email.trim().toLowerCase()
      update((s) => ({ ...s, teamInvites: [...s.teamInvites.filter((t) => t.email !== e), { email: e, name, teamRole, createdAt: nowIso() }] }))
      return save(supabase.from('team_invites').upsert({ email: e, name, team_role: teamRole, invited_by: me() ?? null }))
    },
    cancelTeamInvite(email: string) {
      update((s) => ({ ...s, teamInvites: s.teamInvites.filter((t) => t.email !== email) }))
      save(supabase.from('team_invites').delete().eq('email', email))
    },
    /** Change a teammate's role, or pass null to take them off the team (they become an advisor). */
    setTeamRole(profileId: string, teamRole: TeamRole | null) {
      update((s) => ({ ...s, people: s.people.map((p) => (p.id === profileId ? { ...p, role: teamRole ? 'team' : 'advisor', teamRole: teamRole ?? undefined } : p)) }))
      return save(supabase.from('profiles').update({ role: teamRole ? 'team' : 'advisor', team_role: teamRole }).eq('id', profileId))
    },

    /* tasks (the assignee gets an email when assigned and when due) */
    addTask(input: Omit<Task, 'id' | 'createdAt' | 'status' | 'priority'> & { status?: TaskStatus; priority?: TaskPriority }): Task {
      const t: Task = { id: newId(), createdAt: nowIso(), status: 'todo', priority: 'normal', createdBy: me(), ...input }
      update((s) => ({ ...s, tasks: [t, ...s.tasks] }))
      save(supabase.from('tasks').insert({
        id: t.id, title: t.title, notes: t.notes ?? null, assignee_id: t.assigneeId ?? null, due_at: t.dueAt ?? null,
        priority: t.priority, status: t.status, lead_id: t.leadId ?? null, squad_id: t.squadId ?? null,
      }))
      return t
    },
    updateTask(id: string, patch: Partial<Omit<Task, 'id' | 'createdAt'>>) {
      update((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch, ...(patch.status ? { doneAt: patch.status === 'done' ? nowIso() : undefined } : {}), ...('dueAt' in patch ? { remindedAt: undefined } : {}) } : t)) }))
      const r: Tables['tasks']['Update'] = {}
      if ('title' in patch) r.title = patch.title!
      if ('notes' in patch) r.notes = patch.notes ?? null
      if ('assigneeId' in patch) r.assignee_id = patch.assigneeId ?? null
      if ('dueAt' in patch) r.due_at = patch.dueAt ?? null
      if ('priority' in patch) r.priority = patch.priority!
      if ('status' in patch) r.status = patch.status!
      if ('leadId' in patch) r.lead_id = patch.leadId ?? null
      if ('squadId' in patch) r.squad_id = patch.squadId ?? null
      save(supabase.from('tasks').update(r).eq('id', id))
    },
    deleteTask(id: string) {
      update((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }))
      save(supabase.from('tasks').delete().eq('id', id))
    },

    /* email broadcasts (sent by the `broadcast` edge function through Resend) */
    /** Save a draft (new or edited); resolves once it's in the database, or null if the save failed. */
    async saveBroadcast(input: Pick<Broadcast, 'subject' | 'body' | 'audience'> & { id?: string; preheader?: string; scheduledAt?: string }): Promise<Broadcast | null> {
      const existing = input.id ? get().broadcasts.find((b) => b.id === input.id) : undefined
      const b: Broadcast = { ...(existing ?? { id: newId(), status: 'draft', recipients: 0, createdAt: nowIso() }), ...input, id: input.id ?? existing?.id ?? newId() } as Broadcast
      update((s) => ({ ...s, broadcasts: existing ? s.broadcasts.map((x) => (x.id === b.id ? b : x)) : [b, ...s.broadcasts] }))
      const row = { subject: b.subject, body: b.body, audience: b.audience, preheader: b.preheader || null, scheduled_at: b.scheduledAt || null }
      const ok = await save(existing ? supabase.from('broadcasts').update(row).eq('id', b.id) : supabase.from('broadcasts').insert({ id: b.id, ...row }))
      return ok ? b : null
    },
    deleteBroadcast(id: string) {
      update((s) => ({ ...s, broadcasts: s.broadcasts.filter((b) => b.id !== id) }))
      save(supabase.from('broadcasts').delete().eq('id', id))
    },

    /* notifications & settings */
    markAllRead() {
      const ids = get().notifications.filter((n) => n.unread).map((n) => n.id), uid = me()
      if (!ids.length || !uid) return
      update((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, unread: false })) }))
      save(supabase.from('notification_reads').upsert(ids.map((notification_id) => ({ user_id: uid, notification_id }))))
    },
    markRead(id: string) {
      const uid = me(); if (!uid) return
      update((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, unread: false } : n)) }))
      save(supabase.from('notification_reads').upsert({ user_id: uid, notification_id: id }))
    },
    saveSettings(patch: Record<string, unknown>) {
      update((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
      save(supabase.from('app_settings').upsert(Object.entries(patch).map(([key, value]) => ({ key, value: (value ?? null) as NonNullable<Json>, updated_at: nowIso() }))))
    },
  }
}

const TABLES = ['leads', 'lead_messages', 'squads', 'travellers', 'clients', 'posts', 'campaigns', 'advisor_applications', 'notifications', 'app_settings', 'profiles', 'team_invites', 'broadcasts', 'tasks'] as const

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [state, setState] = useState<State>(empty)
  const [error, setError] = useState<Ctx['error']>(null)
  const ref = useRef(state); ref.current = state
  const uid = useRef<string | undefined>(undefined); uid.current = user?.id

  const load = useCallback((slices: Slice[]) => {
    const id = uid.current
    if (!id) return
    fetchSlices(id, slices)
      .then((part) => { if (uid.current === id) setState((s) => ({ ...s, ...part, loaded: true })) })
      .catch((e) => setError({ message: errText(e), at: Date.now() }))
  }, [])
  const reload = useCallback(() => load(ALL_SLICES), [load])
  const fail = useCallback((e: unknown) => { setError({ message: errText(e), at: Date.now() }); reload() }, [reload])

  // Load when someone signs in; clear when they sign out.
  useEffect(() => {
    if (!user?.id) { setState(empty()); return }
    reload()
  }, [user?.id, user?.role, reload])

  // Live updates: a change reloads only the part of the state its table feeds (debounced, so a burst of
  // changes is one reload per part). The other parts keep their identity, so screens that don't use them don't redraw.
  useEffect(() => {
    if (!user?.id) return
    let t: ReturnType<typeof setTimeout> | undefined
    const pending = new Set<Slice>()
    const soon = (slice: Slice) => {
      pending.add(slice)
      clearTimeout(t)
      t = setTimeout(() => { const due = [...pending]; pending.clear(); load(due) }, 350)
    }
    const ch = supabase.channel('crm-live')
    for (const table of TABLES) ch.on('postgres_changes', { event: '*', schema: 'public', table }, () => soon(SLICE_OF[table]))
    ch.subscribe()
    return () => { clearTimeout(t); supabase.removeChannel(ch) }
  }, [user?.id, load])

  const update = useCallback<Update>((fn) => setState((s) => fn(s)), [])
  const actions = useMemo(() => makeActions(update, () => ref.current, () => uid.current, fail), [update, fail])
  const value = useMemo(() => ({ state, error, actions, reload }), [state, error, actions, reload])
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}

/* ---------- edge functions ---------- */
/** Call an edge function as the signed-in user; returns its JSON, or { error } with a readable message. */
export async function callFunction<T = Record<string, unknown>>(name: 'team-invite' | 'broadcast' | 'daily-summary' | 'email-status', body: Record<string, unknown> = {}): Promise<T & { error?: string }> {
  const { data, error } = await supabase.functions.invoke(name, { body })
  if (error) {
    // the function's own { error } message is in the response body
    const ctx = (error as { context?: Response }).context
    try { const j = ctx ? await ctx.json() : null; if (j?.error) return { error: String(j.error) } as T & { error: string } } catch { /* not JSON */ }
    return { error: errText(error) } as T & { error: string }
  }
  return (data ?? {}) as T & { error?: string }
}
/** Who a broadcast audience reaches right now (people with an email address). */
export const audienceCount = (s: State, a: Audience) =>
  a === 'clients' ? s.clients.filter((c) => c.email).length : s.people.filter((p) => p.email && p.role === (a === 'team' ? 'team' : 'advisor')).length

/* ---------- handy selectors ---------- */
export const isOverdue = (t: Task) => t.status !== 'done' && !!t.dueAt && new Date(t.dueAt).getTime() < Date.now()
export const openTasksFor = (s: State, personId: string) => s.tasks.filter((t) => t.assigneeId === personId && t.status !== 'done')
const num = (v: unknown, fallback: number) => { const n = Number(String(v ?? '').replace(/[^\d.]/g, '')); return n > 0 ? n : fallback }
/** Deposit per seat from Settings (₹9,750 by default). */
export const depositOf = (s: State) => num(s.settings.deposit, 9750)
/** Advisor seat bonus from Settings (₹1,000 by default). */
export const seatBonusOf = (s: State) => num(s.settings.seatBonus, 1000)
/** Days before travel the balance is due (14 by default). */
export const balanceDaysOf = (s: State) => num(s.settings.balanceDays, 14)
/** Advisor margin share range from Settings (70–80% by default). */
export const marginOf = (s: State) => ({ min: num(s.settings.marginMin, 70), max: num(s.settings.marginMax, 80) })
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
export const advisorsOf = (s: State) => s.people.filter((p) => p.role === 'advisor')
export const teamOf = (s: State) => s.people.filter((p) => p.role === 'team')
/** Seats an advisor has filled: travellers on the squads they host. */
export const seatsFilledBy = (s: State, personId: string) =>
  s.squads.filter((q) => q.hostId === personId).reduce((a, q) => a + q.travellers, 0)
