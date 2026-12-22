import { useEffect, useMemo, useRef, useState } from 'react'
import { TopNav } from '../components/Shell'
import { Icon } from '../components/Icon'
import { Avatar, Chip, IconButton, PageHead, Thumb, cx } from '../components/ui'
import { useOverlay, useToast } from '../components/overlay'
import { inr, lakh } from '../data'
import { useStore, type StoredClient } from '../store'
import './Clients.css'

type Trip = { route: string; dates: string; value: number; upcoming: boolean }
type Profile = { since: string; brought: number; trips: Trip[]; note: string }

/* Panel detail that data.ts doesn't carry. Ananya's is from the Figma file. */
const profiles: Record<string, Profile> = {
  'ananya-sharma': {
    since: 'Oct 2026', brought: 18,
    trips: [
      { route: 'Delhi → Shimla', dates: '24–27 Jan 2027', value: 116991, upcoming: true },
      { route: 'Delhi → Kasauli', dates: '17–19 Oct 2026', value: 78000, upcoming: false },
    ],
    note: 'Prefers WhatsApp after 6 pm. Vegetarian meals for 4 people. Referred by Meera Joshi.',
  },
  'rohit-verma': {
    since: 'Mar 2026', brought: 27,
    trips: [
      { route: 'Delhi → Shimla', dates: '28–31 Dec 2026', value: 129990, upcoming: false },
      { route: 'Delhi → Manali', dates: '12–15 Aug 2026', value: 104410, upcoming: false },
      { route: 'Delhi → Kasauli', dates: '4–6 Apr 2026', value: 78000, upcoming: false },
    ],
    note: 'Hosted the New Year Squad. Asked for a review link on 2 Jan. Likes the front seats in the tempo.',
  },
  'neha-kapoor': {
    since: 'Dec 2026', brought: 0,
    trips: [{ route: 'Delhi → Shimla', dates: 'Quote sent · 24–27 Jan', value: 129990, upcoming: true }],
    note: 'Came through Arjun Khanna. Waiting on the deposit link.',
  },
}

const monthYear = (iso: string) => {
  const d = new Date(iso)
  return isNaN(d.getTime()) ? 'Dec 2026' : d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
}

function profileFor(c: StoredClient): Profile {
  const seeded = profiles[c.id]
  if (seeded) return c.notes ? { ...seeded, note: c.notes } : seeded
  const where = c.city ? ` from ${c.city}` : ''
  // Added by the user: no trip history yet, only what they typed in.
  if (c.trips === 0) {
    return {
      since: monthYear(c.createdAt),
      brought: 0,
      trips: [],
      note: c.notes || (c.role === 'Organiser'
        ? `Organiser${where}. Found us via ${c.source}. No notes yet.`
        : `Traveller${where}. Found us via ${c.source}. No notes yet.`),
    }
  }
  const [place, when] = c.lastTrip.split(' · ')
  const from = c.city === 'Chandigarh' ? 'Chandigarh' : 'Delhi'
  return {
    since: when && /\d{4}/.test(when) ? when : 'Nov 2026',
    brought: c.role === 'Organiser' ? c.trips * 9 : 0,
    trips: [{ route: `${from} → ${place}`, dates: when ?? '', value: c.trips > 1 ? Math.round(c.lifetime / c.trips) : c.lifetime, upcoming: /2027|Mar/.test(when ?? '') }],
    note: c.notes || (c.role === 'Organiser'
      ? `Organiser from ${c.city}. Found us via ${c.source}. Prefers WhatsApp.`
      : `Travelled with a group from ${c.city}. Found us via ${c.source}.`),
  }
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
  const [selectedId, setSelectedId] = useState('ananya-sharma')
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
  const p = selected ? profileFor(selected) : null

  const toggleRole = (r: Exclude<RoleFilter, null>) => setRole((cur) => (cur === r ? null : r))
  const closeSearch = () => { setSearching(false); setQuery('') }

  return (
    <>
      <TopNav />
      <PageHead
        title="Clients"
        sub="214 organisers and travellers · 38 came back for a second trip"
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
                {rows.length === 0 && (
                  <tr><td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 40 }}>No clients match. Try another name or filter.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="card client-panel" aria-label="Client details" aria-live="polite">
          {selected && p ? (
            <>
              <div className="row top" style={{ gap: 14 }}>
                <Avatar name={selected.name} size={64} />
                <div className="grow">
                  <h2 className="t-title">{selected.name}</h2>
                  <div className="t-caption muted" style={{ marginTop: 4 }}>{[selected.role, selected.city, `client since ${p.since}`, selected.phone].filter(Boolean).join(' · ')}</div>
                </div>
                <IconButton icon="phone" label={`Call ${selected.name}`} variant="soft" onClick={() => toast(`Calling ${selected.name}${selected.phone ? ` on ${selected.phone}` : ''}…`)} />
                <IconButton icon="message" label={`Message ${selected.name} on WhatsApp`} variant="soft" onClick={() => toast(`Opened WhatsApp chat with ${selected.name.split(' ')[0]}`)} />
              </div>

              <div className="client-stats">
                <div className="inner"><div className="t-caption muted">Trips</div><div className="t-heading num">{selected.trips}</div></div>
                <div className="inner"><div className="t-caption muted">People brought</div><div className="t-heading num">{p.brought}</div></div>
                <div className="inner"><div className="t-caption muted">Lifetime</div><div className="t-heading num">{lakh(selected.lifetime)}</div></div>
              </div>

              <h3 className="t-title" style={{ marginTop: 6 }}>Trips history</h3>
              <div className="stack" style={{ gap: 12 }}>
                {p.trips.length === 0 && (
                  <div className="inner trip-row">
                    <div className="grow">
                      <div className="t-medium">No trips yet</div>
                      <div className="t-caption muted">Add them to a squad to start their history</div>
                    </div>
                  </div>
                )}
                {p.trips.map((t) => (
                  <div key={t.route + t.dates} className="inner trip-row">
                    <Thumb size={64} />
                    <div className="grow">
                      <div className="t-medium">{t.route}</div>
                      <div className="t-caption muted">{t.dates}</div>
                      <div className={cx('t-caption', t.upcoming ? 'teal' : 'muted')}>{t.upcoming ? 'Upcoming' : 'Completed'}</div>
                    </div>
                    <span className="num">{inr(t.value)}</span>
                  </div>
                ))}
              </div>

              <div className="client-note">
                <Icon name="file" />
                <p>{p.note}</p>
              </div>
            </>
          ) : (
            <p className="muted">Pick a client to see their trips and notes.</p>
          )}
        </aside>
      </div>
    </>
  )
}
