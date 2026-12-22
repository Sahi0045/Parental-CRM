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

/* ---------- Inbox (chat-style threads) ---------- */
type TMsg = { me: boolean; text: string; time: string; status?: 'queued' }
interface Thread { id: number; name: string; org: string; subj: string; ws: WsId; ch: 'Email' | 'WhatsApp'; time: string; unread: boolean; msgs: TMsg[] }
const SEED_THREADS: Thread[] = [
  { id: 1, name: 'Priya M.', org: 'Aurora Ventures', subj: 'Term sheet v3 — two open points', ws: 'nivixpe', ch: 'Email', time: '9:12', unread: true, msgs: [
    { me: true, text: 'Sharing our redlines on v2. Main asks: ESOP top-up and board composition.', time: 'Mon 18:40' },
    { me: false, text: 'Thanks — we’ll take these to the partners on Wednesday.', time: 'Tue 10:05' },
    { me: false, text: 'Hi — counsel has gone through v3. We can move on the ESOP top-up but would like to keep the 1× preference as is. Can we close this on Monday?', time: '9:12' }] },
  { id: 2, name: 'Arvind S.', org: 'Vistara Holidays', subj: 'Renewal pricing for 2027', ws: 'jetsetterss', ch: 'Email', time: '8:40', unread: true, msgs: [
    { me: false, text: 'Sharing revised rates for the summer block. We’d like a 3-year commitment this time.', time: '8:40' }] },
  { id: 3, name: 'Neha G.', org: 'Zentech', subj: 'Adding 60 more cabs from Jan', ws: 'vimex', ch: 'WhatsApp', time: 'Yesterday', unread: false, msgs: [
    { me: false, text: 'Hi! Quick one 🙂', time: 'Yesterday 17:02' },
    { me: false, text: 'Our Pune office opens in January; can Vimex cover the same SLA there? We’d need about 60 cabs.', time: 'Yesterday 17:03' }] },
  { id: 4, name: 'Harpreet S.', org: 'The Saffron Room', subj: 'NYE featured slot', ws: 'dine', ch: 'WhatsApp', time: 'Yesterday', unread: false, msgs: [
    { me: false, text: 'We would love the top slot for New Year’s Eve. Happy to fund the offer.', time: 'Yesterday 12:30' }] },
]
const DRAFTS: Record<number, string> = {
  1: 'Thanks Priya — happy to keep 1× non-participating if we agree the ESOP top-up at 8% post. Monday works; I’ll send a slot.',
  2: 'Thanks Arvind. A 3-year term works if the summer block rate holds flat in year two. Can we talk Thursday?',
  3: 'Hi Neha — yes, Pune is live for Vimex with the same SLA. I’ll have the team share a rollout plan this week.',
  4: 'Thank you Harpreet — we’ll hold the NYE top slot for you. Our team will share the offer terms today.',
}
export function Inbox() {
  const { toast } = useStore()
  const [threads, setThreads] = useState(SEED_THREADS)
  const [f, setF] = useState<WsId | 'all'>('all')
  const [sel, setSel] = useState<number | null>(null)
  const [draft, setDraft] = useState('')
  const [confirm, setConfirm] = useState(false)
  const list = threads.filter(t => f === 'all' || t.ws === f)
  const t = threads.find(x => x.id === sel)
  const open = (id: number) => { tap(); setSel(id); setDraft(''); setThreads(ts => ts.map(x => x.id === id ? { ...x, unread: false } : x)) }
  const send = () => {
    if (!t) return
    const now = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
    setThreads(ts => ts.map(x => x.id === t.id ? { ...x, time: now, msgs: [...x.msgs, { me: true, text: draft.trim(), time: now, status: 'queued' }] } : x))
    setDraft(''); setConfirm(false); tap('success'); toast('Queued — demo, nothing was sent')
  }
  return (
    <>
      <Hero title="Inbox" sub={`${threads.filter(x => x.unread).length} unread · email and WhatsApp from all four businesses`}>
        <Chip active={f === 'all'} onClick={() => setF('all')}>All</Chip>
        {BUSINESSES.map(b => <Chip key={b.id} active={f === b.id} onClick={() => setF(b.id)}>{b.name}</Chip>)}
      </Hero>
      <div className="ib-wrap">
        <Card className="ib-list">
          {list.map(x => (
            <button key={x.id} className={`ib-item ${sel === x.id ? 'on' : ''} ${x.unread ? 'unread' : ''}`} onClick={() => open(x.id)}>
              <span className="ib-av" style={toneVars(x.ws)}>{x.name[0]}<i className="ib-ch"><Icon name={x.ch === 'Email' ? 'msg' : 'phone'} size={11} weight="fill" /></i></span>
              <span className="ib-txt">
                <span className="ib-top"><b className="ellipsis">{x.name} · {x.org}</b><span className="t-cap muted">{x.time}</span></span>
                <span className="ib-subj ellipsis">{x.subj}</span>
                <span className="t-cap muted ellipsis">{x.msgs[x.msgs.length - 1].me ? 'You: ' : ''}{x.msgs[x.msgs.length - 1].text}</span>
              </span>
              {x.unread && <i className="ib-dot" />}
            </button>
          ))}
          {list.length === 0 && <p className="muted" style={{ padding: 12 }}>No conversations for this business.</p>}
        </Card>
        {t ? (
          <section className="ib-thread" id="thread">
            <header className="ib-head">
              <button className="iconbtn ib-back" aria-label="Back to inbox" onClick={() => setSel(null)}><Icon name="back" /></button>
              <span className="ib-av" style={toneVars(t.ws)}>{t.name[0]}</span>
              <span className="txt"><b className="ellipsis">{t.name}</b><span className="t-cap muted ellipsis">{t.org} · {ws(t.ws).name} · {t.ch}</span></span>
              <button className="iconbtn" aria-label="Close" onClick={() => setSel(null)}><Icon name="x" /></button>
            </header>
            <div className="ib-msgs">
              <div className="ch-divider"><span>{t.subj}</span></div>
              {t.msgs.map((m, i) => (
                <div key={i} className={`ch-row ${m.me ? 'me' : 'ai'}`}>
                  {m.me ? <div className="ch-bubble me">{m.text}</div> : <div className="ch-col"><div className="ch-bubble ai"><p>{m.text}</p></div></div>}
                  <span className="ch-time">{m.time}{m.status === 'queued' && <> · <Icon name="clock" size={12} /> queued</>}</span>
                </div>
              ))}
            </div>
            <div className="ib-compose">
              {!draft && <button className="chip soft ib-ai" onClick={() => { tap(); setDraft(DRAFTS[t.id]) }}><Icon name="sparkle" size={16} duo />Draft a reply with ONE AI</button>}
              <form className="ch-composer" onSubmit={e => { e.preventDefault(); if (draft.trim()) setConfirm(true) }}>
                <textarea rows={draft ? 3 : 1} value={draft} onChange={e => setDraft(e.target.value)} placeholder={`Reply on ${t.ch}…`} aria-label="Reply" />
                <button className="ch-send" disabled={!draft.trim()} aria-label="Send" style={{ opacity: draft.trim() ? 1 : .35 }}><Icon name="send" weight="fill" size={20} /></button>
              </form>
              <span className="t-cap muted">Nothing is sent until you confirm.</span>
            </div>
          </section>
        ) : (
          <Card className="ib-empty state"><span className="gtile" style={{ ...toneVars('jetsetterss'), ['--sz' as string]: '64px' }}><Icon name="inbox" size={34} duo /></span>
            <h2 className="t-title">Pick a conversation</h2><p className="muted">Open a thread to read it and reply. ONE AI can draft a reply in your voice.</p></Card>
        )}
      </div>
      {confirm && t && (
        <Sheet onClose={() => setConfirm(false)} label="Confirm send">
          <h2 className="t-title">Send this reply?</h2><p className="muted" style={{ margin: 0 }}>To {t.name} on {t.ch}.</p>
          <div className="textbox" style={{ textAlign: 'left', width: '100%' }}>{draft}</div>
          <div style={{ display: 'flex', gap: 10, width: '100%' }}><button className="btn secondary" style={{ flex: 1 }} onClick={() => setConfirm(false)}>Edit</button><button className="btn" style={{ flex: 1 }} onClick={send}><Icon name="send" size={18} />Send</button></div>
        </Sheet>
      )}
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
