import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Badge, Card, CardHead, Chip, Empty, Hero, Row, Sheet, Toggle } from '../components/ui'
import { tap } from '../native'
import { BUSINESSES, ws, toneVars, type WsId } from '../data/workspaces'
import { useStore } from '../store'

/* ---------- Approvals (shared state) ---------- */
export interface Approval { id: string; title: string; sub: string; amount: string; ws: WsId; icon: string; kind: string; status: 'pending' | 'approved' | 'declined' }
let approvals: Approval[] = [
  { id: 'a1', title: 'Commission run — December', sub: 'Jetsetterss · 214 advisors', amount: '₹14.2L', ws: 'jetsetterss', icon: 'wallet', kind: 'Payout', status: 'pending' },
  { id: 'a2', title: 'ESOP pool expansion', sub: 'NivixPe · board resolution', amount: '8%', ws: 'nivixpe', icon: 'file', kind: 'Resolution', status: 'pending' },
  { id: 'a3', title: 'Service — TS09 EA 4412', sub: 'Vimex · Innova, overdue', amount: '₹38K', ws: 'vimex', icon: 'truck', kind: 'Spend', status: 'pending' },
  { id: 'a4', title: 'NYE waitlist at 40 restaurants', sub: 'Dine Space · offer change', amount: '40', ws: 'dine', icon: 'utensils', kind: 'Offer', status: 'pending' },
  { id: 'a5', title: 'Admin access for Kavya R.', sub: 'Dine Space · business admin', amount: 'Role', ws: 'dine', icon: 'shield', kind: 'Access', status: 'pending' },
]
const subs = new Set<() => void>()
const setApprovals = (f: (a: Approval[]) => Approval[]) => { approvals = f(approvals); subs.forEach(s => s()) }
export function useApprovals() {
  const all = useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => approvals)
  return { all, pending: all.filter(a => a.status === 'pending'), decide: (id: string, status: Approval['status']) => setApprovals(a => a.map(x => x.id === id ? { ...x, status } : x)) }
}

function StepUp({ a, onClose }: { a: Approval; onClose: () => void }) {
  const { decide } = useApprovals()
  const { toast } = useStore()
  const [busy, setBusy] = useState(false)
  const approve = () => { tap('medium'); setBusy(true); setTimeout(() => { tap('success'); decide(a.id, 'approved'); toast(`Approved: ${a.title}`); onClose() }, 1100) }
  return (
    <Sheet onClose={onClose} label={`Approve ${a.title}`}>
        <Badge tone={a.ws}>{ws(a.ws).name} · {a.kind}</Badge>
        <h2 className="t-heading">{a.title}</h2>
        <span className="t-display num">{a.amount}</span>
        <p className="muted" style={{ margin: 0 }}>{a.sub}. Approving is logged in the audit trail with your fingerprint.</p>
        <button className={`fp ${busy ? 'busy' : ''}`} onClick={approve} aria-label="Approve with fingerprint"><Icon name="finger" size={44} /></button>
        <span className="t-cap muted">{busy ? 'Verifying…' : 'Touch to approve'}</span>
        <div style={{ display: 'flex', gap: 10, width: '100%' }}>
          <button className="btn secondary" style={{ flex: 1 }} onClick={() => { decide(a.id, 'declined'); toast(`Declined: ${a.title}`); onClose() }}>Decline</button>
          <button className="btn secondary" style={{ flex: 1 }} onClick={onClose}>Later</button>
        </div>
    </Sheet>
  )
}

export function Approvals() {
  const { all } = useApprovals()
  const [tab, setTab] = useState<'pending' | 'done'>('pending')
  const [open, setOpen] = useState<Approval | null>(null)
  const list = all.filter(a => tab === 'pending' ? a.status === 'pending' : a.status !== 'pending')
  return (
    <>
      <Hero title="Approvals" sub="Money, contracts and access across all four businesses">
        <Chip active={tab === 'pending'} onClick={() => setTab('pending')}>Waiting · {all.filter(a => a.status === 'pending').length}</Chip>
        <Chip active={tab === 'done'} onClick={() => setTab('done')}>Decided</Chip>
      </Hero>
      {list.length === 0 ? <Empty tone="good" icon="check" title={tab === 'pending' ? 'All clear' : 'Nothing decided yet'} body={tab === 'pending' ? 'Nothing needs your sign-off right now. New requests appear here and on your Pixel.' : 'Approvals you decide show up here with the time and method.'} /> : (
        <Card>
          {list.map(a => (
            <Row key={a.id} title={a.title} sub={a.sub} icon={a.icon} tone={a.ws}
              meta={a.status === 'pending' ? <span className="t-strong num">{a.amount}</span> : <Badge tone={a.status === 'approved' ? 'good' : 'critical'}>{a.status === 'approved' ? 'Approved' : 'Declined'}</Badge>}
              onClick={a.status === 'pending' ? () => setOpen(a) : undefined} />
          ))}
        </Card>
      )}
      {open && <StepUp a={open} onClose={() => setOpen(null)} />}
    </>
  )
}

/* ---------- Flow ---------- */
export function Flow() {
  const { toast } = useStore()
  const [flows, setFlows] = useState([
    { t: 'Overdue invoice → WhatsApp reminder', s: 'Vimex · runs daily 9:00', on: true, ws: 'vimex' as WsId },
    { t: 'New investor email → CRM + brief', s: 'NivixPe · on new mail', on: true, ws: 'nivixpe' as WsId },
    { t: 'Coupon leak → cap uses', s: 'Jetsetterss · on alert', on: false, ws: 'jetsetterss' as WsId },
    { t: 'P1 ticket → call me', s: 'Dine Space · on new ticket', on: true, ws: 'dine' as WsId },
  ])
  return (
    <>
      <Hero title="Flow" sub="Automations that run across your businesses"><Chip kind="primary" onClick={() => toast('New flow — demo action')}>New flow</Chip></Hero>
      <div className="grid cols-2" style={{ ['--cols' as string]: 'minmax(0,1fr) minmax(0,1fr)' }}>
        <div className="col"><Card><CardHead title="Your flows" sub={`${flows.filter(f => f.on).length} running`} />
          {flows.map((f, i) => <div className="trow" key={f.t}><Row title={f.t} sub={f.s} icon="zap" tone={f.ws} /><Toggle label={f.t} on={f.on} onChange={v => setFlows(fs => fs.map((x, j) => j === i ? { ...x, on: v } : x))} /></div>)}
        </Card></div>
        <div className="col"><Card tone="vimex"><CardHead title="Overdue invoice → WhatsApp reminder" sub="Ran 214 times · 0 errors" />
          <div className="flow">
            {[['clock', 'Every day at 9:00', 'Trigger'], ['rupee', 'Invoice overdue by 7+ days', 'Condition'], ['sparkle', 'ONE AI drafts a polite reminder', 'AI · draft only'], ['checksq', 'You approve the first one', 'Approval'], ['msg', 'Send on WhatsApp Business', 'Action']].map(([i, t, s], k, arr) => (
              <div key={t} style={{ display: 'contents' }}>
                <div className={`node ${k === 0 ? 'first' : ''}`}><span className="ic" style={{ ...toneVars('vimex'), width: 40, height: 40, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'var(--s)' }}><Icon name={i} size={20} /></span><span className="txt" style={{ display: 'flex', flexDirection: 'column' }}><span className="t-strong">{t}</span><span className="t-cap muted">{s}</span></span></div>
                {k < arr.length - 1 && <span className="link" />}
              </div>
            ))}
          </div>
        </Card></div>
      </div>
    </>
  )
}

/* ---------- Inbox ---------- */
const THREADS = [
  { id: 1, from: 'Priya M. · Aurora Ventures', subj: 'Term sheet v3 — two open points', body: 'Hi — counsel has gone through v3. We can move on the ESOP top-up but would like to keep the 1× preference as is. Can we close this on Monday?', ws: 'nivixpe' as WsId, ch: 'Email', time: '9:12' },
  { id: 2, from: 'Arvind S. · Vistara Holidays', subj: 'Renewal pricing for 2027', body: 'Sharing revised rates for the summer block. We’d like a 3-year commitment this time.', ws: 'jetsetterss' as WsId, ch: 'Email', time: '8:40' },
  { id: 3, from: 'Neha G. · Zentech', subj: 'Adding 60 more cabs from Jan', body: 'Our Pune office opens in January; can Vimex cover the same SLA there?', ws: 'vimex' as WsId, ch: 'WhatsApp', time: 'Yesterday' },
  { id: 4, from: 'Harpreet S. · The Saffron Room', subj: 'NYE featured slot', body: 'We would love the top slot for New Year’s Eve. Happy to fund the offer.', ws: 'dine' as WsId, ch: 'WhatsApp', time: 'Yesterday' },
]
const DRAFTS: Record<number, string> = {
  1: 'Thanks Priya — happy to keep 1× non-participating if we agree the ESOP top-up at 8% post. Monday works; I’ll send a slot.',
  2: 'Thanks Arvind. A 3-year term works if the summer block rate holds flat in year two. Can we talk Thursday?',
  3: 'Hi Neha — yes, Pune is live for Vimex with the same SLA. I’ll have the team share a rollout plan this week.',
  4: 'Thank you Harpreet — we’ll hold the NYE top slot for you. Our team will share the offer terms today.',
}
export function Inbox() {
  const { toast } = useStore()
  const [f, setF] = useState<WsId | 'all'>('all')
  const [sel, setSel] = useState<number | null>(null)
  const [draft, setDraft] = useState('')
  const [confirm, setConfirm] = useState(false)
  const list = THREADS.filter(t => f === 'all' || t.ws === f)
  const t = THREADS.find(x => x.id === sel)
  return (
    <>
      <Hero title="Inbox" sub="Email and WhatsApp from all four businesses">
        <Chip active={f === 'all'} onClick={() => setF('all')}>All</Chip>
        {BUSINESSES.map(b => <Chip key={b.id} active={f === b.id} onClick={() => setF(b.id)}>{b.name}</Chip>)}
      </Hero>
      <div className="grid cols-2" style={{ ['--cols' as string]: 'minmax(0,1fr) minmax(0,1.3fr)' }}>
        <div className="col"><Card>{list.map(x => <Row key={x.id} title={x.subj} sub={x.from} meta={x.time} icon={x.ch === 'Email' ? 'msg' : 'phone'} tone={x.ws} onClick={() => { tap(); setSel(x.id); setDraft('') }} />)}</Card></div>
        <div className="col">
          {t ? (
            <section id="thread" className="card thread-panel">
              <button className="thread-back" onClick={() => setSel(null)}><Icon name="back" size={20} />Inbox</button>
              <div className="card-head"><span className="txt"><Badge tone={t.ws}>{ws(t.ws).name} · {t.ch}</Badge><h2 className="t-title" style={{ marginTop: 8 }}>{t.subj}</h2><span className="t-cap muted">{t.from} · {t.time}</span></span>
                <button className="iconbtn" aria-label="Close thread" onClick={() => setSel(null)}><Icon name="x" /></button></div>
              <div className="textbox"><p style={{ margin: 0 }}>{t.body}</p></div>
              <div className="input"><label htmlFor="reply">Reply</label><textarea id="reply" rows={4} value={draft} onChange={e => setDraft(e.target.value)} placeholder="Write a reply, or let ONE AI draft one" /></div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn secondary" onClick={() => setDraft(DRAFTS[t.id])}><Icon name="sparkle" size={18} />Draft with ONE AI</button>
                <button className="btn" disabled={!draft.trim()} onClick={() => setConfirm(true)}><Icon name="send" size={18} />Send</button>
              </div>
              <span className="t-cap muted">ONE AI only drafts. Nothing is sent until you tap Send and confirm.</span>
            </section>
          ) : <Empty icon="inbox" title="Pick a conversation" body="Open a thread to read it and reply. ONE AI can draft a reply in your voice." />}
        </div>
      </div>
      {confirm && t && (
        <div className="scrim" role="dialog" aria-modal="true" aria-label="Confirm send"><div className="dialog">
          <h2 className="t-title">Send this reply?</h2><p className="muted" style={{ margin: 0 }}>To {t.from} on {t.ch}.</p>
          <div className="textbox" style={{ textAlign: 'left', width: '100%' }}>{draft}</div>
          <div style={{ display: 'flex', gap: 10 }}><button className="btn secondary" onClick={() => setConfirm(false)}>Edit</button><button className="btn" onClick={() => { setConfirm(false); setDraft(''); toast('Reply queued — demo, nothing was sent') }}>Send</button></div>
        </div></div>
      )}
    </>
  )
}

/* ---------- Calendar ---------- */
const EVENTS: [number, string, string, WsId][] = [
  [0, '10:30', 'Board prep with CFO', 'nivixpe'], [0, '11:00', 'Creative review', 'jetsetterss'], [0, '14:00', 'Aurora diligence', 'nivixpe'], [0, '18:30', 'Run · 8 km', 'personal'],
  [1, '09:30', 'Fleet ops stand-up', 'vimex'], [1, '15:30', 'Vistara Holidays', 'jetsetterss'], [2, '12:00', 'Chennai launch review', 'dine'], [2, '17:00', 'Investor update', 'nivixpe'],
  [3, '10:00', 'Zentech QBR', 'vimex'], [3, '16:00', 'Advisor town hall', 'jetsetterss'], [4, '11:00', 'NYE ops war-room', 'dine'], [5, '08:00', 'Long run · 16 km', 'personal'], [6, '19:00', 'Family dinner', 'personal'],
]
export function Calendar() {
  const start = new Date()
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return d })
  return (
    <>
      <Hero title="Calendar" sub="Every calendar in one week view" >
        {BUSINESSES.map(b => <Badge key={b.id} tone={b.id}>{b.name}</Badge>)}<Badge tone="personal">Personal</Badge>
      </Hero>
      <div className="agenda">
        {days.map((d, i) => (
          <section key={i} className="agenda-day">
            <h2 className="t-strong">{i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-IN', { weekday: 'long' })} <span className="muted t-cap">{d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></h2>
            {EVENTS.filter(e => e[0] === i).map(e => <div key={e[2]} className="ev" style={toneVars(e[3])}><span className="t-strong">{e[2]}</span><span className="t-cap muted num">{e[1]} · {ws(e[3]).name}</span></div>)}
          </section>
        ))}
      </div>
      <Card className="week-card">
        <div className="week">
          {days.map((d, i) => (
            <div key={i} className={`day ${i === 0 ? 'today' : ''}`}>
              <span className="t-strong">{d.toLocaleDateString('en-IN', { weekday: 'short' })} <span className="muted num">{d.getDate()}</span></span>
              {EVENTS.filter(e => e[0] === i).map(e => <div key={e[2]} className="ev" style={toneVars(e[3])}><span className="t-cap muted num">{e[1]}</span><span className="t-strong" style={{ fontSize: 13 }}>{e[2]}</span></div>)}
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}

/* ---------- Notifications ---------- */
export function Notifications() {
  const [read, setRead] = useState(false)
  const items: [string, string, string, string, WsId | 'critical' | 'warning', string][] = [
    ['Commission run is ready', 'Jetsetterss · needs fingerprint', '10 min', 'wallet', 'jetsetterss', '/approvals'],
    ['Trip VX-2280 delayed', 'Vimex · 22 min behind', '24 min', 'alert', 'critical', '/vimex/trips/vx-2291'],
    ['Term sheet v3 redlines', 'NivixPe · from counsel', '1 h', 'file', 'nivixpe', '/nivixpe/investors/aurora-ventures'],
    ['P1 ticket — double charge', 'Dine Space · support', '2 h', 'alert', 'warning', '/dine/support'],
    ['Goal streak: 4 runs this week', 'Personal', '5 h', 'target', 'personal', '/me/goals'],
  ]
  return (
    <>
      <Hero title="Notifications" sub={read ? 'All caught up' : `${items.length} new`}><Chip onClick={() => setRead(true)}>Mark all read</Chip><Link className="chip" to="/settings">Settings</Link></Hero>
      <Card>{items.map(([t, s, m, i, tn, to]) => <Row key={t} title={<span style={{ fontWeight: read ? 400 : undefined }}>{t}</span>} sub={s} meta={m} icon={i} tone={tn} to={to} />)}</Card>
    </>
  )
}
