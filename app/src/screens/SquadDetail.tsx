import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { ArrowButton, Avatar, CardHead, Chip, EmptyState, IconButton, InfoRow, PageHead, RefStrip, cx } from '../components/ui'
import { useOverlay, useToast } from '../components/overlay'
import { inr } from '../data'
import { useStore, balanceDaysOf, depositOf, parseDates, type Person, type StoredSquad } from '../store'
import './SquadDetail.css'
import { LinkedTasks } from './Tasks'
import './Tasks.css'

type Stop = { name: string; time: string }

const shortDate = (iso: string) => {
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
const digits = (phone?: string) => (phone ?? '').replace(/\D/g, '')

function detailsFor(s: StoredSquad, people: Person[], DEPOSIT: number, balanceDays: number) {
  const travellers = s.roster
  const paid = travellers.filter((t) => t.paid).length
  const when = parseDates(s.dates)
  // No stored route yet: just where the squad leaves from and where it goes.
  const stops: Stop[] = [
    { name: s.from, time: when ? `${when.start} ${when.month}` : s.dates },
    { name: s.to, time: when ? `${when.start} ${when.month}` : '' },
  ]
  const host = (s.hostId ? people.find((p) => p.id === s.hostId) : undefined) ?? people.find((p) => p.name === s.host)
  // The first person on the roster is who booked the group.
  const contact = travellers[0]
  const nights = when && when.end > when.start ? when.end - when.start : null
  return {
    travellers,
    paid,
    deposits: paid * DEPOSIT,
    balance: Math.max(0, s.value - paid * DEPOSIT),
    contact,
    created: shortDate(s.createdAt),
    stops,
    nights,
    host,
    hostName: host?.name ?? s.host,
    hostSub: host ? `${host.role === 'advisor' ? 'Advisor' : 'Jetsetterss team'}${host.city ? ` · ${host.city}` : ''}` : 'Jetsetterss host',
    hostRole: host?.role === 'advisor' ? 'advisor' : 'host',
    balanceDue: when ? `${balanceDays} days before ${when.start} ${when.month}` : 'Set the dates first',
  }
}

/* ---------- Route: dashed path through the stops, a bus between two of them ---------- */
function RouteMap({ stops }: { stops: Stop[] }) {
  const W = 560, H = 190, x0 = 22, x1 = W - 22, yTop = 50, yBottom = 118
  const pts = stops.map((s, i) => {
    const t = stops.length === 1 ? 0 : i / (stops.length - 1)
    // A gentle climb, steeper at the start, like the hill road.
    const y = yBottom - (yBottom - yTop) * Math.pow(t, 0.75)
    return { ...s, x: x0 + (x1 - x0) * t, y }
  })
  const busAt = pts.length > 2 ? Math.floor((pts.length - 1) / 2) : 0
  const a = pts[busAt], b = pts[busAt + 1] ?? pts[busAt]
  const bus = { x: (a.x + b.x) / 2 - 30, y: (a.y + b.y) / 2 - 22 }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img"
      aria-label={`Route: ${stops.map((s) => s.name).join(' to ')}`} className="sd-route">
      <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="var(--teal)" strokeWidth="1.6" strokeDasharray="4 4" strokeLinecap="round" />
      <g transform={`translate(${bus.x - 11} ${bus.y - 11}) scale(0.92)`} stroke="var(--teal)" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="12" rx="2.5" fill="#fff" />
        <path d="M3 11h18M8 5v6M16 5v6" />
        <circle cx="7.5" cy="19" r="1.5" fill="#fff" />
        <circle cx="16.5" cy="19" r="1.5" fill="#fff" />
      </g>
      {pts.map((p, i) => {
        const last = i === pts.length - 1
        const anchor = i === 0 ? 'start' : last ? 'end' : 'middle'
        const tx = i === 0 ? p.x - 16 : last ? p.x + 16 : p.x
        return (
          <g key={`${i}-${p.name}`}>
            <circle cx={p.x} cy={p.y} r="6.5" fill="#fff" stroke="var(--teal)" strokeWidth="2.4" />
            <text x={tx} y={p.y + 30} textAnchor={anchor} fontSize="14" fontWeight="500" fill="#333">{p.name}</text>
            <text x={tx} y={p.y + 48} textAnchor={anchor} fontSize="12" fill="#8a8a8a">{p.time}</text>
          </g>
        )
      })}
    </svg>
  )
}

/* ---------- Flexible tick ruler (scales with the card) ---------- */
function Ruler({ total, filled }: { total: number; filled: number }) {
  return (
    <div className="sd-ruler" role="img" aria-label={`${filled} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cx(i % 5 === 0 && 'major', i < filled && 'on')} />
      ))}
    </div>
  )
}

function MoneyTile({ icon, label, value, sub, tone }: { icon: IconName; label: string; value: string; sub: string; tone?: 'ember' }) {
  return (
    <div className="inner sd-money">
      <Icon name={icon} size={20} />
      <div className="grow">
        <div className="t-caption muted">{label}</div>
        <div className="t-medium num" style={{ fontSize: 15 }}>{value}</div>
        <div className={cx('t-caption', tone ?? 'muted')}>{sub}</div>
      </div>
    </div>
  )
}

function ContactCard({ label, name, sub, onCall, onMessage }: { label: string; name: string; sub: string; onCall: () => void; onMessage: () => void }) {
  return (
    <section className="card sd-contact">
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="t-caption muted">{label}</div>
        <div className="t-title ellipsis" style={{ fontSize: 26, margin: '6px 0 4px' }}>{name}</div>
        <div className="t-caption muted">{sub}</div>
      </div>
      <div className="row" style={{ gap: 8, alignSelf: 'flex-start' }}>
        <IconButton icon="phone" label={`Call ${name}`} variant="soft" onClick={onCall} />
        <IconButton icon="message" label={`WhatsApp ${name}`} variant="soft" onClick={onMessage} />
      </div>
    </section>
  )
}

export default function SquadDetail() {
  const { id = '' } = useParams()
  const { open } = useOverlay()
  const toast = useToast()
  const { state, actions } = useStore()
  const squad = state.squads.find((s) => s.id === id)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')

  if (!squad) {
    if (!state.loaded) return <section className="card sd-missing" aria-busy="true"><p className="muted">Loading the squad…</p></section>
    return (
      <section className="card sd-missing">
        <span className="icon-btn soft" style={{ pointerEvents: 'none' }}><Icon name="mountain" /></span>
        <h1 className="t-heading">Squad not found</h1>
        <p className="muted">This squad may have been removed, or the link is wrong.</p>
        <Chip variant="primary" icon="back" to="/squads">Back to squads</Chip>
      </section>
    )
  }

  const DEPOSIT = depositOf(state)
  const d = detailsFor(squad, state.people, DEPOSIT, balanceDaysOf(state))
  const filled = squad.travellers
  const seatsLeft = Math.max(0, squad.seats - filled)
  const due = d.travellers.filter((t) => !t.paid)
  const nights = d.nights
  const firstName = (n: string) => n.split(' ')[0]
  const call = (n: string, ph?: string) => {
    if (digits(ph)) window.location.href = `tel:${digits(ph)}`
    else toast(`No phone number saved for ${firstName(n)}`)
  }
  const message = (n: string, ph?: string) => {
    const num = digits(ph)
    if (num) window.open(`https://wa.me/${num.length === 10 ? '91' + num : num}`, '_blank', 'noopener')
    else toast(`No WhatsApp number saved for ${firstName(n)}`)
  }
  const mapsUrl = `https://www.google.com/maps/dir/${d.stops.map((s) => encodeURIComponent(s.name)).join('/')}`
  const publicLink = `/s/${squad.slug}`

  const addTraveller = (e: FormEvent) => {
    e.preventDefault()
    const n = name.trim()
    if (n.length < 2) { toast('Add the traveller’s name'); return }
    actions.addTraveller(squad.id, n, phone.trim() || undefined)
    toast(`${firstName(n)} added to the squad`)
    setName(''); setPhone('')
  }
  const removeTraveller = (tid: string, tname: string) => {
    actions.removeTraveller(squad.id, tid)
    toast(`${firstName(tname)} removed from the squad`)
  }

  return (
    <>
      <RefStrip
        items={[
          { label: 'Squad reference', value: squad.ref || '—' },
          { label: 'Stay', value: squad.stay || 'Hotel to confirm' },
          { label: 'Created on', value: d.created },
        ]}
        person={d.contact ? { name: d.contact.name, sub: 'Booking contact' } : undefined}
      />

      <PageHead
        title={squad.name}
        sub={`${squad.from} → ${squad.to}${nights != null ? ` · ${nights + 1} days, ${nights} nights` : ''}${squad.transport ? ` · ${squad.transport.toLowerCase()}` : ''}${d.hostName ? ', named host' : ''}`}
        actions={<>
          <Chip size="sm" variant="ghost" icon="star" to={`/squads/${squad.id}/review`}>Ask for reviews</Chip>
          <Chip onClick={() => toast(d.travellers.length ? `Itinerary sent to ${d.travellers.length} traveller${d.travellers.length > 1 ? 's' : ''} on WhatsApp` : 'No travellers yet: share the squad link first')}>Send itinerary</Chip>
          <Chip variant="primary" icon="plus" onClick={() => open('collect-deposits')}>Collect deposits</Chip>
        </>}
      />

      <div className="sd-grid">
        {/* Left: facts */}
        <section className="card sd-facts">
          <InfoRow icon="calendar" label="Travel dates" sub={squad.dates} />
          <InfoRow icon="bus" label="Transport" sub={squad.transport ? `${squad.transport} · ${squad.seats} seats` : 'Transport to be set'} />
          <InfoRow icon="pin" label="Departure" sub={d.stops[0].time ? `${squad.from} · ${d.stops[0].time}` : squad.from} />
          <InfoRow icon="mountain" label="Arrival" sub={squad.to} />
          <InfoRow icon="bed" label="Stay" sub={squad.stay ? (nights != null ? `${squad.stay} · ${nights} nights` : squad.stay) : 'Hotel to confirm'} />
          <InfoRow icon="user" label="Host" sub={d.hostName ? `${d.hostName} · ${d.hostRole}` : 'No host yet'} />
          <InfoRow icon="users" label="Travellers" sub={`${filled} of ${squad.seats} seats filled`} />
          <InfoRow icon="file" label="Notes" sub={squad.notes || 'No notes yet'} />
        </section>

        {/* Middle: route + travellers */}
        <div className="stack">
          <section className="card">
            <CardHead title="Route" onArrow={() => window.open(mapsUrl, '_blank', 'noopener')} />
            <div style={{ marginTop: 8 }}><RouteMap stops={d.stops} /></div>
          </section>

          <section className="card grow">
            <div className="row between top" style={{ gap: 16 }}>
              <div className="grow">
                <h2 className="t-title" style={{ fontSize: 26 }}>Travellers · {filled} of {squad.seats} seats</h2>
                <div className="t-caption muted" style={{ marginTop: 4 }}>
                  {d.travellers.length ? `${d.paid} of ${d.travellers.length} deposits paid` : 'No travellers yet'}
                </div>
              </div>
              <Chip size="sm" variant={editing ? 'primary' : 'soft'} onClick={() => setEditing((e) => !e)}>{editing ? 'Done' : 'Edit roster'}</Chip>
              <ArrowButton to="/clients" label="Open travellers in Clients" />
            </div>
            <div style={{ margin: '22px 0 20px' }}>
              <Ruler total={100} filled={Math.round((filled / Math.max(squad.seats, 1)) * 100)} />
            </div>
            {d.travellers.length === 0 && !editing && (
              <EmptyState compact icon="users" title="No travellers yet"
                sub="Share the squad page so people can hold a seat, or add them yourself."
                action={<Chip size="sm" variant="primary" icon="plus" onClick={() => setEditing(true)}>Add traveller</Chip>} />
            )}
            <ul className="sd-pills">
              {d.travellers.map((t) => (
                <li key={t.id} className="sd-pill-item">
                  <button type="button" className={cx('sd-pill', !t.paid && 'due')}
                    onClick={() => t.paid ? toast(`${t.name} paid the ${inr(DEPOSIT)} deposit`) : open('collect-deposits')}
                    aria-label={`${t.name}, ${t.paid ? 'deposit paid' : t.linkSentAt ? 'deposit link sent' : 'deposit due'}`}>
                    <Avatar name={t.name} size={34} />
                    <span>{t.short}</span>
                    {t.paid ? <Icon name="check" size={18} className="teal" />
                      : t.linkSentAt ? <span className="tag" style={{ height: 22, fontSize: 11, padding: '0 8px' }}>link sent</span>
                      : <span className="t-caption ember">due</span>}
                  </button>
                  {editing && (
                    <IconButton icon="close" size="xs" variant="soft" className="sd-remove" label={`Remove ${t.name}`}
                      onClick={() => removeTraveller(t.id, t.name)} />
                  )}
                </li>
              ))}
              {seatsLeft > 0 && squad.isPublic && d.travellers.length > 0 && (
                <li>
                  <Link to={publicLink} className="sd-pill open-seat" aria-label={`${seatsLeft} open seat${seatsLeft > 1 ? 's' : ''}, view the public squad page`}>
                    <Icon name="plus" size={16} /> {seatsLeft} seat{seatsLeft > 1 ? 's' : ''} open
                  </Link>
                </li>
              )}
            </ul>
            {editing && (
              <form className="sd-add" onSubmit={addTraveller}>
                <input className="input" placeholder="Traveller name" aria-label="Traveller name" value={name}
                  onChange={(e) => setName(e.target.value)} autoFocus />
                <input className="input" type="tel" inputMode="tel" placeholder="WhatsApp number (optional)" aria-label="WhatsApp number"
                  value={phone} onChange={(e) => setPhone(e.target.value)} />
                <Chip type="submit" variant="primary" icon="plus">Add</Chip>
              </form>
            )}
          </section>
        </div>

        {/* Right: money + contacts */}
        <div className="stack">
          <LinkedTasks squadId={squad.id} />
          <section className="card sd-money-card">
            <div className="muted">Squad money</div>
            <div className="stack sm" style={{ marginTop: 14 }}>
              <MoneyTile icon="rupee" label="Price per person" value={squad.price ? inr(squad.price) : 'Not set'}
                sub={squad.price ? `${inr(squad.value)} for ${filled} traveller${filled === 1 ? '' : 's'}` : 'Cost it before quoting'} tone={squad.price ? undefined : 'ember'} />
              <MoneyTile icon="users" label="Seats" value={`${filled} / ${squad.seats}`} sub={seatsLeft > 0 ? `${seatsLeft} seat${seatsLeft > 1 ? 's' : ''} left` : 'Full'} />
              <MoneyTile icon="check" label="Deposits in" value={inr(d.deposits)} sub={`${d.paid} × ${inr(DEPOSIT)}`} />
              <MoneyTile icon="calendar" label="Balance due" value={d.balanceDue} sub={`${inr(d.balance)} to collect`} />
            </div>
            {due.length > 0 && (
              <button type="button" className="t-caption sd-due-link" onClick={() => open('collect-deposits')}>
                {due.length} deposit{due.length > 1 ? 's' : ''} due · {due.map((t) => t.short).join(', ')}
              </button>
            )}
          </section>

          {d.contact && (
            <ContactCard label="Booking contact" name={d.contact.name} sub={d.contact.phone ? 'First on the roster · WhatsApp preferred' : 'First on the roster · no number saved'}
              onCall={() => call(d.contact!.name, d.contact!.phone)} onMessage={() => message(d.contact!.name, d.contact!.phone)} />
          )}
          {d.hostName && (
            <ContactCard label="Squad host" name={d.hostName} sub={d.hostSub}
              onCall={() => call(d.hostName, d.host?.phone)} onMessage={() => message(d.hostName, d.host?.phone)} />
          )}
        </div>
      </div>
    </>
  )
}
