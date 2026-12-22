import { Link } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Icon } from '../components/Icon'
import { CardHead, Chip, HatchBar, IconButton, Kpi, PageHead, Ticks } from '../components/ui'
import { useOverlay } from '../components/overlay'
import { followUps, inr } from '../data'
import { useStore, seatBonusOf } from '../store'
import { useAuth } from '../auth'

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }
import './Today.css'

/* Season seats gauge: a 270° arc with an outer tick ring, as in the Figma file. */
function Gauge({ value, total }: { value: number; total: number }) {
  const size = 344, cx = size / 2, cy = 150, r = 112
  const start = 135, sweep = 270
  const pct = value / total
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

const sources = [
  { n: '01', name: 'WhatsApp', leads: 18, pct: 38 },
  { n: '02', name: 'Phone', leads: 12, pct: 25 },
  { n: '03', name: 'Instagram', leads: 9, pct: 19 },
  { n: '04', name: 'Advisors', leads: 6, pct: 12 },
]

const days = [
  { d: 'Mon', v: 3 }, { d: 'Tue', v: 5 }, { d: 'Wed', v: 8 }, { d: 'Thu', v: 5 },
  { d: 'Fri', v: 7 }, { d: 'Sat', v: 12 }, { d: 'Sun', v: 8 },
]

export default function Today() {
  const { open } = useOverlay()
  const { state } = useStore()
  const { user } = useAuth()
  const bonus = seatBonusOf(state)
  // Leads added in the app (not in the sample data) count on top of the designed figures
  const added = state.leads.filter((l) => !l.createdAt.startsWith('2026-12-20T09:00'))
  const newLeads = 48 + added.length
  const fresh = added.filter((l) => !l.lost && (l.stage === 'New enquiry' || l.stage === 'Contacted'))
    .map((l) => ({ name: l.name, what: l.next || `${l.kind} · ${l.seats} seats`, time: 'New', icon: 'message' as const, lead: l.id }))
  const dueToday = 11 + fresh.length
  const follow = [...fresh, ...followUps].slice(0, 4)
  const peak = Math.max(...days.map((d) => d.v))
  return (
    <>
      <TopNav />
      <PageHead
        title={`${greeting()}, ${user?.name.split(' ')[0] ?? 'team'}`}
        sub={`Sunday, 20 December · 3 Shimla Squads open · ${dueToday} follow-ups due`}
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
            <CardHead title="Season seats" sub="Shimla Squads · Dec–Feb" to="/squads" />
            <div style={{ margin: '18px 0 6px' }}><Gauge value={26} total={30} /></div>
            <div className="row wrap" style={{ gap: 8 }}>
              <Chip variant="soft" to="/squads/new-year-squad">28 Dec · Full</Chip>
              <Chip variant="soft" to="/squads/republic-day-squad">24 Jan · 9/10</Chip>
              <Chip variant="soft" to="/squads/valentines-weekend">13 Feb · 7/10</Chip>
            </div>
          </section>

          <section className="card">
            <CardHead title="Lead sources" sub="48 this week" to="/leads" />
            <div className="stack md" style={{ marginTop: 22 }}>
              {sources.map((s) => (
                <div key={s.n} className="source-row">
                  <span className="muted num">{s.n}</span>
                  <span>{s.name}</span>
                  <HatchBar value={s.pct / 100 * 1.4} width="100%" />
                  <span className="num" style={{ textAlign: 'right' }}>{s.leads} leads</span>
                  <span className="num t-medium" style={{ textAlign: 'right' }}>{s.pct}%</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Column B */}
        <div className="stack">
          <div className="today-kpis">
            <Kpi big label="New leads" value={String(newLeads)} sub={`this week · +${12 + added.length} vs last`} to="/leads" />
            <Kpi big label="Booked" value="₹14.2L" sub="1–20 Dec · ↑ 9% vs Nov" to="/squads" />
          </div>
          <section className="card grow" style={{ display: 'flex', flexDirection: 'column' }}>
            <CardHead title="Enquiries by day" sub="14–20 Dec · peak on Saturday" to="/leads" />
            <div className="bars" role="img" aria-label="Enquiries per day, peak 12 on Saturday">
              {days.map((d) => {
                const isPeak = d.v === peak
                return (
                  <div key={d.d} className="bar-col">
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
          </section>
        </div>

        {/* Column C */}
        <div className="stack">
          <section className="card">
            <CardHead title="Follow-ups" sub={`${dueToday} due today`} to="/leads" />
            <div className="stack" style={{ marginTop: 18, gap: 4 }}>
              {follow.map((f) => (
                <Link key={f.lead} to={`/leads/${f.lead}`} className="follow">
                  <span className="icon-btn soft"><Icon name={f.icon} /></span>
                  <span className="grow">
                    <span className="t-medium" style={{ display: 'block' }}>{f.name}</span>
                    <span className="t-caption muted">{f.what}</span>
                  </span>
                  <span className="t-caption num">{f.time}</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="card teal grow bonus">
            <div className="row between top">
              <span className="muted">Advisor seat bonus</span>
              <Link to="/advisors" className="sr-link" aria-label="Open advisors"><Icon name="arrow-up-right" /></Link>
            </div>
            <div className="t-display" style={{ margin: '22px 0 18px' }}>{inr(bonus)}</div>
            <p style={{ margin: 0, color: 'rgba(255,255,255,.85)' }}>for every Shimla seat an advisor fills. 31 seats this season, {inr(bonus * 31)} owed.</p>
            <div style={{ marginTop: 24 }}><Ticks total={46} filled={31} color="#fff" rest="rgba(255,255,255,.35)" height={22} gap={4} /></div>
            <div className="row between t-caption" style={{ marginTop: 10 }}>
              <span>31 seats</span><span className="muted">goal 46</span>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
