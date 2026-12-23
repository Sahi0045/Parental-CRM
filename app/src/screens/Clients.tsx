import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Icon } from '../components/Icon'
import { Avatar, Chip, EmptyState, IconButton, PageHead, Thumb, cx } from '../components/ui'
import { useOverlay, useToast } from '../components/overlay'
import { inr, lakh } from '../data'
import { useStore, type StoredClient, type StoredLead, type StoredSquad } from '../store'
import './Clients.css'

type Trip = { id: string; route: string; dates: string; value: number; upcoming: boolean }

const monthYear = (iso: string) => {
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
}
const last10 = (s?: string) => (s ?? '').replace(/\D/g, '').slice(-10)

/* Trips come from real squads: any squad whose roster has this client (by phone, else by name). */
function tripsFor(c: StoredClient, squads: StoredSquad[]): Trip[] {
  const phone = last10(c.phone), name = c.name.trim().toLowerCase()
  return squads
    .filter((q) => q.roster.some((t) => (phone.length === 10 && last10(t.phone) === phone) || t.name.trim().toLowerCase() === name))
    .map((q) => ({ id: q.id, route: `${q.from} → ${q.to}`, dates: q.dates, value: q.price ?? 0, upcoming: q.status !== 'Travelled' }))
}
/* People brought: seats on this client's won leads (deposit paid or travelled). */
function broughtBy(c: StoredClient, leads: StoredLead[]) {
  const phone = last10(c.phone), name = c.name.trim().toLowerCase()
  return leads
    .filter((l) => !l.lost && (l.stage === 'Deposit paid' || l.stage === 'Travelled'))
    .filter((l) => (phone.length === 10 && last10(l.phone) === phone) || l.name.trim().toLowerCase() === name)
    .reduce((a, l) => a + l.seats, 0)
}

/* Email for broadcasts, editable in place (saved when you leave the field). */
function ClientEmail({ client }: { client: StoredClient }) {
  const { actions } = useStore()
  const toast = useToast()
  const [v, setV] = useState(client.email ?? '')
  useEffect(() => { setV(client.email ?? '') }, [client.id, client.email])
  const save = () => {
    const e = v.trim().toLowerCase()
    if (e === (client.email ?? '')) return
    if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) { toast('That email doesn’t look right'); return }
    actions.updateClient(client.id, { email: e })
    toast(e ? 'Email saved' : 'Email removed')
  }
  return (
    <div className="client-note">
      <Icon name="mail" />
      <input className="client-note-input" type="email" aria-label={`Email for ${client.name}`} value={v}
        placeholder="Add an email to include them in broadcasts" onChange={(e) => setV(e.target.value)} onBlur={save}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} />
    </div>
  )
}

function ClientNote({ client }: { client: StoredClient }) {
  const { actions } = useStore()
  const toast = useToast()
  const [text, setText] = useState(client.notes ?? '')
  useEffect(() => { setText(client.notes ?? '') }, [client.id, client.notes])
  const save = () => {
    const v = text.trim()
    if (v === (client.notes ?? '')) return
    actions.updateClient(client.id, { notes: v })
    toast('Note saved')
  }
  return (
    <div className="client-note">
      <Icon name="file" />
      <textarea className="client-note-input" aria-label={`Notes about ${client.name}`} value={text}
        placeholder="Add a note, like when they prefer a call or what they eat"
        onChange={(e) => setText(e.target.value)} onBlur={save} />
    </div>
  )
}

type RoleFilter = 'Organiser' | 'Traveller' | null

export default function Clients() {
  const { open } = useOverlay()
  const toast = useToast()
  const { state } = useStore()
  const clients = state.clients
  const [role, setRole] = useState<RoleFilter>(null)
  const [repeat, setRepeat] = useState(false)
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [sortByValue, setSortByValue] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => { if (searching) searchRef.current?.focus() }, [searching])

  // When a client is added (store puts it first), select it so its panel shows straight away.
  const newestId = clients[0]?.id
  const lastNewest = useRef(newestId)
  useEffect(() => {
    if (newestId && newestId !== lastNewest.current) setSelectedId(newestId)
    lastNewest.current = newestId
  }, [newestId])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const r = clients.filter((c) =>
      (!role || c.role === role) && (!repeat || c.trips > 1) && (!q || c.name.toLowerCase().includes(q)))
    return sortByValue ? [...r].sort((a, b) => b.lifetime - a.lifetime) : r
  }, [clients, role, repeat, query, sortByValue])

  const selected = rows.find((c) => c.id === selectedId) ?? rows[0]
  const trips = selected ? tripsFor(selected, state.squads) : []
  const brought = selected ? broughtBy(selected, state.leads) : 0
  const repeatCount = clients.filter((c) => c.trips > 1).length
  const sub = !state.loaded ? 'Loading clients' : clients.length === 0 ? 'Organisers and travellers you add will show here'
    : `${clients.length} ${clients.length === 1 ? 'organiser or traveller' : 'organisers and travellers'}${repeatCount ? ` · ${repeatCount} came back for a second trip` : ''}`
  const digits = selected ? last10(selected.phone) : ''

  const toggleRole = (r: Exclude<RoleFilter, null>) => setRole((cur) => (cur === r ? null : r))
  const closeSearch = () => { setSearching(false); setQuery('') }

  return (
    <>
      <TopNav />
      <PageHead
        title="Clients"
        sub={sub}
        actions={<>
          {searching ? (
            <div className="client-search">
              <Icon name="search" size={18} />
              <input ref={searchRef} className="input" placeholder="Search by name" aria-label="Search clients by name"
                value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && closeSearch()} />
              <IconButton icon="close" label="Close search" size="xs" variant="soft" onClick={closeSearch} />
            </div>
          ) : (
            <IconButton icon="search" label="Search clients" onClick={() => setSearching(true)} />
          )}
          <IconButton icon="sliders" label={sortByValue ? 'Sort by default order' : 'Sort by lifetime value'} variant={sortByValue ? 'active' : 'default'} onClick={() => setSortByValue((v) => !v)} />
          <button type="button" className={cx('chip', role === 'Organiser' && 'active')} aria-pressed={role === 'Organiser'} onClick={() => toggleRole('Organiser')}>Organisers</button>
          <button type="button" className={cx('chip', role === 'Traveller' && 'active')} aria-pressed={role === 'Traveller'} onClick={() => toggleRole('Traveller')}>Travellers</button>
          <button type="button" className={cx('chip', repeat && 'active')} aria-pressed={repeat} onClick={() => setRepeat((v) => !v)}>Repeat clients</button>
          <Chip variant="primary" icon="plus" onClick={() => open('add-client')}>Add client</Chip>
        </>}
      />

      <div className="clients-grid">
        <section className="card clients-table">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Name</th><th>Trips</th><th>Last trip</th><th>Lifetime</th><th>Source</th></tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const sel = selected?.id === c.id
                  return (
                    <tr key={c.id} className={cx('clickable', sel && 'selected')} tabIndex={0} aria-selected={sel}
                      onClick={() => setSelectedId(c.id)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedId(c.id) } }}>
                      <td>
                        <div className="row" style={{ gap: 12 }}>
                          <Avatar name={c.name} size={40} />
                          <div>
                            <div className="t-medium">{c.name}</div>
                            <div className="t-caption muted">{c.city ? `${c.role} · ${c.city}` : c.role}</div>
                          </div>
                        </div>
                      </td>
                      <td className="num">{c.trips}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{c.lastTrip}</td>
                      <td className="num">{inr(c.lifetime)}</td>
                      <td><span className="src-pill">{c.source}</span></td>
                    </tr>
                  )
                })}
                {rows.length === 0 && clients.length > 0 && (
                  <tr><td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 40 }}>No clients match. Try another name or filter.</td></tr>
                )}
                {state.loaded && clients.length === 0 && (
                  <tr><td colSpan={5}>
                    <EmptyState icon="user" title="No clients yet" sub="Organisers and travellers you save will show here with their trips and notes."
                      action={<Chip variant="primary" icon="plus" onClick={() => open('add-client')}>Add client</Chip>} />
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="card client-panel" aria-label="Client details" aria-live="polite">
          {selected ? (
            <>
              <div className="row top" style={{ gap: 14 }}>
                <Avatar name={selected.name} size={64} />
                <div className="grow">
                  <h2 className="t-title">{selected.name}</h2>
                  <div className="t-caption muted" style={{ marginTop: 4 }}>{[selected.role, selected.city, monthYear(selected.createdAt) && `client since ${monthYear(selected.createdAt)}`, selected.phone].filter(Boolean).join(' · ')}</div>
                </div>
                <IconButton icon="phone" label={`Call ${selected.name}`} variant="soft"
                  onClick={() => (digits.length === 10 ? window.open(`tel:+91${digits}`, '_self') : toast(`No phone number saved for ${selected.name}`))} />
                <IconButton icon="message" label={`Message ${selected.name} on WhatsApp`} variant="soft"
                  onClick={() => (digits.length === 10 ? window.open(`https://wa.me/91${digits}`, '_blank', 'noopener') : toast(`No WhatsApp number saved for ${selected.name}`))} />
              </div>

              <div className="client-stats">
                <div className="inner"><div className="t-caption muted">Trips</div><div className="t-heading num">{selected.trips}</div></div>
                <div className="inner"><div className="t-caption muted">People brought</div><div className="t-heading num">{brought}</div></div>
                <div className="inner"><div className="t-caption muted">Lifetime</div><div className="t-heading num">{lakh(selected.lifetime)}</div></div>
              </div>

              <h3 className="t-title" style={{ marginTop: 6 }}>Trips history</h3>
              <div className="stack" style={{ gap: 12 }}>
                {trips.length === 0 && (
                  <div className="inner trip-row">
                    <div className="grow">
                      <div className="t-medium">No trips yet</div>
                      <div className="t-caption muted">Squads they are on will show here</div>
                    </div>
                  </div>
                )}
                {trips.map((t) => (
                  <Link key={t.id} to={`/squads/${t.id}`} className="inner trip-row">
                    <Thumb size={64} />
                    <div className="grow">
                      <div className="t-medium">{t.route}</div>
                      <div className="t-caption muted">{t.dates}</div>
                      <div className={cx('t-caption', t.upcoming ? 'teal' : 'muted')}>{t.upcoming ? 'Upcoming' : 'Completed'}</div>
                    </div>
                    {t.value > 0 && <span className="num">{inr(t.value)}</span>}
                  </Link>
                ))}
              </div>

              <ClientEmail client={selected} />
              <ClientNote client={selected} />
            </>
          ) : (
            <p className="muted">{clients.length ? 'Pick a client to see their trips and notes.' : 'A client’s trips and notes will show here.'}</p>
          )}
        </aside>
      </div>
    </>
  )
}
