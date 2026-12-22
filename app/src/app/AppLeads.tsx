import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Icon } from '../components/Icon'
import { Avatar, Chip, Field, IconButton, Stepper, Tag } from '../components/ui'
import { useToast } from '../components/overlay'
import { inr, leads as allLeads, stages, type Stage } from '../data'
import { PhoneShell } from './PhoneShell'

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
}

const first = (name: string) => name.split(' ')[0]

function starterThread(name: string, kind: string): Msg[] {
  return [
    { from: 'in', text: `Hi! Saw your Shimla post. Planning a ${kind.toLowerCase()}, can you share details?`, time: '9:12' },
    { from: 'out', text: `Hi ${first(name)}! Happy to help. How many of you, and which dates?`, time: '9:20' },
  ]
}

const meeraLeads = allLeads.filter((l) => l.advisor === 'Meera Joshi')
const seed: AppLead[] = [
  ...meeraLeads.map((l) => ({
    id: l.id, name: l.name, kind: l.kind, people: l.seats, next: l.next, value: l.value, stage: l.stage,
    today: /10:30|today/i.test(l.next), thread: starterThread(l.name, l.kind),
  })),
  {
    id: 'tara-joshi', name: 'Tara Joshi', kind: 'Republic Day Squad', people: 1, next: 'Deposit due · 12:00', value: 12999,
    stage: 'Quote sent', today: true,
    thread: [
      { from: 'out', text: 'Hi Tara, your seat on the Republic Day Squad is held till today.', time: 'Yesterday' },
      { from: 'in', text: 'Thanks! Will pay the deposit by noon.', time: '8:45' },
    ],
  },
]
// Today first: Kavya, Tara, Simran, then the rest.
const order = ['kavya-iyer', 'tara-joshi', 'simran-gill']
seed.sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99))

const segments = ['Today', 'All', 'Quoted'] as const
type Segment = (typeof segments)[number]

function nextStage(s: Stage): Stage | null {
  const i = stages.indexOf(s)
  return i < stages.length - 1 ? stages[i + 1] : null
}

export default function AppLeads() {
  const toast = useToast()
  const [list, setList] = useState<AppLead[]>(seed)
  const [seg, setSeg] = useState<Segment>('Today')
  const [openId, setOpenId] = useState<string | null>('kavya-iyer')
  const [adding, setAdding] = useState(false)

  const shown = list.filter((l) => (seg === 'Today' ? l.today : seg === 'Quoted' ? l.stage === 'Quote sent' : true))

  const update = (id: string, fn: (l: AppLead) => AppLead) => setList((ls) => ls.map((l) => (l.id === id ? fn(l) : l)))

  const reply = (l: AppLead, text: string, note: string) => {
    update(l.id, (x) => ({ ...x, thread: [...x.thread, { from: 'out', text, time: 'Now' }] }))
    toast(note)
  }
  const advance = (l: AppLead) => {
    const n = nextStage(l.stage)
    if (!n) return
    update(l.id, (x) => ({ ...x, stage: n }))
    toast(`${first(l.name)} moved to ${n}`)
  }
  const add = (name: string, people: number) => {
    const id = 'new-' + Date.now()
    setList((ls) => [{ id, name, kind: 'New enquiry', people, next: 'Call today', value: 0, stage: 'New enquiry', today: true, thread: [] }, ...ls])
    setSeg((s) => (s === 'Quoted' ? 'Today' : s))
    setOpenId(id)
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
                {n && <Chip variant="active" block onClick={() => advance(l)}>Move to {n}</Chip>}
              </div>
            )}
          </article>
        )
      })}
    </PhoneShell>
  )
}

function AddLeadSheet({ onClose, onAdd }: { onClose: () => void; onAdd: (name: string, people: number) => void }) {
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
    onAdd(name.trim(), people)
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
