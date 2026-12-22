import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Badge, Card, CardHead, GTile, Hero, Progress, Row, Tile } from '../components/ui'
import { tap } from '../native'
import { BUSINESSES, WORKSPACES, toneVars } from '../data/workspaces'
import { useStore } from '../store'
import { useApprovals } from './Work'

const BIZ_KPI: Record<string, [string, string][]> = {
  nivixpe: [['Volume', '₹412Cr'], ['Runway', '22 mo']],
  jetsetterss: [['Bookings', '3,912'], ['ROI', '4.6×']],
  vimex: [['Trips today', '1,284'], ['On-time', '94%']],
  dine: [['Reservations', '48.2K'], ['GMV', '₹6.8Cr']],
}

function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

function QuickActions({ pending }: { pending: number }) {
  const items: [string, string, string, 'nivixpe' | 'jetsetterss' | 'vimex' | 'dine', number?][] = [
    ['checksq', 'Approve', '/approvals', 'nivixpe', pending], ['mic', 'Voice', '/voice', 'jetsetterss'], ['scan', 'Scan', '/scan', 'vimex'], ['cal', 'Calendar', '/calendar', 'dine'],
  ]
  return (
    <nav className="qa" aria-label="Quick actions">
      {items.map(([i, l, to, t, n]) => <Link key={l} to={to} onClick={() => tap()}><GTile tone={t} icon={i} badge={n} />{l}</Link>)}
    </nav>
  )
}

const MIX: [string, 'nivixpe' | 'jetsetterss' | 'vimex' | 'dine', number, string][] = [['NivixPe', 'nivixpe', 30, '₹3.4Cr'], ['Jetsetterss', 'jetsetterss', 25, '₹2.9Cr'], ['Vimex', 'vimex', 20, '₹2.3Cr'], ['Dine Space', 'dine', 25, '₹2.8Cr']]

function Spotlight({ name, pending }: { name: string; pending: number }) {
  const date = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <section className="spotlight" aria-label="Group summary">
      <div className="sp-top">
        <div><h1 className="sp-hello">{greeting()}, {name}</h1><span className="sp-date">{date}</span></div>
        <Link to="/analytics" className="sp-link" aria-label="Open analytics"><Icon name="arrow" size={20} /></Link>
      </div>
      <span className="t-micro sp-label">Group revenue · December</span>
      <div className="sp-big"><span className="num">₹11.4Cr</span><span className="sp-delta"><Icon name="trend" size={16} stroke={2} />16% vs Nov</span></div>
      <div className="sp-bar" role="img" aria-label={MIX.map(m => `${m[0]} ${m[3]}`).join(', ')}>{MIX.map(m => <i key={m[1]} style={{ ...toneVars(m[1]), flex: m[2] }} />)}</div>
      <div className="sp-legend">{MIX.map(m => <span key={m[1]} style={toneVars(m[1])}><i />{m[0]} <b className="num">{m[3]}</b></span>)}</div>
      <div className="sp-actions">
        <Link className="chip sp-chip" to="/ai"><Icon name="sparkle" size={18} duo />Ask ONE AI</Link>
        <Link className="chip sp-chip ghost" to="/approvals">{pending} to approve</Link>
      </div>
    </section>
  )
}

export function BizCard({ id }: { id: string }) {
  const w = WORKSPACES.find(x => x.id === id)!
  return (
    <Link to={w.home} className="card bizcard" style={toneVars(w.id)} onClick={() => tap()}>
      <div className="card-head"><span className="bz-mark">{w.short}</span><span className="txt"><span className="t-title">{w.name}</span><span className="t-cap">{w.role}</span></span><span className="bz-go" aria-hidden><Icon name="arrow" size={20} /></span></div>
      <div className="bz-kpis">{BIZ_KPI[id].map(([l, v]) => <div key={l}><div className="bz-v num">{v}</div><div className="t-cap">{l}</div></div>)}</div>
    </Link>
  )
}

export function Hq() {
  const { profile } = useStore()
  const { pending } = useApprovals()
  return (
    <>
      <Spotlight name={profile.name} pending={pending.length} />
      <div className="phone-only"><QuickActions pending={pending.length} /></div>
      <div className="section-h"><h2 className="t-title">Your businesses</h2><Link to="/businesses" className="t-strong muted">See all</Link></div>
      <div className="biz4">{BUSINESSES.map(b => <BizCard key={b.id} id={b.id} />)}</div>
      <div className="grid cols-3" style={{ ['--cols' as string]: 'repeat(3, minmax(0,1fr))' }}>
        <div className="col">
          <Card kind="deep">
            <span className="t-micro" style={{ opacity: .8 }}>ONE AI briefing</span>
            <h2 className="t-title">Three things need you today</h2>
            <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <li>Aurora’s term sheet v3 — counsel’s redlines are in. Decide on the 1× preference.</li>
              <li>Jetsetterss commission run (₹14.2L) is ready for your fingerprint.</li>
              <li>Vimex vehicle TS09 EA 4412 is 3 days past service.</li>
            </ol>
            <div><Link className="chip soft" to="/ai">Ask a follow-up</Link></div>
          </Card>
        </div>
        <div className="col">
          <Card>
            <CardHead title="Approvals" sub={`${pending.length} waiting · fingerprint required`} to="/approvals" />
            <div>{pending.slice(0, 3).map(a => <Row key={a.id} title={a.title} sub={a.sub} meta={a.amount} icon={a.icon} tone={a.ws} to="/approvals" />)}
              {pending.length === 0 && <p className="muted">All clear. Nothing is waiting for you.</p>}</div>
          </Card>
        </div>
        <div className="col">
          <Card>
            <CardHead title="Today" sub="Across every calendar" to="/calendar" />
            <div>
              <Row title="Board prep with CFO" sub="NivixPe · 10:30" meta="Now" icon="cal" tone="nivixpe" />
              <Row title="Creative review" sub="Jetsetterss · 11:00" meta="11 am" icon="camera" tone="jetsetterss" />
              <Row title="Aurora diligence call" sub="NivixPe · 14:00" meta="2 pm" icon="phone" tone="nivixpe" />
              <Row title="Evening run · 8 km" sub="Personal · 18:30" meta="6:30" icon="target" tone="personal" />
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}

export function Businesses() {
  return (
    <>
      <Hero title="Businesses" sub="Switch workspace. Each opens with your role there." />
      <div className="biz4 list">{BUSINESSES.map(b => <BizCard key={b.id} id={b.id} />)}</div>
      <div className="row2">
        <Link to="/hq" className="card" style={toneVars('hq')}><Tile tone="hq" size={48}><Icon name="grid" /></Tile><span className="t-title">HQ</span><span className="t-cap muted">All four at a glance</span></Link>
        <Link to="/me" className="card" style={toneVars('personal')}><Tile tone="personal" size={48}><Icon name="user" /></Tile><span className="t-title">Personal</span><span className="t-cap muted">Only you can see this</span></Link>
      </div>
    </>
  )
}

export function Personal() {
  return (
    <>
      <Hero title="Personal" sub="Private to you. Never shared with any business workspace." >
        <Badge tone="personal">End-to-end encrypted</Badge>
      </Hero>
      <div className="grid cols-3" style={{ ['--cols' as string]: 'repeat(3, minmax(0,1fr))' }}>
        <div className="col">
          <Card tone="personal"><CardHead title="Goals" sub="2027" to="/me/goals" />
            <div className="stages">{[['Half marathon', 76], ['24 books', 71], ['Family trips', 50]].map(([l, p]) => <div className="stage" key={l}><div className="lbl"><span className="t-strong">{l}</span><span className="t-cap muted">{p}%</span></div><Progress pct={p as number} tone="personal" /></div>)}</div>
          </Card>
        </div>
        <div className="col">
          <Card tone="personal" kind="accent"><span className="t-micro" style={{ opacity: .8 }}>Journal prompt</span><h2 className="t-title">What gave you energy this week?</h2><div><Link className="chip soft" to="/me/journal">Write</Link></div></Card>
          <Card><CardHead title="Habits" sub="This week" />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between' }}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} style={{ ...toneVars('personal'), display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: '50%', background: i < 4 && i !== 2 ? 'var(--c)' : 'var(--s)', color: i < 4 && i !== 2 ? 'var(--one-on-accent)' : 'var(--one-text)' }} className="t-strong">{d}</span>)}</div>
          </Card>
        </div>
        <div className="col">
          <Card><CardHead title="Coming up" to="/me/travel" />
            <Row title="Bengaluru — board meeting" sub="Jan 7–8" meta="Trip" icon="plane" tone="personal" />
            <Row title="Call Amma" sub="Sunday" meta="Sun" icon="phone" tone="personal" />
            <Row title="Meet Vikram (mentor)" sub="5 weeks since last" meta="Due" icon="users" tone="warning" />
          </Card>
        </div>
      </div>
    </>
  )
}
