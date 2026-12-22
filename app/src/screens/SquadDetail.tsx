import { Link, useParams } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { ArrowButton, Avatar, CardHead, Chip, IconButton, InfoRow, PageHead, RefStrip, cx } from '../components/ui'
import { useOverlay, useToast } from '../components/overlay'
import { advisors, inr } from '../data'
import { useStore, type StoredSquad, type Traveller } from '../store'
import './SquadDetail.css'

/* ---------- Per-squad details that data.ts doesn't carry ---------- */
const organisers: Record<string, string> = {
  'new-year-squad': 'Rohit Verma',
  'republic-day-squad': 'Ananya Sharma',
  'manali-offsite': 'Ritesh Malhotra',
  'valentines-weekend': 'Simran Gill',
  'haridwar-family': 'Farhan Ali',
  'kasauli-college': 'Kavya Iyer',
  'vaishno-devi': 'Vikram Sethi',
}
const created: Record<string, string> = {
  'new-year-squad': '18 Nov 2026',
  'republic-day-squad': '2 Dec 2026',
  'manali-offsite': '9 Dec 2026',
  'valentines-weekend': '11 Dec 2026',
  'haridwar-family': '14 Dec 2026',
  'kasauli-college': '16 Dec 2026',
  'vaishno-devi': '5 Dec 2026',
}
const balanceDue: Record<string, string> = {
  'new-year-squad': '14 Dec 2026',
  'republic-day-squad': '10 Jan 2027',
  'manali-offsite': '23 Jan 2027',
  'valentines-weekend': '30 Jan 2027',
  'haridwar-family': '7 Feb 2027',
  'kasauli-college': '15 Feb 2027',
  'vaishno-devi': '28 Feb 2027',
}
const stays: Record<string, string> = {
  Shimla: 'Hotel Rahat Regency',
  Manali: 'Snow Valley Resorts',
  Haridwar: 'Ganga Lahari',
  Kasauli: 'Kasauli Regency',
  'Vaishno Devi': 'Hotel Asia Vaishno Devi',
}
type Stop = { name: string; time: string }
const routes: Record<string, Stop[]> = {
  'Delhi-Shimla': [
    { name: 'Delhi', time: '24 Jan · 22:00' },
    { name: 'Chandigarh', time: '25 Jan · 03:00' },
    { name: 'Dharampur', time: '25 Jan · 05:30' },
    { name: 'Shimla', time: '25 Jan · 07:00' },
  ],
}
const namePool = ['Aarav Singh', 'Ishita Rao', 'Kabir Malhotra', 'Pooja Nair', 'Rahul Bhatia', 'Sneha Kulkarni', 'Vivek Chauhan', 'Zoya Khan', 'Manav Arora', 'Diya Sethi', 'Arnav Gupta', 'Kritika Jain', 'Rohan Das', 'Tanya Bose']

const DEPOSIT = 9750

/* "24 – 27 Jan" → { start: 24, end: 27, month: 'Jan' }; free text like "Dates to be set" → null */
function parseDates(dates: string) {
  const m = /^(\d{1,2})\s*[–-]\s*(\d{1,2})\s+([A-Za-z]{3,})/.exec(dates.trim())
  return m ? { start: parseInt(m[1], 10), end: parseInt(m[2], 10), month: m[3].slice(0, 3) } : null
}
const shortDate = (iso: string) => {
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function detailsFor(s: StoredSquad) {
  const isRD = s.id === 'republic-day-squad'
  // Squads with a stored roster (Republic Day, and every squad the user creates) derive from it;
  // the other sample squads keep generated travellers.
  const hasRoster = Array.isArray(s.roster)
  const paidCount = s.status === 'Quote sent' || s.status === 'Enquiring' ? 0
    : s.status === 'Filling' ? Math.round(s.travellers * 0.6) : s.travellers
  const travellers: Traveller[] = hasRoster
    ? s.roster!
    : namePool.slice(0, s.travellers).map((name, i) => ({ name, short: name.split(' ')[0], paid: i < paidCount }))
  const headcount = hasRoster ? travellers.length : s.travellers
  const price = s.price ?? (s.travellers ? Math.round(s.value / s.travellers) : 0)
  const paid = travellers.filter((t) => t.paid).length
  const when = parseDates(s.dates)
  const year = !when ? '' : when.month === 'Dec' ? '2026' : '2027'
  // The fixed hill-road timetable belongs to the sample squads; new squads get their own two stops.
  const fixedRoute = !hasRoster || isRD ? routes[`${s.from}-${s.to}`] : undefined
  const stops = fixedRoute ?? [
    { name: s.from, time: when ? `${when.start} ${when.month} · 06:00` : 'Time to be set' },
    { name: s.to, time: when ? `${when.start} ${when.month} · 14:00` : 'Time to be set' },
  ]
  const host = advisors.find((a) => a.name === s.host)
  const transport = s.transport ? (s.transport === 'Tempo traveller' ? 'Private tempo traveller' : s.transport) : 'Private tempo traveller'
  return {
    isRD,
    isNew: hasRoster && travellers.length === 0,
    price,
    travellers,
    headcount,
    paid,
    deposits: paid * DEPOSIT,
    balance: s.value - paid * DEPOSIT,
    organiser: organisers[s.id] ?? (hasRoster && !isRD ? 'Organiser to add' : 'Organiser'),
    created: created[s.id] ?? shortDate(s.createdAt),
    stay: s.name.includes('Golden Oak') ? 'Golden Oak Resort' : (stays[s.to] ?? 'Hotel to confirm'),
    stops,
    year,
    nights: when ? (when.end > when.start ? when.end - when.start : 3) : null,
    transport,
    hostSub: host ? `Advisor · ${host.city}` : 'Jetsetterss host',
    hostRole: host ? 'advisor' : 'host',
    balanceDue: balanceDue[s.id] ?? (when ? `2 weeks before ${when.start} ${when.month}` : 'Set the dates first'),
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
          <g key={p.name}>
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
  const { id = 'republic-day-squad' } = useParams()
  const { open } = useOverlay()
  const toast = useToast()
  const { state } = useStore()
  const squad = state.squads.find((s) => s.id === id)

  if (!squad) {
    return (
      <section className="card sd-missing">
        <span className="icon-btn soft" style={{ pointerEvents: 'none' }}><Icon name="mountain" /></span>
        <h1 className="t-heading">Squad not found</h1>
        <p className="muted">There's no squad with the reference “{id}”. It may have been renamed or removed.</p>
        <Chip variant="primary" icon="back" to="/squads">Back to squads</Chip>
      </section>
    )
  }

  const d = detailsFor(squad)
  const filled = d.headcount
  const seatsLeft = Math.max(0, squad.seats - filled)
  const due = d.travellers.filter((t) => !t.paid)
  const nights = d.nights
  const firstName = (n: string) => n.split(' ')[0]
  const call = (n: string) => toast(`Calling ${n}…`)
  const message = (n: string) => toast(`Opening WhatsApp chat with ${firstName(n)}`)
  const mapsUrl = `https://www.google.com/maps/dir/${d.stops.map((s) => encodeURIComponent(s.name)).join('/')}`

  return (
    <>
      <RefStrip
        items={[
          { label: 'Squad reference', value: squad.ref },
          { label: 'Stay', value: d.stay },
          { label: 'Created on', value: d.created },
        ]}
        person={{ name: d.organiser, sub: 'Organiser · travels free' }}
      />

      <PageHead
        title={squad.name}
        sub={`${squad.from} → ${squad.to}${nights != null ? ` · ${nights + 1} days, ${nights} nights` : ''} · ${d.transport.toLowerCase()}, named host`}
        actions={<>
          <Chip size="sm" variant="ghost" icon="star" to={`/squads/${squad.id}/review`}>Ask for reviews</Chip>
          <Chip onClick={() => toast(d.travellers.length ? `Itinerary sent to ${d.travellers.length} travellers on WhatsApp` : 'No travellers yet: share the squad link first')}>Send itinerary</Chip>
          <Chip variant="primary" icon="plus" onClick={() => open('collect-deposits')}>Collect deposits</Chip>
        </>}
      />

      <div className="sd-grid">
        {/* Left: facts */}
        <section className="card sd-facts">
          <InfoRow icon="calendar" label="Travel dates" sub={d.year ? `${squad.dates} ${d.year}` : squad.dates} />
          <InfoRow icon="bus" label="Transport" sub={squad.transport ? `${d.transport} · ${squad.seats} seats` : `Private tempo traveller · ${Math.max(12, squad.seats + 2)} seats`} />
          <InfoRow icon="pin" label="Departure" sub={`${squad.from}${squad.from === 'Delhi' ? ', Kashmere Gate' : ''} · ${d.stops[0].time.replace(' · ', ', ')}`} />
          <InfoRow icon="mountain" label="Arrival" sub={`${squad.to} · ${d.stops[d.stops.length - 1].time.replace(' · ', ', ')}`} />
          <InfoRow icon="bed" label="Stay" sub={nights != null ? `${d.stay} · ${nights} nights` : d.stay} />
          <InfoRow icon="user" label="Host" sub={`${squad.host} · ${d.hostRole}`} />
          <InfoRow icon="users" label="Travellers" sub={`${filled} of ${squad.seats} seats filled`} />
          <InfoRow icon="file" label="Notes" sub={d.isRD ? 'Pinjore Gardens stop on the way back' : 'No notes yet'} />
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
                <div className="t-caption muted" style={{ marginTop: 4 }}>{d.paid} of {d.travellers.length} deposits paid</div>
              </div>
              <ArrowButton to="/clients" label="Open travellers in Clients" />
            </div>
            <div style={{ margin: '22px 0 20px' }}>
              <Ruler total={100} filled={Math.round((filled / Math.max(squad.seats, 1)) * 100)} />
            </div>
            {d.isNew && (
              <p className="muted" style={{ margin: '0 0 14px' }}>No travellers yet: share the squad link</p>
            )}
            <ul className="sd-pills">
              {d.travellers.map((t) => (
                <li key={t.name}>
                  <button type="button" className={cx('sd-pill', !t.paid && 'due')}
                    onClick={() => t.paid ? toast(`${t.name} paid the ${inr(DEPOSIT)} deposit`) : open('collect-deposits')}
                    aria-label={`${t.name}, ${t.paid ? 'deposit paid' : t.linkSentAt ? 'deposit link sent' : 'deposit due'}`}>
                    <Avatar name={t.name} size={34} />
                    <span>{t.short}</span>
                    {t.paid ? <Icon name="check" size={18} className="teal" />
                      : t.linkSentAt ? <span className="tag" style={{ height: 22, fontSize: 11, padding: '0 8px' }}>link sent</span>
                      : <span className="t-caption ember">due</span>}
                  </button>
                </li>
              ))}
              {seatsLeft > 0 && d.isRD && (
                <li>
                  <Link to="/s/meera-rd" className="sd-pill open-seat" aria-label={`${seatsLeft} open seat, view the public squad page`}>
                    <Icon name="plus" size={16} /> {seatsLeft} seat{seatsLeft > 1 ? 's' : ''} open
                  </Link>
                </li>
              )}
            </ul>
          </section>
        </div>

        {/* Right: money + contacts */}
        <div className="stack">
          <section className="card sd-money-card">
            <div className="muted">Squad money</div>
            <div className="stack sm" style={{ marginTop: 14 }}>
              <MoneyTile icon="rupee" label="Price per person" value={inr(d.price)} sub="Draft · cost it before quoting" tone="ember" />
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

          <ContactCard label="Booking contact" name={d.organiser} sub="Organiser · WhatsApp preferred"
            onCall={() => call(d.organiser)} onMessage={() => message(d.organiser)} />
          <ContactCard label="Squad host" name={squad.host} sub={d.hostSub}
            onCall={() => call(squad.host)} onMessage={() => message(squad.host)} />
        </div>
      </div>
    </>
  )
}
