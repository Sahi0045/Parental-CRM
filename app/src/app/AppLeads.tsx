import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Icon } from '../components/Icon'
import { Avatar, Chip, EmptyState, Field, IconButton, Stepper, Tag } from '../components/ui'
import { useToast } from '../components/overlay'
import { inr, stages, type Stage } from '../data'
import { useStore, type StoredLead } from '../store'
import { PhoneShell, firstName as first, squadLink, squadsToShare } from './PhoneShell'
import { useAuth } from '../auth'

const isToday = (iso: string) => {
  const d = new Date(iso), n = new Date()
  return !isNaN(d.getTime()) && d.toDateString() === n.toDateString()
}
/* Due today: added today, or the next step says today. */
const dueToday = (l: StoredLead) => isToday(l.createdAt) || /\btoday\b/i.test(l.next)
const digits = (phone?: string) => (phone ?? '').replace(/[^\d]/g, '')

const segments = ['Today', 'All', 'Quoted'] as const
type Segment = (typeof segments)[number]

function nextStage(s: Stage): Stage | null {
  const i = stages.indexOf(s)
  return i < stages.length - 1 ? stages[i + 1] : null
}

export default function AppLeads() {
  const toast = useToast()
  const { state, actions } = useStore()
  const { user } = useAuth()
  const [seg, setSeg] = useState<Segment>('Today')
  const [openId, setOpenId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  const list = useMemo(
    () => state.leads.filter((l) => l.advisorId === user?.id && !l.lost).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.leads, user?.id],
  )
  const shown = list.filter((l) => (seg === 'Today' ? dueToday(l) : seg === 'Quoted' ? l.stage === 'Quote sent' : true))
  const squad = squadsToShare(state, user?.id).all[0]

  const reply = (l: StoredLead, text: string, note: string) => {
    actions.sendMessage(l.id, text)
    toast(note)
  }
  const advance = (l: StoredLead) => {
    const n = nextStage(l.stage)
    if (!n) return
    actions.moveLead(l.id, n)
    toast(`${first(l.name)} moved to ${n}`)
  }
  const add = (name: string, people: number, phone: string) => {
    if (!user) return
    const lead = actions.addLead({
      name, seats: people, phone: phone.trim() || undefined, advisorId: user.id, advisor: user.name,
      city: user.city || undefined, value: 0, next: 'Call today',
    })
    setSeg((s) => (s === 'Quoted' ? 'Today' : s))
    setOpenId(lead.id)
    setAdding(false)
    toast(`${first(name)} added to your leads`)
  }

  return (
    <PhoneShell
      overlay={<>
        {!adding && list.length > 0 && <Chip variant="primary" icon="plus" className="fab" onClick={() => setAdding(true)}>Add a lead</Chip>}
        {adding && <AddLeadSheet onClose={() => setAdding(false)} onAdd={add} />}
      </>}
    >
      <header className="app-head">
        <div>
          <div className="t-caption muted">
            {state.loaded ? `${list.length} ${list.length === 1 ? 'lead' : 'leads'} · ${list.filter(dueToday).length} today` : 'Loading your leads'}
          </div>
          <h1 className="t-heading">My leads</h1>
        </div>
      </header>

      <div className="seg" role="tablist" aria-label="Filter leads">
        {segments.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={s === seg} className={'chip' + (s === seg ? ' active' : '')} onClick={() => setSeg(s)}>{s}</button>
        ))}
      </div>

      {state.loaded && list.length === 0 && (
        <div className="app-card">
          <EmptyState icon="user" title="No leads yet"
            sub="People who enquire through you show here, with their messages and next step. Add one you have spoken to, or share a squad."
            action={<Chip variant="primary" icon="plus" onClick={() => setAdding(true)}>Add a lead</Chip>} />
        </div>
      )}
      {list.length > 0 && shown.length === 0 && (
        <div className="app-card t-caption muted" style={{ textAlign: 'center' }}>
          {seg === 'Today' ? 'Nothing due today. New leads and calls set for today show here.' : 'No quotes sent yet. Leads you have quoted show here.'}
        </div>
      )}

      {shown.map((l) => {
        const open = l.id === openId
        const n = nextStage(l.stage)
        const tel = digits(l.phone)
        return (
          <article key={l.id} className={'app-lead-card' + (open ? ' open' : '')}>
            <div className="row" style={{ gap: 10 }}>
              <button type="button" className="lead-main" aria-expanded={open} onClick={() => setOpenId(open ? null : l.id)}>
                <Avatar name={l.name} size={42} />
                <div className="grow">
                  <div className="t-medium ellipsis">{l.name}</div>
                  <div className="t-caption muted ellipsis">{l.kind} · {l.seats} {l.seats === 1 ? 'person' : 'people'}</div>
                  <div className="t-caption ellipsis" style={{ marginTop: 2 }}>
                    <span className="teal">{l.next}</span>
                    {l.value > 0 && <span className="muted"> · {inr(l.value)}</span>}
                  </div>
                </div>
              </button>
              {tel && <a className="round-link" href={`tel:${l.phone!.replace(/[^\d+]/g, '')}`} aria-label={`Call ${l.name}`} title={`Call ${l.name}`}><Icon name="phone" size={20} /></a>}
              <a className="round-link soft" href={`https://wa.me/${tel}?text=${encodeURIComponent(`Hi ${first(l.name)}`)}`} target="_blank" rel="noopener noreferrer"
                aria-label={`WhatsApp ${l.name}`} title={`WhatsApp ${l.name}`}><Icon name="message" size={20} /></a>
            </div>

            {open && (
              <div className="stack md">
                <div className="row between">
                  <Tag>{l.stage}</Tag>
                  <span className="t-caption muted">{l.source}</span>
                </div>
                <div className="thread" aria-label={`Messages with ${l.name}`}>
                  {l.messages.length === 0 && <div className="t-caption muted">No messages yet. Say hello on WhatsApp.</div>}
                  {l.messages.map((m, i) => (
                    <div key={m.id ?? i} className={'app-bubble ' + m.from}>{m.text}<time>{m.time}</time></div>
                  ))}
                </div>
                <div className="row wrap" style={{ gap: 8 }}>
                  {squad && (
                    <Chip size="sm" variant="soft" icon="file"
                      onClick={() => reply(l, `Here’s the ${squad.name} page with dates and price: ${squadLink(squad)}`, `${squad.name} sent to ${first(l.name)}`)}>
                      Send squad page
                    </Chip>
                  )}
                  <Chip size="sm" variant="soft" icon="message"
                    onClick={() => reply(l, `Hi ${first(l.name)}, which dates work for you, and how many of you are travelling?`, `Question sent to ${first(l.name)}`)}>
                    Ask dates
                  </Chip>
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
          <input ref={nameRef} className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" autoComplete="off" />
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
