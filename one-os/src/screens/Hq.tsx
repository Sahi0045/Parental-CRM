import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Badge, Card, CardHead, GTile, Hero, Progress, Row, Tile } from '../components/ui'
import { tap } from '../native'
import { Group, SRow } from './Account'
import { TodayEvents } from './Calendar'
import { LiveBlock, useKpis } from './SpecScreen'
import { supabase } from '../lib/supabase'
import { useLive } from '../lib/live'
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

function LiveSpotlight({ name, pending }: { name: string; pending: number }) {
  const date = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  const ev = useLive('hq-today', () => { const d = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); return supabase.from('events_oneos').select('id').gte('starts_at', `${d}T00:00:00+05:30`).lte('starts_at', `${d}T23:59:59+05:30`) }, { tables: ['events_oneos'], enabled: true, realtime: true })
  const th = useLive('hq-unread', () => supabase.from('threads_oneos').select('id').eq('unread', true), { tables: ['threads_oneos'], enabled: true, realtime: true })
  const stats: [string, number, string][] = [['Approvals waiting', pending, '/approvals'], ['Meetings today', ev.rows.length, '/calendar'], ['Unread messages', th.rows.length, '/inbox']]
  return (
    <section className="spotlight" aria-label="Today">
      <div className="sp-top">
        <div><h1 className="sp-hello">{greeting()}, {name}</h1><span className="sp-date">{date}</span></div>
        <Link to="/calendar" className="sp-link" aria-label="Open calendar"><Icon name="arrow" size={20} /></Link>
      </div>
      <span className="t-micro sp-label">Today across your businesses</span>
      <div className="sp-live">{stats.map(([l, v, to]) => <Link key={l} to={to}><b className="num">{v}</b><span>{l}</span></Link>)}</div>
      <div className="sp-actions">
        <Link className="chip sp-chip" to="/approvals">{pending ? `Review ${pending} approval${pending === 1 ? '' : 's'}` : 'Approvals'}</Link>
        <Link className="chip sp-chip ghost" to="/inbox">Open inbox</Link>
      </div>
    </section>
  )
}

function Spotlight({ name, pending }: { name: string; pending: number }) {
  const { live } = useStore()
  if (live) return <LiveSpotlight name={name} pending={pending} />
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
  const { roleIn } = useStore()
  const kpis = useKpis(w.home, w.id, BIZ_KPI[id].map(([l, v]) => [l, v] as [string, string]))?.slice(0, 2)
  return (
    <Link to={w.home} className="card bizcard" style={toneVars(w.id)} onClick={() => tap()}>
      <div className="card-head"><span className="bz-mark">{w.short}</span><span className="txt"><span className="t-title">{w.name}</span><span className="t-cap">{roleIn(w.id) ?? w.role}</span></span><span className="bz-go" aria-hidden><Icon name="arrow" size={20} /></span></div>
      <div className="bz-kpis">{!kpis && <span className="t-cap muted">No key numbers yet</span>}{kpis?.map(([l, v]) => <div key={l}><div className="bz-v num">{v}</div><div className="t-cap">{l}</div></div>)}</div>
    </Link>
  )
}

export function Hq() {
  const { profile, live, canSee, isFounder } = useStore()
  const { pending } = useApprovals()
  return (
    <>
      <Spotlight name={profile.name} pending={pending.length} />
      <div className="phone-only"><QuickActions pending={pending.length} /></div>
      <div className="section-h"><h2 className="t-title">Your businesses</h2><Link to="/businesses" className="t-strong muted">See all</Link></div>
      <div className="biz4">{BUSINESSES.filter(b => canSee(b.id)).map(b => <BizCard key={b.id} id={b.id} />)}</div>
      <div className="bh-grid">
        <div className="bh-col">
          <Group title={`Needs you · ${pending.length}`}>
            {pending.slice(0, 4).map(a => <SRow key={a.id} icon={a.icon} tone={a.ws} label={a.title} sub={a.sub} value={a.amount} to="/approvals" />)}
            {pending.length === 0 ? <SRow icon="check" tone="good" label="All clear" sub="Nothing is waiting for you" />
              : <SRow icon="checksq" tone="hq" label="See all approvals" value={pending.length > 4 ? `+${pending.length - 4} more` : undefined} to="/approvals" />}
          </Group>
          <Card>
            <CardHead title="Today" sub="Across every calendar" to="/calendar" />
            <TodayEvents limit={5} />
          </Card>
        </div>
        <div className="bh-col">
          {!live && <Card kind="deep">
            <span className="t-micro" style={{ opacity: .8 }}>ONE AI briefing</span>
            <h2 className="t-title">Three things need you today</h2>
            <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <li>Aurora’s term sheet v3 — counsel’s redlines are in. Decide on the 1× preference.</li>
              <li>Jetsetterss commission run (₹14.2L) is ready for your fingerprint.</li>
              <li>Vimex vehicle TS09 EA 4412 is 3 days past service.</li>
            </ol>
            <div><Link className="chip soft" to="/ai">Ask a follow-up</Link></div>
          </Card>}
          <Group title="Shortcuts">
            {isFounder && <SRow icon="users" tone="nivixpe" label="Team" sub="Invite people and track their work" to="/settings/people" />}
            <SRow icon="target" tone="dine" label="Tasks" sub="Assign and track work" to="/tasks" />
            <SRow icon="inbox" tone="jetsetterss" label="Inbox" value={live ? undefined : "2 unread"} to="/inbox" />
            <SRow icon="zap" tone="vimex" label="Flow automations" value={live ? undefined : "3 running"} to="/flow" />
            <SRow icon="users" tone="nivixpe" label="CRM" value={live ? undefined : "146 deals"} to="/crm" />
            <SRow icon="rupee" tone="good" label="Group finance" value={live ? undefined : "₹86Cr cash"} to="/finance" />
            <SRow icon="user" tone="personal" label="Personal" sub="Goals, journal, travel" to="/me" />
          </Group>
        </div>
      </div>
    </>
  )
}

export function Businesses() {
  const { canSee } = useStore()
  return (
    <>
      <Hero title="Businesses" sub="Switch workspace. Each opens with your role there." />
      <div className="biz4 list">{BUSINESSES.filter(b => canSee(b.id)).map(b => <BizCard key={b.id} id={b.id} />)}</div>
      <Group title="Also yours">
        <SRow icon="grid" tone="hq" label="HQ" sub="All four businesses at a glance" to="/hq" />
        <SRow icon="user" tone="personal" label="Personal" sub="Only you can see this" to="/me" />
      </Group>
    </>
  )
}

export function Personal() {
  const { live } = useStore()
  if (live) return (
    <>
      <Hero title="Personal" sub="Private to you. Never shared with any business workspace."><Badge tone="personal">Only you</Badge></Hero>
      <div className="grid cols-3" style={{ ['--cols' as string]: 'repeat(3, minmax(0,1fr))' }}>
        <div className="col"><LiveBlock path="/me/goals" tone="personal" b={{ t: 'stages', title: 'This year', items: [] }} /></div>
        <div className="col"><LiveBlock path="/me/journal" tone="personal" b={{ t: 'rows', title: 'Entries', items: [] }} /></div>
        <div className="col"><LiveBlock path="/me/travel" tone="personal" b={{ t: 'rows', title: 'Upcoming', items: [] }} /><LiveBlock path="/me/contacts" tone="personal" b={{ t: 'rows', title: 'Keep in touch', items: [] }} /></div>
      </div>
    </>
  )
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
