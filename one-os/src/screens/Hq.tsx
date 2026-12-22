import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Badge, Card, CardHead, Hero, Progress, Row, Tile } from '../components/ui'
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

function QuickActions() {
  return (
    <div className="qa" aria-label="Quick actions">
      {[['mic', 'Voice', '/voice'], ['scan', 'Scan', '/scan'], ['checksq', 'Approve', '/approvals'], ['cal', 'Calendar', '/calendar'], ['search', 'Search', '']].map(([i, l, to]) =>
        to ? <Link key={l} to={to}><span className="c"><Icon name={i} /></span>{l}</Link> : <SearchBtn key={l} />)}
    </div>
  )
}
function SearchBtn() { const { setSearchOpen } = useStore(); return <button onClick={() => setSearchOpen(true)}><span className="c"><Icon name="search" /></span>Search</button> }

export function BizCard({ id }: { id: string }) {
  const w = WORKSPACES.find(x => x.id === id)!
  return (
    <Link to={w.home} className="card" style={{ ...toneVars(w.id), gap: 12 }}>
      <div className="card-head"><Tile tone={w.id} size={48}>{w.short}</Tile><span className="txt"><span className="t-title">{w.name}</span><span className="t-cap muted">{w.role}</span></span><span className="iconbtn" aria-hidden><Icon name="arrow" /></span></div>
      <div style={{ display: 'flex', gap: 24 }}>{BIZ_KPI[id].map(([l, v]) => <div key={l}><div className="t-title num">{v}</div><div className="t-cap muted">{l}</div></div>)}</div>
    </Link>
  )
}

export function Hq() {
  const { profile } = useStore()
  const { pending } = useApprovals()
  const date = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <>
      <Hero title={`${greeting()}, ${profile.name}`} sub={`${date} · 4 businesses, ${pending.length} approvals waiting`}>
        <Link className="chip" to="/ai"><Icon name="sparkle" size={18} />Ask ONE AI</Link>
        <Link className="chip primary" to="/approvals">Review approvals</Link>
      </Hero>
      <div className="phone-only"><QuickActions /></div>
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
