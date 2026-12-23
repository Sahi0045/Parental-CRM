import { Link } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Icon } from '../components/Icon'
import { CardHead, Chip, EmptyState, HatchBar, IconButton, Kpi, PageHead, Ticks } from '../components/ui'
import { useOverlay } from '../components/overlay'
import { inr, lakh, type Stage } from '../data'
import { useStore, seatBonusOf, parseDates, advisorsOf, seatsFilledBy, clock, isOverdue, type StoredSquad } from '../store'
import { useAuth } from '../auth'

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }
import './Today.css'
import { TaskRow } from './Tasks'
import '../screens/Tasks.css'

/* Season seats gauge: a 270° arc with an outer tick ring, as in the Figma file. */
function Gauge({ value, total }: { value: number; total: number }) {
  const size = 344, cx = size / 2, cy = 150, r = 112
  const start = 135, sweep = 270
  const pct = total > 0 ? Math.min(1, value / total) : 0
  const pt = (deg: number, rad: number) => {
    const a = (deg * Math.PI) / 180
    return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)]
  }
  const arc = (from: number, to: number) => {
    const [x1, y1] = pt(from, r), [x2, y2] = pt(to, r)
    return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`
  }
  const end = start + sweep * pct
  const [dx, dy] = pt(end, r)
  const ticks = Array.from({ length: 41 }, (_, i) => start + (sweep / 40) * i)
  return (
    <svg viewBox={`0 0 ${size} 262`} width="100%" role="img" aria-label={`${value} of ${total} seats filled`}>
      {ticks.map((t, i) => {
        const major = i % 10 === 0
        const [x1, y1] = pt(t, major ? 128 : 132), [x2, y2] = pt(t, major ? 146 : 140)
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={major ? '#333' : '#cfcfcf'} strokeWidth={major ? 1.6 : 1} strokeLinecap="round" />
      })}
      <path d={arc(start, start + sweep)} fill="none" stroke="#e2e2e2" strokeWidth="5" strokeLinecap="round" />
      <path d={arc(start, end)} fill="none" stroke="var(--teal)" strokeWidth="5" strokeLinecap="round" />
      <circle cx={dx} cy={dy} r="5" fill="var(--ember)" stroke="#fff" strokeWidth="2" />
      <text x={cx} y={cy + 18} textAnchor="middle" fontSize="64" letterSpacing="-3" fill="#333">{value}/{total}</text>
      <text x={cx} y={cy + 44} textAnchor="middle" fontSize="12" fill="#8a8a8a">seats filled</text>
    </svg>
  )
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAY = 86400000
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const FOLLOW_STAGES: Stage[] = ['New enquiry', 'Contacted', 'Quote sent']

/** When a squad starts, from its "24 – 27 Jan" dates (the next such date from today); null when unset. */
function startOf(q: StoredSquad, today: Date) {
  const p = parseDates(q.dates); if (!p) return null
  const m = MONTHS.indexOf(p.month); if (m < 0) return null
  let d = new Date(today.getFullYear(), m, p.start)
  // A month well before this one means next year (a Jan trip seen in Dec)
  if (d.getTime() < today.getTime() - 60 * DAY) d = new Date(today.getFullYear() + 1, m, p.start)
  return d
}

export default function Today() {
  const { open } = useOverlay()
  const { state } = useStore()
  const { user } = useAuth()
  const now = new Date()
  const today = startOfDay(now)
  const bonus = seatBonusOf(state)
  const live = state.leads.filter((l) => !l.lost)

  // Squads still open for seats (not yet travelled)
  const openSquads = state.squads.filter((q) => q.status !== 'Travelled')
  const seatsTaken = openSquads.reduce((a, q) => a + Math.min(q.travellers, q.seats), 0)
  const seatsTotal = openSquads.reduce((a, q) => a + q.seats, 0)
  const dated = openSquads.map((q) => ({ q, at: startOf(q, today) }))
    .sort((a, b) => (a.at?.getTime() ?? Infinity) - (b.at?.getTime() ?? Infinity))
  const chips = dated.slice(0, 3)
  const destinations = [...new Set(openSquads.map((q) => q.to).filter(Boolean))]
  const squadSub = openSquads.length
    ? `${destinations.slice(0, 2).join(', ')}${destinations.length > 2 ? ` and ${destinations.length - 2} more` : ''} · ${openSquads.length} open`
    : 'No open squads yet'

  // Leads this week and the week before
  const weekAgo = today.getTime() - 6 * DAY
  const created = (from: number, to: number) => state.leads.filter((l) => { const t = new Date(l.createdAt).getTime(); return t >= from && t < to })
  const thisWeek = created(weekAgo, today.getTime() + DAY)
  const lastWeek = created(weekAgo - 7 * DAY, weekAgo)
  const diff = thisWeek.length - lastWeek.length
  const newSub = `last 7 days · ${diff === 0 ? 'same as' : diff > 0 ? `+${diff} vs` : `${diff} vs`} the 7 before`

  // Lead sources: this week when there is anything this week, otherwise all leads
  const srcLeads = thisWeek.length ? thisWeek : state.leads
  const srcCounts = Object.entries(srcLeads.reduce<Record<string, number>>((a, l) => { const k = l.source || 'Other'; a[k] = (a[k] ?? 0) + 1; return a }, {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 4)
  const sources = srcCounts.map(([name, n], i) => ({ n: String(i + 1).padStart(2, '0'), name, leads: n, pct: Math.round((n / srcLeads.length) * 100) }))
  const topShare = sources.length ? sources[0].pct / 100 : 1

  // Booked: value of leads with a deposit paid or who have travelled
  const bookedLeads = live.filter((l) => l.stage === 'Deposit paid' || l.stage === 'Travelled')
  const booked = bookedLeads.reduce((a, l) => a + l.value, 0)

  // Enquiries per day for the last 7 days
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getTime() - (6 - i) * DAY)
    const v = state.leads.filter((l) => startOfDay(new Date(l.createdAt)).getTime() === d.getTime()).length
    return { key: d.toISOString(), d: d.toLocaleDateString('en-GB', { weekday: 'short' }), full: d.toLocaleDateString('en-GB', { weekday: 'long' }), v }
  })
  const peak = Math.max(0, ...days.map((d) => d.v))
  const peakDay = days.find((d) => d.v === peak && peak > 0)
  const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  const range = `${fmt(new Date(today.getTime() - 6 * DAY))} – ${fmt(today)}`

  // Follow-ups: open leads still being worked
  const follows = live.filter((l) => FOLLOW_STAGES.includes(l.stage))
  const follow = follows.slice(0, 4)

  // Advisor seat bonus
  const advisors = advisorsOf(state)
  const advisorSeats = advisors.reduce((a, p) => a + seatsFilledBy(state, p.id), 0)
  const advisorCapacity = state.squads.filter((q) => advisors.some((p) => p.id === q.hostId)).reduce((a, q) => a + q.seats, 0)

  const dateLine = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  const sub = state.loaded
    ? `${dateLine} · ${openSquads.length} ${openSquads.length === 1 ? 'squad' : 'squads'} open · ${follows.length} ${follows.length === 1 ? 'follow-up' : 'follow-ups'} due`
    : dateLine

  return (
    <>
      <TopNav />
      <PageHead
        title={`${greeting()}, ${user?.name.split(' ')[0] ?? 'team'}`}
        sub={sub}
        actions={<>
          <IconButton icon="search" label="Search" onClick={() => open('search')} />
          <IconButton icon="sliders" label="Customise dashboard" to="/settings" />
          <IconButton icon="calendar" label="Calendar" to="/campaigns" />
          <Chip variant="primary" icon="plus" onClick={() => open('new-lead')}>New lead</Chip>
        </>}
      />

      <div className="today-grid">
        {/* Column A */}
        <div className="stack">
          <section className="card">
            <CardHead title="Season seats" sub={squadSub} to="/squads" />
            {openSquads.length ? (
              <>
                <div style={{ margin: '18px 0 6px' }}><Gauge value={seatsTaken} total={seatsTotal} /></div>
                <div className="row wrap" style={{ gap: 8 }}>
                  {chips.map(({ q, at }) => (
                    <Chip key={q.id} variant="soft" to={`/squads/${q.id}`}>
                      {at ? fmt(at) : q.name} · {q.travellers >= q.seats ? 'Full' : `${q.travellers}/${q.seats}`}
                    </Chip>
                  ))}
                </div>
              </>
            ) : (
              <EmptyState icon="mountain" title="No open squads" sub="Seats filled across your open squads will show here."
                action={<Chip variant="primary" icon="plus" onClick={() => open('new-squad')}>New squad</Chip>} />
            )}
          </section>

          <section className="card">
            <CardHead title="Lead sources" sub={state.leads.length ? (thisWeek.length ? `${thisWeek.length} this week` : `${state.leads.length} in all`) : 'No leads yet'} to="/leads" />
            {sources.length ? (
              <div className="stack md" style={{ marginTop: 22 }}>
                {sources.map((s) => (
                  <div key={s.name} className="source-row">
                    <span className="muted num">{s.n}</span>
                    <span>{s.name}</span>
                    <HatchBar value={s.pct / 100 / topShare} width="100%" />
                    <span className="num" style={{ textAlign: 'right' }}>{s.leads} {s.leads === 1 ? 'lead' : 'leads'}</span>
                    <span className="num t-medium" style={{ textAlign: 'right' }}>{s.pct}%</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState compact icon="users" title="No leads yet" sub="Where your leads come from will show here." />
            )}
          </section>
        </div>

        {/* Column B */}
        <div className="stack">
          <div className="today-kpis">
            <Kpi big label="New leads" value={state.loaded ? String(thisWeek.length) : '–'} sub={state.loaded ? newSub : 'Loading'} to="/leads" />
            <Kpi big label="Booked" value={state.loaded ? lakh(booked) : '–'}
              sub={state.loaded ? `${bookedLeads.length} ${bookedLeads.length === 1 ? 'lead' : 'leads'} at deposit paid or travelled` : 'Loading'} to="/leads" />
          </div>
          <section className="card grow" style={{ display: 'flex', flexDirection: 'column' }}>
            <CardHead title="Enquiries by day" sub={peakDay ? `${range} · peak on ${peakDay.full}` : `${range} · no enquiries yet`} to="/leads" />
            {peak > 0 ? (
              <div className="bars" role="img" aria-label={`Enquiries per day, peak ${peak} on ${peakDay?.full}`}>
                {days.map((d) => {
                  const isPeak = d.v === peak
                  return (
                    <div key={d.key} className="bar-col">
                      <div className="bar-area">
                        {isPeak && <span className="tag teal bar-label">{d.v}</span>}
                        <div className={'bar' + (isPeak ? ' hatch peak' : '')} style={{ height: `${(d.v / peak) * 100}%` }} title={`${d.v} enquiries`}>
                          <span className="bar-dot" />
                        </div>
                      </div>
                      <span className="muted">{d.d}</span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="grow" style={{ display: 'grid', placeItems: 'center' }}>
                <EmptyState icon="message" title="No enquiries this week" sub="New leads for each of the last 7 days will show here."
                  action={<Chip variant="primary" icon="plus" onClick={() => open('new-lead')}>New lead</Chip>} />
              </div>
            )}
          </section>
        </div>

        {/* Column C */}
        <div className="stack">
          <MyTasksCard />
          <section className="card">
            <CardHead title="Follow-ups" sub={follows.length ? `${follows.length} open ${follows.length === 1 ? 'lead' : 'leads'}` : 'Nothing due'} to="/leads" />
            {follow.length ? (
              <div className="stack" style={{ marginTop: 18, gap: 4 }}>
                {follow.map((l) => (
                  <Link key={l.id} to={`/leads/${l.id}`} className="follow">
                    <span className="icon-btn soft"><Icon name={l.stage === 'Quote sent' ? 'file' : l.stage === 'Contacted' ? 'phone' : 'message'} /></span>
                    <span className="grow">
                      <span className="t-medium" style={{ display: 'block' }}>{l.name}</span>
                      <span className="t-caption muted">{l.next || `${l.kind} · ${l.seats} seats`}</span>
                    </span>
                    <span className="t-caption num">{clock(l.createdAt)}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState compact icon="check" title="No follow-ups" sub="Leads waiting for a call, message or quote will show here." />
            )}
          </section>

          <section className="card teal grow bonus">
            <div className="row between top">
              <span className="muted">Advisor seat bonus</span>
              <Link to="/advisors" className="sr-link" aria-label="Open advisors"><Icon name="arrow-up-right" /></Link>
            </div>
            <div className="t-display" style={{ margin: '22px 0 18px' }}>{inr(bonus)}</div>
            <p style={{ margin: 0, color: 'rgba(255,255,255,.85)' }}>
              {advisors.length
                ? `for every seat an advisor fills. ${advisorSeats} ${advisorSeats === 1 ? 'seat' : 'seats'} filled by advisors, ${inr(bonus * advisorSeats)} owed.`
                : 'for every seat an advisor fills. No advisors have joined yet.'}
            </p>
            {advisorCapacity > 0 && (
              <>
                <div style={{ marginTop: 24 }}><Ticks total={Math.min(advisorCapacity, 60)} filled={Math.round(Math.min(advisorSeats, advisorCapacity) / advisorCapacity * Math.min(advisorCapacity, 60))} color="#fff" rest="rgba(255,255,255,.35)" height={22} gap={4} /></div>
                <div className="row between t-caption" style={{ marginTop: 10 }}>
                  <span>{advisorSeats} seats</span><span className="muted">of {advisorCapacity} on advisor squads</span>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

/* Your open tasks, soonest first (overdue on top), with a shortcut to add one. */
function MyTasksCard() {
  const { state } = useStore()
  const { user } = useAuth()
  const { open } = useOverlay()
  const mine = state.tasks.filter((t) => t.assigneeId === user?.id && t.status !== 'done')
    .sort((a, b) => (a.dueAt ?? '9999').localeCompare(b.dueAt ?? '9999'))
  const late = mine.filter(isOverdue).length
  return (
    <section className="card">
      <CardHead title="Your tasks" sub={mine.length ? `${mine.length} open${late ? ` · ${late} overdue` : ''}` : 'Nothing on your list'} to="/tasks" />
      {mine.length ? (
        <ul className="task-list task-inline" style={{ marginTop: 10 }}>{mine.slice(0, 4).map((t) => <TaskRow key={t.id} t={t} showWho={false} />)}</ul>
      ) : state.loaded && (
        <div style={{ marginTop: 14 }}><Chip size="sm" variant="soft" icon="plus" onClick={() => open('task')}>Add a task</Chip></div>
      )}
    </section>
  )
}
