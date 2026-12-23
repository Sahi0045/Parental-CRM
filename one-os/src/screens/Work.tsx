import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Badge, Card, CardHead, Chip, Empty, Hero, Row, Sheet, Skeleton, Toggle } from '../components/ui'
import { supabase, errText } from '../lib/supabase'
import { useLive, invalidate, ago } from '../lib/live'
import { tap } from '../native'
import { BUSINESSES, ws, toneVars, type Tone, type WsId } from '../data/workspaces'
import { useStore } from '../store'

/* ---------- Approvals (shared state) ---------- */
export interface Approval { id: string; title: string; sub: string; amount: string; ws: WsId; icon: string; kind: string; status: 'pending' | 'approved' | 'declined'; at?: string; sample?: boolean }
let approvals: Approval[] = [
  { id: 'a1', title: 'Commission run — December', sub: 'Jetsetterss · 214 advisors', amount: '₹14.2L', ws: 'jetsetterss', icon: 'wallet', kind: 'Payout', status: 'pending' },
  { id: 'a2', title: 'ESOP pool expansion', sub: 'NivixPe · board resolution', amount: '8%', ws: 'nivixpe', icon: 'file', kind: 'Resolution', status: 'pending' },
  { id: 'a3', title: 'Service — TS09 EA 4412', sub: 'Vimex · Innova, overdue', amount: '₹38K', ws: 'vimex', icon: 'truck', kind: 'Spend', status: 'pending' },
  { id: 'a4', title: 'NYE waitlist at 40 restaurants', sub: 'Dine Space · offer change', amount: '40', ws: 'dine', icon: 'utensils', kind: 'Offer', status: 'pending' },
  { id: 'a5', title: 'Admin access for Kavya R.', sub: 'Dine Space · business admin', amount: 'Role', ws: 'dine', icon: 'shield', kind: 'Access', status: 'pending' },
]
const subs = new Set<() => void>()
const setApprovals = (f: (a: Approval[]) => Approval[]) => { approvals = f(approvals); subs.forEach(s => s()) }

/** Approvals from Supabase when signed in (live, realtime), otherwise the local demo list. */
export function useApprovals() {
  const { live, members } = useStore()
  const demo = useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => approvals)
  const q = useLive('approvals', () => supabase.from('approvals_oneos').select('*').order('created_at', { ascending: false }).limit(200),
    { tables: ['approvals_oneos'], enabled: live, realtime: true })
  const all: Approval[] = live ? q.rows.map(r => ({ id: r.id, title: r.title, sub: r.sub, amount: r.amount_label || '—', ws: r.workspace, icon: r.icon || 'file', kind: r.kind, status: r.status, at: r.decided_at ?? r.created_at, sample: r.is_sample })) : demo
  const canDecide = (w: WsId) => !live || members.some(m => m.is_founder || (m.workspace === w && ['Founder', 'Owner', 'Admin'].includes(m.role)))
  const decide = async (id: string, status: 'approved' | 'declined'): Promise<string | null> => {
    if (!live) { setApprovals(a => a.map(x => x.id === id ? { ...x, status } : x)); return null }
    const { error } = await supabase.rpc('decide_approval_oneos', { p_id: id, p_decision: status })
    if (error) return errText(error)
    invalidate('approvals_oneos'); return null
  }
  return { all, pending: all.filter(a => a.status === 'pending'), decide, canDecide, loading: live && !q.loaded, error: q.error }
}

function StepUp({ a, onClose }: { a: Approval; onClose: () => void }) {
  const { decide, canDecide } = useApprovals()
  const { toast } = useStore()
  const [busy, setBusy] = useState(false)
  const allowed = canDecide(a.ws)
  const act = async (status: 'approved' | 'declined') => {
    tap(status === 'approved' ? 'medium' : 'light'); setBusy(true)
    if (status === 'approved') await new Promise(r => setTimeout(r, 900))
    const err = await decide(a.id, status)
    setBusy(false)
    if (err) { toast(err); return }
    tap('success'); toast(`${status === 'approved' ? 'Approved' : 'Declined'}: ${a.title}`); onClose()
  }
  return (
    <Sheet onClose={onClose} label={`Approve ${a.title}`}>
        <Badge tone={a.ws}>{ws(a.ws).name} · {a.kind}</Badge>
        <h2 className="t-heading">{a.title}</h2>
        <span className="t-display num">{a.amount}</span>
        <p className="muted" style={{ margin: 0 }}>{a.sub}{a.sub ? '. ' : ''}{allowed ? 'Your decision is saved to the audit log.' : 'Only the founder or a workspace admin can decide this.'}</p>
        {allowed && <>
          <button className={`fp ${busy ? 'busy' : ''}`} onClick={() => void act('approved')} disabled={busy} aria-label="Approve with fingerprint"><Icon name="finger" size={44} /></button>
          <span className="t-cap muted">{busy ? 'Verifying…' : 'Touch to approve'}</span>
        </>}
        <div style={{ display: 'flex', gap: 10, width: '100%' }}>
          {allowed && <button className="btn secondary" style={{ flex: 1 }} disabled={busy} onClick={() => void act('declined')}>Decline</button>}
          <button className="btn secondary" style={{ flex: 1 }} onClick={onClose}>{allowed ? 'Later' : 'Close'}</button>
        </div>
    </Sheet>
  )
}

function RequestApproval({ onClose }: { onClose: () => void }) {
  const { members, isFounder, toast } = useStore()
  const spaces = BUSINESSES.filter(b => isFounder || members.some(m => m.workspace === b.id))
  const [w, setW] = useState<WsId>(spaces[0]?.id ?? 'vimex')
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [kind, setKind] = useState('Spend')
  const [err, setErr] = useState('')
  const save = async () => {
    if (title.trim().length < 2) { setErr('Say what needs approving.'); return }
    const icon = { Spend: 'rupee', Payout: 'wallet', Contract: 'file', Offer: 'mega', Access: 'shield', Resolution: 'file' }[kind] ?? 'file'
    const { error } = await supabase.from('approvals_oneos').insert({ workspace: w, title: title.trim(), sub: ws(w).name, kind, icon, amount_label: amount.trim().slice(0, 24) })
    if (error) { setErr(errText(error)); return }
    invalidate('approvals_oneos'); toast('Request sent for approval'); onClose()
  }
  return (
    <Sheet onClose={onClose} label="Request approval">
      <form className="cv-form" onSubmit={e => { e.preventDefault(); void save() }}>
        <h2 className="t-title">Request approval</h2>
        <div className="input"><label htmlFor="ra-t">What needs approving</label><input id="ra-t" autoFocus value={title} onChange={e => { setTitle(e.target.value); setErr('') }} placeholder="e.g. Tyres for TS07 UB 1180" /></div>
        <div className="input"><label>Business</label><div className="cv-wspick">{spaces.map(b => <Chip key={b.id} active={w === b.id} kind={w === b.id ? undefined : 'soft'} onClick={() => setW(b.id)}>{b.name}</Chip>)}</div></div>
        <div className="input"><label>Type</label><div className="cv-wspick">{['Spend', 'Payout', 'Contract', 'Offer', 'Access'].map(k => <Chip key={k} active={kind === k} kind={kind === k ? undefined : 'soft'} onClick={() => setKind(k)}>{k}</Chip>)}</div></div>
        <div className="input"><label htmlFor="ra-a">Amount or detail</label><input id="ra-a" value={amount} onChange={e => setAmount(e.target.value)} placeholder="₹22K" maxLength={24} /></div>
        {err && <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)' }}>{err}</span>}
        <div className="cv-actions"><button className="btn">Send request</button><button type="button" className="btn secondary" onClick={onClose}>Cancel</button></div>
      </form>
    </Sheet>
  )
}

export function Approvals() {
  const { all, loading, error } = useApprovals()
  const { live } = useStore()
  const [tab, setTab] = useState<'pending' | 'done'>('pending')
  const [open, setOpen] = useState<Approval | null>(null)
  const [req, setReq] = useState(false)
  const list = all.filter(a => tab === 'pending' ? a.status === 'pending' : a.status !== 'pending')
  return (
    <>
      <Hero title="Approvals" sub="Money, contracts and access across all four businesses">
        <Chip active={tab === 'pending'} onClick={() => setTab('pending')}>Waiting · {all.filter(a => a.status === 'pending').length}</Chip>
        <Chip active={tab === 'done'} onClick={() => setTab('done')}>Decided</Chip>
        {live && <Chip kind="primary" onClick={() => setReq(true)}><Icon name="plus" size={18} />Request</Chip>}
      </Hero>
      {error && <p className="t-cap" style={{ color: 'var(--one-critical)', margin: 0 }}>{error}</p>}
      {loading ? <Skeleton /> : list.length === 0 ? <Empty tone="good" icon="check" title={tab === 'pending' ? 'All clear' : 'Nothing decided yet'} body={tab === 'pending' ? 'Nothing needs your sign-off right now. New requests appear here and on your Pixel.' : 'Approvals you decide show up here with the time and method.'} /> : (
        <Card>
          {list.map(a => (
            <Row key={a.id} title={a.title} sub={a.sub} icon={a.icon} tone={a.ws}
              meta={a.status === 'pending' ? <span className="t-strong num">{a.amount}</span> : <Badge tone={a.status === 'approved' ? 'good' : 'critical'}>{a.status === 'approved' ? 'Approved' : 'Declined'}</Badge>}
              onClick={a.status === 'pending' ? () => setOpen(a) : undefined} />
          ))}
        </Card>
      )}
      {open && <StepUp a={open} onClose={() => setOpen(null)} />}
      {req && <RequestApproval onClose={() => setReq(false)} />}
    </>
  )
}

/* ---------- Flow ---------- */
export function Flow() {
  const { toast, live } = useStore()
  const [flows, setFlows] = useState([
    { t: 'Overdue invoice → WhatsApp reminder', s: 'Vimex · runs daily 9:00', on: true, ws: 'vimex' as WsId },
    { t: 'New investor email → CRM + brief', s: 'NivixPe · on new mail', on: true, ws: 'nivixpe' as WsId },
    { t: 'Coupon leak → cap uses', s: 'Jetsetterss · on alert', on: false, ws: 'jetsetterss' as WsId },
    { t: 'P1 ticket → call me', s: 'Dine Space · on new ticket', on: true, ws: 'dine' as WsId },
  ])
  if (live) return (
    <>
      <Hero title="Flow" sub="Automations that run across your businesses" />
      <Empty tone="vimex" icon="zap" title="No automations yet" body="Flow will run reminders, follow-ups and alerts across your businesses once automations are connected. Email alerts for approvals and access already run on their own." />
    </>
  )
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
type TMsg = { me: boolean; text: string; time: string; status?: 'queued' | 'sent' | 'failed'; note?: string }
interface Thread { id: number | string; name: string; org: string; subj: string; ws: WsId; ch: 'Email' | 'WhatsApp'; time: string; unread: boolean; msgs: TMsg[]; email?: string | null }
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
const clock = (iso: string) => {
  const d = new Date(iso), today = new Date().toDateString() === d.toDateString()
  return today ? d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}
const draftFor = (t: Thread) => DRAFTS[t.id as number] ?? `Thanks ${t.name.split(' ')[0]} — got it. I’ll come back to you on “${t.subj}” by tomorrow.`

export function Inbox() {
  const { toast, live } = useStore()
  const [local, setThreads] = useState(SEED_THREADS)
  const lq = useLive('threads', () => supabase.from('threads_oneos').select('*, messages_oneos(*)').order('last_at', { ascending: false }).limit(100),
    { tables: ['threads_oneos', 'messages_oneos'], enabled: live, realtime: true })
  const threads: Thread[] = live ? lq.rows.map(r => ({
    id: r.id, name: r.contact_name, org: r.contact_org, subj: r.subject, ws: r.workspace, ch: r.channel, time: clock(r.last_at), unread: r.unread, email: r.contact_email,
    msgs: [...(r.messages_oneos ?? [])].sort((a: { created_at: string }, b: { created_at: string }) => a.created_at.localeCompare(b.created_at))
      .map((m: { from_me: boolean; body: string; created_at: string; status: string; delivery_note: string | null }) => ({ me: m.from_me, text: m.body, time: clock(m.created_at), status: m.status === 'received' ? undefined : m.status as TMsg['status'], note: m.delivery_note ?? undefined })),
  })) : local
  const [f, setF] = useState<WsId | 'all'>('all')
  const [sel, setSel] = useState<number | string | null>(null)
  const [draft, setDraft] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [editEmail, setEditEmail] = useState<string | null>(null)
  const list = threads.filter(t => f === 'all' || t.ws === f)
  const t = threads.find(x => x.id === sel)
  const open = (id: number | string) => {
    tap(); setSel(id); setDraft('')
    if (live) { if (threads.find(x => x.id === id)?.unread) void supabase.from('threads_oneos').update({ unread: false }).eq('id', id).then(() => invalidate('threads_oneos')) }
    else setThreads(ts => ts.map(x => x.id === id ? { ...x, unread: false } : x))
  }
  const send = async () => {
    if (!t) return
    if (live) {
      const { error } = await supabase.from('messages_oneos').insert({ thread_id: t.id, body: draft.trim(), from_me: true, status: 'queued' })
      if (error) { toast(errText(error)); return }
      invalidate('messages_oneos'); setDraft(''); setConfirm(false); tap('success'); toast(t.ch === 'Email' && t.email ? 'Sending by email…' : t.ch === 'Email' ? 'Saved — add their email to send it' : 'Saved — WhatsApp sending isn’t connected yet')
      return
    }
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
              <span className="txt"><b className="ellipsis">{t.name}</b><span className="t-cap muted ellipsis">{t.org} · {ws(t.ws).name} · {t.ch}{live && t.ch === 'Email' ? ` · ${t.email ?? 'no email yet'}` : ''}</span></span>
              {live && t.ch === 'Email' && <button className="chip soft ib-mail" onClick={() => setEditEmail(t.email ?? '')}><Icon name="msg" size={16} />{t.email ? 'Edit email' : 'Add email'}</button>}
              <button className="iconbtn" aria-label="Close" onClick={() => setSel(null)}><Icon name="x" /></button>
            </header>
            <div className="ib-msgs">
              <div className="ch-divider"><span>{t.subj}</span></div>
              {t.msgs.map((m, i) => (
                <div key={i} className={`ch-row ${m.me ? 'me' : 'ai'}`}>
                  {m.me ? <div className="ch-bubble me">{m.text}</div> : <div className="ch-col"><div className="ch-bubble ai"><p>{m.text}</p></div></div>}
                  <span className="ch-time">{m.time}{m.status === 'queued' && <> · <Icon name="clock" size={12} /> queued</>}{m.status === 'sent' && <span className="ib-ok"> · <Icon name="check" size={12} weight="bold" /> sent</span>}{m.status === 'failed' && <span className="ib-bad"> · <Icon name="alert" size={12} /> not sent</span>}</span>
                  {m.me && m.note && m.status !== 'sent' && <span className="t-cap muted ib-note">{m.note}</span>}
                </div>
              ))}
            </div>
            <div className="ib-compose">
              {!draft && <button className="chip soft ib-ai" onClick={() => { tap(); setDraft(draftFor(t)) }}><Icon name="sparkle" size={16} duo />Draft a reply with ONE AI</button>}
              <form className="ch-composer" onSubmit={e => { e.preventDefault(); if (draft.trim()) setConfirm(true) }}>
                <textarea rows={draft ? 3 : 1} value={draft} onChange={e => setDraft(e.target.value)} placeholder={`Reply on ${t.ch}…`} aria-label="Reply" />
                <button className="ch-send" disabled={!draft.trim()} aria-label="Send" style={{ opacity: draft.trim() ? 1 : .35 }}><Icon name="send" weight="fill" size={20} /></button>
              </form>
              <span className="t-cap muted">{live && t.ch === 'Email' ? (t.email ? `Sends by email to ${t.email} after you confirm.` : 'Add their email to send replies.') : 'Nothing is sent until you confirm.'}</span>
            </div>
          </section>
        ) : (
          <Card className="ib-empty state"><span className="gtile" style={{ ...toneVars('jetsetterss'), ['--sz' as string]: '64px' }}><Icon name="inbox" size={34} duo /></span>
            <h2 className="t-title">Pick a conversation</h2><p className="muted">Open a thread to read it and reply. ONE AI can draft a reply in your voice.</p></Card>
        )}
      </div>
      {editEmail !== null && t && (
        <Sheet onClose={() => setEditEmail(null)} label="Contact email">
          <form className="cv-form" onSubmit={async e => {
            e.preventDefault()
            const v = editEmail.trim().toLowerCase()
            if (v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { toast('That email doesn’t look right'); return }
            const { error } = await supabase.from('threads_oneos').update({ contact_email: v || null }).eq('id', t.id)
            if (error) { toast(errText(error)); return }
            invalidate('threads_oneos'); setEditEmail(null); toast(v ? 'Email saved' : 'Email removed')
          }}>
            <h2 className="t-title">{t.name}’s email</h2>
            <div className="input"><label htmlFor="ct-e">Email address</label><input id="ct-e" type="email" autoFocus value={editEmail} onChange={e => setEditEmail(e.target.value)} placeholder="name@company.com" /></div>
            <span className="t-cap muted">Replies in this thread go here, with your email as the reply-to address.</span>
            <div className="cv-actions"><button className="btn">Save</button><button type="button" className="btn secondary" onClick={() => setEditEmail(null)}>Cancel</button></div>
          </form>
        </Sheet>
      )}
      {confirm && t && (
        <Sheet onClose={() => setConfirm(false)} label="Confirm send">
          <h2 className="t-title">Send this reply?</h2><p className="muted" style={{ margin: 0 }}>To {t.name} on {t.ch}.</p>
          <div className="textbox" style={{ textAlign: 'left', width: '100%' }}>{draft}</div>
          <div style={{ display: 'flex', gap: 10, width: '100%' }}><button className="btn secondary" style={{ flex: 1 }} onClick={() => setConfirm(false)}>Edit</button><button className="btn" style={{ flex: 1 }} onClick={() => void send()}><Icon name="send" size={18} />Send</button></div>
        </Sheet>
      )}
    </>
  )
}

/* ---------- Notifications ---------- */
type Note = { id: string; title: string; sub: string; meta: string; icon: string; tone: Tone; to: string; unread: boolean }
const DEMO_NOTES: Note[] = [
  { id: 'n1', title: 'Commission run is ready', sub: 'Jetsetterss · needs fingerprint', meta: '10 min', icon: 'wallet', tone: 'jetsetterss', to: '/approvals', unread: true },
  { id: 'n2', title: 'Trip VX-2280 delayed', sub: 'Vimex · 22 min behind', meta: '24 min', icon: 'alert', tone: 'critical', to: '/vimex/trips/vx-2291', unread: true },
  { id: 'n3', title: 'Term sheet v3 redlines', sub: 'NivixPe · from counsel', meta: '1 h', icon: 'file', tone: 'nivixpe', to: '/nivixpe/investors/aurora-ventures', unread: true },
  { id: 'n4', title: 'P1 ticket — double charge', sub: 'Dine Space · support', meta: '2 h', icon: 'alert', tone: 'warning', to: '/dine/support', unread: true },
  { id: 'n5', title: 'Goal streak: 4 runs this week', sub: 'Personal', meta: '5 h', icon: 'target', tone: 'personal', to: '/me/goals', unread: true },
]
export function Notifications() {
  const { live, session, toast } = useStore()
  const [demoRead, setDemoRead] = useState(false)
  const q = useLive('notifications', () => supabase.from('notifications_oneos').select('*, notification_reads_oneos(user_id)').order('created_at', { ascending: false }).limit(60),
    { tables: ['notifications_oneos', 'notification_reads_oneos'], enabled: live, realtime: true })
  const items: Note[] = live
    ? q.rows.map(r => ({ id: r.id, title: r.title, sub: r.sub, meta: ago(r.created_at), icon: r.icon, tone: (r.tone || r.workspace) as Tone, to: r.link,
        unread: !(r.notification_reads_oneos ?? []).some((x: { user_id: string }) => x.user_id === session?.userId) }))
    : DEMO_NOTES.map(n => ({ ...n, unread: !demoRead }))
  const unread = items.filter(i => i.unread)
  const markAll = async () => {
    if (!live) { setDemoRead(true); return }
    if (!unread.length) return
    const { error } = await supabase.from('notification_reads_oneos').upsert(unread.map(n => ({ notification_id: n.id })), { onConflict: 'user_id,notification_id', ignoreDuplicates: true })
    if (error) toast(errText(error)); else invalidate('notification_reads_oneos')
  }
  const markOne = (n: Note) => { if (live && n.unread) void supabase.from('notification_reads_oneos').upsert({ notification_id: n.id }, { onConflict: 'user_id,notification_id', ignoreDuplicates: true }).then(() => invalidate('notification_reads_oneos')) }
  return (
    <>
      <Hero title="Notifications" sub={unread.length ? `${unread.length} new` : 'All caught up'}><Chip onClick={() => void markAll()}>Mark all read</Chip><Link className="chip" to="/settings#notifications">Settings</Link></Hero>
      {live && !q.loaded ? <Skeleton /> : items.length === 0
        ? <Empty tone="good" icon="bell" title="No notifications" body="Alerts from your businesses show up here — approvals, delays, tickets and more." />
        : <Card>{items.map(n => <div key={n.id} onClick={() => markOne(n)}><Row title={<span style={{ fontWeight: n.unread ? 600 : 400 }}>{n.title}</span>} sub={n.sub} meta={n.meta} icon={n.icon} tone={n.tone} to={n.to} /></div>)}</Card>}
    </>
  )
}
