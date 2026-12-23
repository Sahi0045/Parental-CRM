import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { CardHead, Chip, EmptyState, IconButton, InfoRow, RefStrip, cx } from '../components/ui'
import { useToast } from '../components/overlay'
import { stages, inr, type Stage } from '../data'
import { useStore, depositOf, type State, type StoredLead, type StoredSquad } from '../store'
import './LeadDetail.css'
import { LinkedTasks } from './Tasks'
import { useAuth } from '../auth'
import './Tasks.css'

type Msg = { from: 'them' | 'us'; text: string; time: string }
type Activity = { at: string; when: string; what: string }

const fmtDay = (iso: string) => {
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
const fmtWhen = (iso: string) => {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const today = d.toDateString() === new Date().toDateString()
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return `${today ? 'Today' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · ${time}`
}
const digits = (phone?: string) => (phone ?? '').replace(/\D/g, '')

/** The squad a lead would most likely join: an open squad to the lead's destination, else the first open squad. */
function defaultSquadFor(state: State, lead: StoredLead): StoredSquad | undefined {
  const open = state.squads.filter((q) => q.status !== 'Travelled' && q.status !== 'Travelling')
  const want = (lead.destination ?? '').toLowerCase()
  return (want && open.find((q) => q.to.toLowerCase() === want)) || open.find((q) => q.price) || open[0]
}

export default function LeadDetail() {
  const { id = '' } = useParams()
  const { state } = useStore()
  const lead = state.leads.find((l) => l.id === id)
  if (!lead) return state.loaded ? <LeadNotFound /> : null
  return <LeadView key={lead.id} lead={lead} />
}

/* Local "yyyy-mm-ddThh:mm" for a datetime-local input. */
const localInput = (d: Date) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16) }
const at = (days: number, h: number, m = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, m, 0, 0); return d }
const nextMonday = () => { const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); d.setHours(10, 0, 0, 0); return d }
const fmtRem = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/* Who works this lead. Changing it emails the new person (assignment email). */
function AssignCard({ lead }: { lead: StoredLead }) {
  const { state, actions } = useStore()
  const { user } = useAuth()
  const toast = useToast()
  const team = state.people.filter((p) => p.role === 'team'), advisors = state.people.filter((p) => p.role === 'advisor')
  const change = (id: string) => {
    const p = state.people.find((x) => x.id === id)
    actions.updateLead(lead.id, { advisorId: p?.id, advisor: p?.name })
    toast(!p ? 'Lead unassigned' : p.id === user?.id ? `${lead.name} is now with you` : `${lead.name} is now with ${p.name}. They’ll get an email`)
  }
  return (
    <section className="card" aria-labelledby="as-h">
      <h2 className="t-title" id="as-h">Assigned to</h2>
      <div className="t-caption muted" style={{ margin: '4px 0 12px' }}>Whoever has this lead gets the reminders and follow-up emails</div>
      <select className="input" value={lead.advisorId ?? ''} onChange={(e) => change(e.target.value)} aria-label="Assigned to">
        <option value="">Nobody yet</option>
        {team.length > 0 && <optgroup label="Team">{team.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>}
        {advisors.length > 0 && <optgroup label="Advisors">{advisors.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>}
      </select>
    </section>
  )
}

/* Follow-up reminder: at the chosen time the assigned person gets an email (and an in-app notification). */
function ReminderCard({ lead }: { lead: StoredLead }) {
  const { state, actions } = useStore()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [when, setWhen] = useState(lead.followUpAt ? localInput(new Date(lead.followUpAt)) : localInput(at(1, 10)))
  const [note, setNote] = useState(lead.followUpNote ?? '')
  const who = state.people.find((p) => p.id === lead.advisorId)?.name ?? 'you'
  const save = (d: Date) => {
    if (d.getTime() < Date.now() - 60000) { toast('Pick a time in the future'); return }
    actions.updateLead(lead.id, { followUpAt: d.toISOString(), followUpNote: note.trim() || undefined })
    setEditing(false)
    toast(`Reminder set for ${fmtRem(d.toISOString())}`)
  }
  const clear = () => { actions.updateLead(lead.id, { followUpAt: undefined, followUpNote: undefined }); setEditing(false); toast('Reminder removed') }
  const due = lead.followUpAt && !lead.remindedAt
  const quick: [string, () => Date][] = [['Later today', () => at(0, Math.min(new Date().getHours() + 3, 21))], ['Tomorrow 10:00', () => at(1, 10)], ['In 3 days', () => at(3, 10)], ['Next Monday', nextMonday]]
  return (
    <section className="card" aria-labelledby="rem-h">
      <div className="row between top" style={{ gap: 12 }}>
        <div>
          <h2 className="t-title" id="rem-h">Reminder</h2>
          <div className="t-caption muted" style={{ marginTop: 4 }}>
            {due ? `${fmtRem(lead.followUpAt!)} · emails ${who}` : lead.remindedAt ? `Sent ${fmtRem(lead.remindedAt)}` : 'Get an email when it’s time to follow up'}
          </div>
        </div>
        {!editing && <Chip size="sm" variant={due ? 'soft' : 'primary'} icon="calendar" onClick={() => setEditing(true)}>{due ? 'Change' : 'Set'}</Chip>}
      </div>
      {due && !editing && lead.followUpNote && <p className="muted" style={{ margin: '12px 0 0' }}>{lead.followUpNote}</p>}
      {editing && (
        <div className="stack" style={{ gap: 12, marginTop: 14 }}>
          <div className="row wrap" style={{ gap: 8 }}>
            {quick.map(([label, d]) => <Chip key={label} size="sm" variant="soft" onClick={() => save(d())}>{label}</Chip>)}
          </div>
          <input className="input" type="datetime-local" value={when} min={localInput(new Date())} onChange={(e) => setWhen(e.target.value)} aria-label="Reminder date and time" />
          <input className="input" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Note for the reminder (optional)" aria-label="Reminder note" />
          <div className="row wrap" style={{ gap: 8 }}>
            <Chip size="sm" variant="primary" onClick={() => when && save(new Date(when))}>Save reminder</Chip>
            {lead.followUpAt && <Chip size="sm" onClick={clear}>Remove</Chip>}
            <Chip size="sm" onClick={() => setEditing(false)}>Cancel</Chip>
          </div>
        </div>
      )}
    </section>
  )
}

function LeadNotFound() {
  return (
    <section className="card" style={{ maxWidth: 560 }}>
      <h1 className="t-heading">Lead not found</h1>
      <p className="muted">This lead may have been removed. Check the pipeline for the latest groups.</p>
      <Chip variant="primary" icon="back" to="/leads">Back to leads</Chip>
    </section>
  )
}

function LeadView({ lead }: { lead: StoredLead }) {
  const toast = useToast()
  const navigate = useNavigate()
  const { state, actions } = useStore()
  const first = lead.name.split(' ')[0]
  const stage = lead.stage
  const lost = !!lead.lost
  const squad = defaultSquadFor(state, lead)
  const advisor = state.people.find((p) => p.id === lead.advisorId) ?? state.people.find((p) => p.name === lead.advisor)
  const source = lead.source.startsWith('Advisor') ? 'Advisor referral' : lead.source
  const where = lead.destination && lead.destination !== 'Not sure yet' ? lead.destination : ''

  const sub = [
    `${lead.groupType || lead.kind} group${lead.city ? ` from ${lead.city}` : ''}`,
    `${lead.seats} seats`,
    where && `to ${where}`,
    lead.dates && `wants ${lead.dates}`,
  ].filter(Boolean).join(' · ')

  const info: { icon: IconName; label: string; sub: string }[] = [
    { icon: 'users', label: 'Group size', sub: `${lead.seats} ${lead.seats === 1 ? 'person' : 'people'}` },
    { icon: 'user', label: 'Group type', sub: lead.groupType || lead.kind },
    { icon: 'calendar', label: 'Preferred dates', sub: lead.dates || 'Not set yet' },
    { icon: 'pin', label: 'Starting from', sub: lead.city || 'Not set yet' },
    { icon: 'mountain', label: 'Destination', sub: lead.destination || 'Not set yet' },
    { icon: 'star', label: 'Wants', sub: lead.wants || 'Nothing noted yet' },
    { icon: 'user', label: 'Advisor', sub: advisor ? `${advisor.name}${advisor.city ? ` · ${advisor.city}` : ''}` : lead.advisor || 'Not assigned yet' },
    { icon: 'phone', label: 'WhatsApp', sub: lead.phone || 'No number yet' },
    { icon: 'rupee', label: 'Lead value', sub: lead.value ? inr(lead.value) : 'No value yet' },
    { icon: 'message', label: 'Source', sub: `${source} · added ${fmtDay(lead.createdAt)}` },
  ]

  const messages = lead.messages ?? []
  const chat: Msg[] = messages.map((m) => ({ from: m.from === 'out' ? 'us' : 'them', text: m.text, time: m.time }))
  const lastIn = [...messages].reverse().find((m) => m.from === 'in')
  const lastReply = lastIn ? `Last reply ${lastIn.time}` : messages.length ? 'No reply yet' : 'No messages yet'
  const chatDay = messages[0]?.at ? new Date(messages[0].at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : ''

  // Stage moves made on this page (they are not stored as history); everything else comes from the saved lead.
  const [session, setSession] = useState<Activity[]>([])
  const activity: Activity[] = [
    { at: lead.createdAt, when: fmtWhen(lead.createdAt), what: `Enquiry via ${source}` },
    ...messages.slice(-5).map((m) => ({ at: m.at ?? '', when: m.at ? fmtWhen(m.at) : m.time, what: m.from === 'out' ? 'Message sent on WhatsApp' : `${first} replied on WhatsApp` })),
    ...(lead.quote ? [{ at: lead.quote.sentAt, when: fmtWhen(lead.quote.sentAt), what: `Quote sent on WhatsApp · ${inr(lead.quote.total)}` }] : []),
    ...session,
  ].sort((a, b) => a.at.localeCompare(b.at))
  if (lost && !session.some((a) => a.what === 'Marked as lost')) activity.push({ at: '', when: 'Earlier', what: 'Marked as lost' })
  useEffect(() => {
    setSession((a) => {
      const lastMove = [...a].reverse().find((x) => x.what.startsWith('Moved to '))
      return lastMove && lastMove.what !== `Moved to ${stage}` ? [] : a
    })
  }, [stage])
  const [draft, setDraft] = useState('')
  const [confirm, setConfirm] = useState<'lost' | 'delete' | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const chatRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = chatRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [chat.length])

  const idx = stages.indexOf(stage)
  const nextStage = stages[idx + 1] as Stage | undefined
  const quoteUrl = `/leads/${lead.id}/quote`
  const price = lead.quote?.pricePerPerson ?? squad?.price ?? 0
  const seats = lead.quote?.seats ?? lead.seats
  const paid = Math.max(seats - 1, 1)
  const total = lead.quote?.total ?? paid * price
  const deposit = depositOf(state)

  const quick = [
    squad && { label: 'Send itinerary', text: `Here are the details for the ${squad.name}: ${squad.from} to ${squad.to}, ${squad.dates}${squad.transport ? `, ${squad.transport}` : ''}${squad.stay ? `, staying at ${squad.stay}` : ''}.` },
    { label: 'Ask for dates', text: squad && squad.dates ? `Do the ${squad.dates} dates work for your group?` : 'Which dates work best for your group?' },
    { label: 'Deposit', text: `You can lock your seats with a ${inr(deposit)} deposit per person. Your reference is ${lead.ref || 'on its way'}.` },
    squad?.isPublic && { label: 'Share squad page', text: `Here is the squad page with everything in one place: ${window.location.origin}/s/${squad.slug}` },
  ].filter(Boolean) as { label: string; text: string }[]

  const log = (what: string) => { const at = new Date().toISOString(); setSession((a) => [...a, { at, when: fmtWhen(at), what }]) }

  const goTo = (s: Stage) => {
    if (s === stage || lost) return
    actions.moveLead(lead.id, s)
    log(`Moved to ${s}`)
    toast(`Moved ${lead.name} to ${s}`)
  }

  const send = (e?: FormEvent) => {
    e?.preventDefault()
    const text = draft.trim()
    if (!text) { inputRef.current?.focus(); return }
    actions.sendMessage(lead.id, text)
    setDraft('')
    inputRef.current?.focus()
  }

  const insert = (text: string) => {
    setDraft((cur) => (cur.trim() ? cur.trimEnd() + ' ' + text : text))
    inputRef.current?.focus()
  }

  const markLost = () => {
    setConfirm(null)
    actions.updateLead(lead.id, { lost: true })
    log('Marked as lost')
    toast(`${lead.name} marked as lost`)
  }

  const remove = () => {
    setConfirm(null)
    actions.deleteLead(lead.id)
    toast(`${lead.name} deleted`)
    navigate('/leads')
  }

  const call = () => { if (lead.phone) window.location.href = `tel:${lead.phone}`; else toast('Add a phone number to call this lead') }
  const openWhatsApp = () => {
    const n = digits(lead.phone)
    if (n) window.open(`https://wa.me/${n.length === 10 ? '91' + n : n}`, '_blank', 'noopener')
    else toast('Add a phone number to open WhatsApp')
  }

  return (
    <>
      <RefStrip
        items={[
          { label: 'Lead reference', value: lead.ref || '…' },
          { label: 'Source', value: source },
          { label: 'Created on', value: fmtDay(lead.createdAt) },
        ]}
        person={{ name: advisor?.name ?? lead.advisor ?? 'Unassigned', sub: 'Assigned advisor' }}
      />

      <div className="page-head on-canvas">
        <div>
          <h1 className="t-heading">{lead.name} · {lead.kind}{lost && <span className="tag ember" style={{ marginLeft: 12, verticalAlign: 'middle' }}>Lost</span>}</h1>
          <p className="muted">{sub}</p>
        </div>
        <div className="actions">
          <Chip onClick={() => setConfirm('delete')}>Delete</Chip>
          {lost ? (
            <Chip onClick={() => { actions.updateLead(lead.id, { lost: false }); log('Reopened'); toast(`${lead.name} reopened`) }}>Reopen lead</Chip>
          ) : (
            <Chip onClick={() => setConfirm('lost')}>Mark as lost</Chip>
          )}
          {nextStage && !lost && <Chip variant="active" onClick={() => goTo(nextStage)}>Move to {nextStage}</Chip>}
          <Chip variant="primary" icon="plus" to={quoteUrl}>Send quote</Chip>
        </div>
      </div>

      {confirm === 'lost' && (
        <div className="card lost-confirm" role="alertdialog" aria-labelledby="lost-title">
          <div className="grow">
            <div id="lost-title" className="t-medium">Mark {lead.name} as lost?</div>
            <div className="t-caption muted">The lead leaves the pipeline. You can reopen it later from here.</div>
          </div>
          <Chip variant="soft" onClick={() => setConfirm(null)}>Keep lead</Chip>
          <button type="button" className="chip lost-btn" onClick={markLost}>Yes, mark as lost</button>
        </div>
      )}
      {confirm === 'delete' && (
        <div className="card lost-confirm" role="alertdialog" aria-labelledby="delete-title">
          <div className="grow">
            <div id="delete-title" className="t-medium">Delete {lead.name}?</div>
            <div className="t-caption muted">The lead and its messages are removed for everyone. This cannot be undone.</div>
          </div>
          <Chip variant="soft" onClick={() => setConfirm(null)}>Keep lead</Chip>
          <button type="button" className="chip lost-btn" onClick={remove}>Yes, delete lead</button>
        </div>
      )}

      <nav className="card stage-bar" aria-label="Lead stage">
        {stages.map((s, i) => (
          <div key={s} className={cx('stage-step', i < idx && 'done', i === idx && 'current')}>
            <button type="button" className="stage-btn" aria-current={i === idx ? 'step' : undefined} onClick={() => goTo(s)} disabled={lost}>
              <span className="stage-ring">{i < idx && <Icon name="check" size={12} strokeWidth={2.4} />}</span>
              <span>{s}</span>
            </button>
            {i < stages.length - 1 && <span className="stage-line" />}
          </div>
        ))}
      </nav>

      <div className="lead-grid">
        <section className="card info-card" aria-label="Lead details">
          <div className="stack" style={{ gap: 18 }}>
            {info.map((r) => <InfoRow key={r.label} icon={r.icon} label={r.label} sub={r.sub} />)}
          </div>
        </section>

        <section className="card chat-card" aria-label="WhatsApp conversation">
          <CardHead
            title="WhatsApp"
            sub={lastReply}
            right={<IconButton icon="phone" label={`Call ${first}`} variant="soft" onClick={call} />}
            onArrow={openWhatsApp}
          />
          <div className="chat-scroll" ref={chatRef} aria-live="polite">
            {chat.length ? (
              <>
                {chatDay && <div className="t-caption muted chat-day">{chatDay}</div>}
                {chat.map((m, i) => (
                  <div key={i} className={cx('bubble', m.from === 'us' ? 'out' : 'in')}>
                    <p>{m.text}</p>
                    <span className="t-tiny bubble-time">{m.time}</span>
                  </div>
                ))}
              </>
            ) : (
              <EmptyState compact icon="message" title="No messages yet" sub={`Messages you send ${first} from here will show in this chat.`} />
            )}
          </div>
          <div className="row wrap" style={{ gap: 8, marginTop: 16 }}>
            {quick.map((q) => (
              <Chip key={q.label} variant="soft" onClick={() => insert(q.text)}>{q.label}</Chip>
            ))}
          </div>
          <form className="chat-input" onSubmit={send}>
            <input
              ref={inputRef}
              className="input"
              placeholder="Type a WhatsApp message…"
              aria-label="WhatsApp message"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button type="submit" className="icon-btn primary sm chat-send" aria-label="Send message" title="Send message">
              <Icon name="share" size={18} />
            </button>
          </form>
        </section>

        <div className="stack">
          <AssignCard lead={lead} />
          <ReminderCard lead={lead} />
          <LinkedTasks leadId={lead.id} assigneeId={lead.advisorId} />
          <section className="card">
            <CardHead title={lead.quote ? 'Quote sent' : 'Quote draft'} sub={squad ? `${squad.name} · ${squad.dates}` : 'No open squad yet'} to={quoteUrl} />
            <div className="stack md" style={{ marginTop: 18 }}>
              <div className="row between">
                <div><div>Seats</div><div className="t-caption muted">Organiser travels free</div></div>
                <span className="num">{seats}</span>
              </div>
              <div className="row between">
                <div>
                  <div>Price per person</div>
                  <div className={cx('t-caption', lead.quote ? 'muted' : 'ember')}>
                    {lead.quote ? `Sent ${fmtDay(lead.quote.sentAt)}` : squad?.price ? 'Squad price · check it before quoting' : 'Set a price in the quote'}
                  </div>
                </div>
                <span className="num">{price ? inr(price) : '–'}</span>
              </div>
              <div className="row between">
                <div>Paid seats</div>
                <span className="num">{paid} × {price ? inr(price) : '–'}</span>
              </div>
              <hr className="divider" />
              <div className="row between" style={{ alignItems: 'flex-end' }}>
                <span className="muted">Group total</span>
                <span className="t-heading num">{total ? inr(total) : '–'}</span>
              </div>
              <Chip variant="primary" icon="plus" block onClick={() => navigate(quoteUrl)}>{lead.quote ? 'Send a new quote' : 'Send quote on WhatsApp'}</Chip>
            </div>
          </section>

          <section className="card grow">
            <h2 className="t-title">Activity</h2>
            <ol className="timeline">
              {activity.map((a, i) => (
                <li key={i}>
                  <span className="tl-dot" />
                  <div className="t-caption muted">{a.when}</div>
                  <div>{a.what}</div>
                </li>
              ))}
              {!lost && lead.next && (
                <li className="next">
                  <span className="tl-dot" />
                  <div className="t-caption muted">Next step</div>
                  <Link to={quoteUrl} className="teal t-medium">{lead.next}</Link>
                </li>
              )}
            </ol>
          </section>
        </div>
      </div>
    </>
  )
}
