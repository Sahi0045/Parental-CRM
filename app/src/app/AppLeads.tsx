import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Icon } from '../components/Icon'
import { Avatar, Chip, Field, IconButton, Stepper, Tag } from '../components/ui'
import { useToast } from '../components/overlay'
import { inr, leads as seedLeads, stages, type Stage } from '../data'
import { useStore, type StoredLead } from '../store'
import { PhoneShell } from './PhoneShell'
import { useAdvisorName, useAuth } from '../auth'

type Msg = { from: 'in' | 'out'; text: string; time: string }
type AppLead = {
  id: string
  name: string
  kind: string
  people: number
  next: string
  value: number
  stage: Stage
  today: boolean
  thread: Msg[]
  local?: boolean
}

const first = (name: string) => name.split(' ')[0]
const seedIds = new Set(seedLeads.map((l) => l.id))

function starterThread(name: string, kind: string): Msg[] {
  return [
    { from: 'in', text: `Hi! Saw your Shimla post. Planning a ${kind.toLowerCase()}, can you share details?`, time: '9:12' },
    { from: 'out', text: `Hi ${first(name)}! Happy to help. How many of you, and which dates?`, time: '9:20' },
  ]
}

const isToday = (iso: string) => {
  const d = new Date(iso), n = new Date()
  return !isNaN(d.getTime()) && d.toDateString() === n.toDateString()
}

/* A saved lead as the phone app shows it: the sample chat for seed leads, then everything sent since. */
function fromStore(l: StoredLead): AppLead {
  const seeded = seedIds.has(l.id)
  return {
    id: l.id, name: l.name, kind: l.kind, people: l.seats, next: l.next, value: l.value, stage: l.stage,
    today: /10:30|today/i.test(l.next) || (!seeded && isToday(l.createdAt)),
    thread: [...(seeded ? starterThread(l.name, l.kind) : []), ...(l.messages ?? [])],
  }
}

/* Tara isn't a pipeline lead: she's a traveller on Meera's Republic Day Squad whose deposit is due.
   Her card is built from the saved squad roster, and her chat is saved alongside the other app data. */
const SQUAD = 'republic-day-squad', TARA = 'Tara Joshi', THREAD_KEY = 'thread:tara-joshi'
const taraStarter: Msg[] = [
  { from: 'out', text: 'Hi Tara, your seat on the Republic Day Squad is held till today.', time: 'Yesterday' },
  { from: 'in', text: 'Thanks! Will pay the deposit by noon.', time: '8:45' },
]
// Today first: Kavya, Tara, Simran, then the rest. Leads added since the sample data sit on top, newest first.
const order = ['kavya-iyer', 'tara-joshi', 'simran-gill']
const rank = (l: AppLead) => (seedIds.has(l.id) || l.local ? order.indexOf(l.id) + 1 || 99 : 0)

const segments = ['Today', 'All', 'Quoted'] as const
type Segment = (typeof segments)[number]

function nextStage(s: Stage): Stage | null {
  const i = stages.indexOf(s)
  return i < stages.length - 1 ? stages[i + 1] : null
}

export default function AppLeads() {
  const toast = useToast()
  const { state, actions } = useStore()
  const ME = useAdvisorName()
  const { user } = useAuth()
  const [seg, setSeg] = useState<Segment>('Today')
  const [openId, setOpenId] = useState<string | null>(ME === 'Meera Joshi' ? 'kavya-iyer' : null)
  const [adding, setAdding] = useState(false)

  const taraThread = (state.settings[THREAD_KEY] as Msg[] | undefined) ?? []
  const traveller = state.squads.find((q) => q.id === SQUAD)?.roster?.find((t) => t.name === TARA)
  const tara: AppLead | null = traveller && ME === 'Meera Joshi' ? {
    id: 'tara-joshi', name: TARA, kind: 'Republic Day Squad', people: 1, value: 12999, local: true,
    stage: traveller.paid ? 'Deposit paid' : 'Quote sent',
    next: traveller.paid ? 'Deposit received' : traveller.linkSentAt ? 'Deposit link sent · 12:00' : 'Deposit due · 12:00',
    today: !traveller.paid,
    thread: [...taraStarter, ...taraThread],
  } : null

  const list = useMemo(() => {
    const mine = state.leads.filter((l) => l.advisor === ME && !l.lost).map(fromStore)
    return [...mine, ...(tara ? [tara] : [])].sort((a, b) => rank(a) - rank(b))
  }, [state.leads, tara, ME])

  const shown = list.filter((l) => (seg === 'Today' ? l.today : seg === 'Quoted' ? l.stage === 'Quote sent' : true))

  const reply = (l: AppLead, text: string, note: string) => {
    if (l.local) actions.saveSettings({ [THREAD_KEY]: [...taraThread, { from: 'out', text, time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) }] })
    else actions.sendMessage(l.id, text)
    toast(note)
  }
  const advance = (l: AppLead) => {
    const n = nextStage(l.stage)
    if (!n) return
    if (l.local) { actions.markDepositPaid(SQUAD, TARA); toast(`${first(l.name)}'s deposit marked paid`); return }
    actions.moveLead(l.id, n)
    toast(`${first(l.name)} moved to ${n}`)
  }
  const add = (name: string, people: number, phone: string) => {
    const lead = actions.addLead({
      name, seats: people, phone: phone.trim() || undefined, advisor: ME, city: user?.city || 'Chandigarh',
      value: people * 12999, next: 'Call today',
    })
    setSeg((s) => (s === 'Quoted' ? 'Today' : s))
    setOpenId(lead.id)
    setAdding(false)
    toast(`${first(name)} added to your leads`)
  }

  return (
    <PhoneShell
      overlay={<>
        {!adding && <Chip variant="primary" icon="plus" className="fab" onClick={() => setAdding(true)}>Add a lead</Chip>}
        {adding && <AddLeadSheet onClose={() => setAdding(false)} onAdd={add} />}
      </>}
    >
      <header className="app-head">
        <div>
          <div className="t-caption muted">{list.length} leads · {list.filter((l) => l.today).length} today</div>
          <h1 className="t-heading">My leads</h1>
        </div>
      </header>

      <div className="seg" role="tablist" aria-label="Filter leads">
        {segments.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={s === seg} className={'chip' + (s === seg ? ' active' : '')} onClick={() => setSeg(s)}>{s}</button>
        ))}
      </div>

      {shown.length === 0 && <div className="app-card t-caption muted" style={{ textAlign: 'center' }}>No leads here yet.</div>}

      {shown.map((l) => {
        const open = l.id === openId
        const n = nextStage(l.stage)
        return (
          <article key={l.id} className={'app-lead-card' + (open ? ' open' : '')}>
            <div className="row" style={{ gap: 10 }}>
              <button type="button" className="lead-main" aria-expanded={open} onClick={() => setOpenId(open ? null : l.id)}>
                <Avatar name={l.name} size={42} />
                <div className="grow">
                  <div className="t-medium ellipsis">{l.name}</div>
                  <div className="t-caption muted ellipsis">{l.kind} · {l.people} {l.people === 1 ? 'person' : 'people'}</div>
                  <div className="t-caption ellipsis" style={{ marginTop: 2 }}>
                    <span className="teal">{l.next}</span>
                    {l.value > 0 && <span className="muted"> · {inr(l.value)}</span>}
                  </div>
                </div>
              </button>
              <a className="round-link" href="tel:+910000000000" aria-label={`Call ${l.name}`} title={`Call ${l.name}`}><Icon name="phone" size={20} /></a>
              <a className="round-link soft" href={`https://wa.me/?text=${encodeURIComponent(`Hi ${first(l.name)}!`)}`} target="_blank" rel="noopener noreferrer"
                aria-label={`WhatsApp ${l.name}`} title={`WhatsApp ${l.name}`}><Icon name="message" size={20} /></a>
            </div>

            {open && (
              <div className="stack md">
                <div className="row between">
                  <Tag>{l.stage}</Tag>
                  <span className="t-caption muted">WhatsApp</span>
                </div>
                <div className="thread" aria-label={`Messages with ${l.name}`}>
                  {l.thread.length === 0 && <div className="t-caption muted">No messages yet. Say hello on WhatsApp.</div>}
                  {l.thread.map((m, i) => (
                    <div key={i} className={'app-bubble ' + m.from}>{m.text}<time>{m.time}</time></div>
                  ))}
                </div>
                <div className="row wrap" style={{ gap: 8 }}>
                  <Chip size="sm" variant="soft" icon="file" onClick={() => reply(l, 'Here’s the Republic Day Squad itinerary: jetsetterss.com/s/meera-rd', `Itinerary sent to ${first(l.name)}`)}>Send itinerary</Chip>
                  <Chip size="sm" variant="soft" icon="rupee" onClick={() => reply(l, 'Here’s your deposit link to hold your seat.', `Deposit link sent to ${first(l.name)}`)}>Deposit link</Chip>
                </div>
                {l.local
                  ? l.stage !== 'Deposit paid' && <Chip variant="active" block onClick={() => advance(l)}>Mark deposit paid</Chip>
                  : n && <Chip variant="active" block onClick={() => advance(l)}>Move to {n}</Chip>}
              </div>
            )}
          </article>
        )
      })}
    </PhoneShell>
  )
}

function AddLeadSheet({ onClose, onAdd }: { onClose: () => void; onAdd: (name: string, people: number, phone: string) => void }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [people, setPeople] = useState(2)
  const [tried, setTried] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    nameRef.current?.focus()
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!name.trim()) { nameRef.current?.focus(); return }
    onAdd(name.trim(), people, phone)
  }

  return (
    <div className="sheet-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-label="Add a lead" onSubmit={submit}>
        <span className="grabber" aria-hidden="true" />
        <div className="row between">
          <h2 className="t-title">Add a lead</h2>
          <IconButton icon="close" label="Close" variant="soft" size="sm" onClick={onClose} />
        </div>
        <Field label="Name" hint={tried && !name.trim() ? <span className="ember">Add a name to save this lead</span> : undefined}>
          <input ref={nameRef} className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rhea Malhotra" autoComplete="off" />
        </Field>
        <Field label="WhatsApp number">
          <input className="input" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98xxx xxxxx" autoComplete="off" />
        </Field>
        <Field label="People">
          <Stepper value={people} onChange={setPeople} max={40} />
        </Field>
        <Chip type="submit" variant="primary" block>Save lead</Chip>
      </form>
    </div>
  )
}
