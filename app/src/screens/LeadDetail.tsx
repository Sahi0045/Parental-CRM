import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { CardHead, Chip, IconButton, InfoRow, RefStrip, cx } from '../components/ui'
import { useToast } from '../components/overlay'
import { leads as seedLeads, stages, inr, type Stage } from '../data'
import { useStore, type StoredLead } from '../store'
import './LeadDetail.css'

type Msg = { from: 'them' | 'us'; text: string; time: string }
type Activity = { when: string; what: string }
type Detail = {
  source: string
  created: string
  sub: string
  info: { icon: IconName; label: string; sub: string }[]
  lastReply: string
  day: string
  chat: Msg[]
  activity: Activity[]
  next: string
  squad: string
  price: number
}

const kavya: Detail = {
  source: 'Instagram DM',
  created: '18 Dec 2026',
  sub: 'Final-year friends from Chandigarh · 10 seats · wants late January',
  info: [
    { icon: 'users', label: 'Group size', sub: '10 people · organiser travels free' },
    { icon: 'calendar', label: 'Preferred dates', sub: '23–26 Jan or 30 Jan–2 Feb' },
    { icon: 'rupee', label: 'Budget', sub: 'About ₹12,000 per person' },
    { icon: 'pin', label: 'Starting from', sub: 'Chandigarh' },
    { icon: 'mountain', label: 'Wants', sub: 'Snow, Mall Road, a bonfire night' },
    { icon: 'user', label: 'Advisor', sub: 'Meera Joshi · Chandigarh' },
    { icon: 'phone', label: 'Best time to call', sub: 'After 6 pm' },
  ],
  lastReply: 'Last reply 2 hours ago · replies in about 8 minutes',
  day: '18 December',
  chat: [
    { from: 'them', text: 'Hi! Saw your Shimla Squad reel. We’re 10 friends from Chandigarh, final year. Any trips in late Jan?', time: '19:42' },
    { from: 'us', text: 'Hi Kavya! Yes, our Republic Day Squad runs 24–27 Jan, with a private tempo traveller and a host. We can pick you up in Chandigarh on the way.', time: '19:50' },
    { from: 'them', text: 'Nice. What’s the price per person? Our budget is around 12K.', time: 'Yesterday 10:05' },
    { from: 'us', text: 'I’ll send the full itinerary and quote today. The organiser travels free when the group fills 10 seats.', time: '09:15' },
  ],
  activity: [
    { when: '18 Dec · 19:42', what: 'Enquiry from an Instagram DM' },
    { when: '18 Dec · 19:50', what: 'Replied on WhatsApp in 8 min' },
    { when: '19 Dec · 10:05', what: 'Asked about the price' },
  ],
  next: 'Call Kavya, then send the quote',
  squad: 'Republic Day Squad · 4 days, 3 nights',
  price: 12999,
}

const fmtDay = (iso: string) => {
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
const fmtWhen = (iso: string) => {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return 'Today'
  const today = d.toDateString() === new Date().toDateString()
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return `${today ? 'Today' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · ${time}`
}

/* Details for a lead added in the app: built from what was typed into the form, no sample chat. */
function detailForNew(l: StoredLead): Detail {
  const source = l.source.startsWith('Advisor') ? 'Advisor referral' : l.source
  const where = l.destination && l.destination !== 'Not sure yet' ? l.destination : ''
  const created = new Date(l.createdAt)
  return {
    source,
    created: fmtDay(l.createdAt),
    sub: [`${l.kind} group${l.city ? ` from ${l.city}` : ''}`, `${l.seats} seats`, l.dates && `wants ${l.dates}`].filter(Boolean).join(' · '),
    info: [
      { icon: 'users', label: 'Group size', sub: `${l.seats} ${l.seats === 1 ? 'person' : 'people'}${l.seats > 1 ? ' · organiser travels free' : ''}` },
      { icon: 'calendar', label: 'Preferred dates', sub: l.dates || 'Not set yet' },
      { icon: 'rupee', label: 'Budget', sub: `About ${inr(Math.round(l.value / Math.max(l.seats, 1) / 500) * 500)} per person` },
      { icon: 'pin', label: 'Starting from', sub: l.city ?? 'Not set yet' },
      { icon: 'mountain', label: 'Wants', sub: where || 'Not sure yet' },
      { icon: 'user', label: 'Advisor', sub: l.advisor ?? 'Not assigned yet' },
      { icon: 'phone', label: 'WhatsApp', sub: l.phone || 'No number yet' },
    ],
    lastReply: 'No reply yet',
    day: isNaN(created.getTime()) ? 'Today' : created.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }),
    chat: [],
    activity: [{ when: fmtWhen(l.createdAt), what: `Enquiry via ${source}` }],
    next: l.next,
    squad: `${where ? where + ' trip' : 'Republic Day Squad'} · 4 days, 3 nights`,
    price: 12999,
  }
}

/* Details for leads that only have a row in data.ts. */
function detailFor(l: StoredLead): Detail {
  if (l.id === 'kavya-iyer') return kavya
  if (!seedLeads.some((x) => x.id === l.id)) return detailForNew(l)
  const first = l.name.split(' ')[0]
  const source = l.source.startsWith('Advisor') ? 'Advisor referral' : l.source
  return {
    source,
    created: '16 Dec 2026',
    sub: `${l.kind} group${l.city ? ` from ${l.city}` : ''} · ${l.seats} seats`,
    info: [
      { icon: 'users', label: 'Group size', sub: `${l.seats} people · organiser travels free` },
      { icon: 'calendar', label: 'Preferred dates', sub: 'Flexible, January–February' },
      { icon: 'rupee', label: 'Budget', sub: `About ${inr(Math.round(l.value / l.seats / 500) * 500)} per person` },
      { icon: 'pin', label: 'Starting from', sub: l.city ?? 'Delhi' },
      { icon: 'mountain', label: 'Wants', sub: 'Snow and a relaxed itinerary' },
      { icon: 'user', label: 'Advisor', sub: l.advisor ?? 'Not assigned yet' },
      { icon: 'phone', label: 'Best time to call', sub: 'After 6 pm' },
    ],
    lastReply: 'Last reply yesterday · replies in about 1 hour',
    day: '16 December',
    chat: [
      { from: 'them', text: `Hi, we’re a group of ${l.seats} looking at a hill trip. Can you share options?`, time: '18:20' },
      { from: 'us', text: `Hi ${first}! Happy to help. Our Shimla Squads include a private tempo traveller, stays and a host. Sharing details shortly.`, time: '18:34' },
    ],
    activity: [
      { when: '16 Dec · 18:20', what: `Enquiry via ${source}` },
      { when: '16 Dec · 18:34', what: 'Replied on WhatsApp in 14 min' },
    ],
    next: l.next,
    squad: 'Republic Day Squad · 4 days, 3 nights',
    price: 12999,
  }
}

const quick = [
  { label: 'Send itinerary', text: 'Here’s the full Republic Day Squad itinerary: Day 1 Delhi → Shimla, Day 2 Kufri snow point, Day 3 Mall Road and a bonfire night, Day 4 back home.' },
  { label: 'Ask for dates', text: 'Which dates work best for your group: 23–26 Jan or 30 Jan–2 Feb?' },
  { label: 'Deposit link', text: 'You can lock your seats with a ₹9,750 deposit per person here: pay.jetsetterss.in/JS-LD-0412' },
  { label: 'Share reel', text: 'Here’s a short reel from our last Shimla Squad: instagram.com/reel/jetsetterss-shimla' },
]

const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

export default function LeadDetail() {
  const { id = 'kavya-iyer' } = useParams()
  const { state } = useStore()
  const lead = state.leads.find((l) => l.id === id)
  if (!lead) return <LeadNotFound />
  return <LeadView key={lead.id} lead={lead} />
}

function LeadNotFound() {
  return (
    <section className="card" style={{ maxWidth: 560 }}>
      <h1 className="t-heading">Lead not found</h1>
      <p className="muted">This lead may have been merged or removed. Check the pipeline for the latest groups.</p>
      <Chip variant="primary" icon="back" to="/leads">Back to leads</Chip>
    </section>
  )
}

function LeadView({ lead }: { lead: StoredLead }) {
  const d = detailFor(lead)
  const toast = useToast()
  const navigate = useNavigate()
  const { actions } = useStore()
  const first = lead.name.split(' ')[0]
  const stage = lead.stage
  const lost = !!lead.lost
  // The sample conversation, then every message sent from the app (saved on the lead).
  const chat: Msg[] = [
    ...d.chat,
    ...(lead.messages ?? []).map((m): Msg => ({ from: m.from === 'out' ? 'us' : 'them', text: m.text, time: m.time })),
  ]
  // Lines logged while this page is open (stage moves, reopen); the rest is derived from the saved lead.
  const [session, setSession] = useState<Activity[]>([])
  const activity: Activity[] = [
    ...d.activity,
    ...(lead.messages?.length ? [{ when: `Last at ${lead.messages[lead.messages.length - 1].time}`, what: `${lead.messages.length} WhatsApp ${lead.messages.length === 1 ? 'message' : 'messages'} sent` }] : []),
    ...(lead.quote ? [{ when: fmtWhen(lead.quote.sentAt), what: `Quote sent on WhatsApp · ${inr(lead.quote.total)}` }] : []),
    ...session,
    ...(lost && !session.some((a) => a.what === 'Marked as lost') ? [{ when: 'Earlier', what: 'Marked as lost' }] : []),
  ]
  // A new lead, or a stage changed elsewhere (another tab, a reset), makes this page's log stale.
  useEffect(() => { setSession([]) }, [lead.id])
  useEffect(() => {
    setSession((a) => {
      const lastMove = [...a].reverse().find((x) => x.what.startsWith('Moved to '))
      return lastMove && lastMove.what !== `Moved to ${stage}` ? [] : a
    })
  }, [stage])
  const [draft, setDraft] = useState('')
  const [confirmLost, setConfirmLost] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const chatRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = chatRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [chat.length])

  const idx = stages.indexOf(stage)
  const nextStage = stages[idx + 1] as Stage | undefined
  const quoteUrl = `/leads/${lead.id}/quote`
  const price = lead.quote?.pricePerPerson ?? d.price
  const seats = lead.quote?.seats ?? lead.seats
  const paid = Math.max(seats - 1, 1)
  const total = lead.quote?.total ?? paid * price
  const seed = seedLeads.find((l) => l.id === lead.id)
  const nextStep = seed && lead.next === seed.next ? d.next : lead.next

  const log = (what: string) => setSession((a) => [...a, { when: `Today · ${now()}`, what }])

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
    setConfirmLost(false)
    actions.updateLead(lead.id, { lost: true })
    log('Marked as lost')
    toast(`${lead.name} marked as lost`)
  }

  return (
    <>
      <RefStrip
        items={[
          { label: 'Lead reference', value: lead.ref },
          { label: 'Source', value: d.source },
          { label: 'Created on', value: d.created },
        ]}
        person={{ name: lead.advisor ?? 'Unassigned', sub: 'Assigned advisor' }}
      />

      <div className="page-head on-canvas">
        <div>
          <h1 className="t-heading">{lead.name} · {lead.kind}{lost && <span className="tag ember" style={{ marginLeft: 12, verticalAlign: 'middle' }}>Lost</span>}</h1>
          <p className="muted">{d.sub}</p>
        </div>
        <div className="actions">
          {lost ? (
            <Chip onClick={() => { actions.updateLead(lead.id, { lost: false }); log('Reopened'); toast(`${lead.name} reopened`) }}>Reopen lead</Chip>
          ) : (
            <Chip onClick={() => setConfirmLost(true)}>Mark as lost</Chip>
          )}
          {nextStage && !lost && <Chip variant="active" onClick={() => goTo(nextStage)}>Move to {nextStage}</Chip>}
          <Chip variant="primary" icon="plus" to={quoteUrl}>Send quote</Chip>
        </div>
      </div>

      {confirmLost && (
        <div className="card lost-confirm" role="alertdialog" aria-labelledby="lost-title">
          <div className="grow">
            <div id="lost-title" className="t-medium">Mark {lead.name} as lost?</div>
            <div className="t-caption muted">The lead leaves the pipeline. You can reopen it later from here.</div>
          </div>
          <Chip variant="soft" onClick={() => setConfirmLost(false)}>Keep lead</Chip>
          <button type="button" className="chip lost-btn" onClick={markLost}>Yes, mark as lost</button>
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
            {d.info.map((r) => <InfoRow key={r.label} icon={r.icon} label={r.label} sub={r.sub} />)}
          </div>
        </section>

        <section className="card chat-card" aria-label="WhatsApp conversation">
          <CardHead
            title="WhatsApp"
            sub={d.lastReply}
            right={<IconButton icon="phone" label={`Call ${first}`} variant="soft" onClick={() => toast(`Calling ${lead.name}…`)} />}
            onArrow={() => toast('Opened the chat in WhatsApp')}
          />
          <div className="chat-scroll" ref={chatRef} aria-live="polite">
            <div className="t-caption muted chat-day">{d.day}</div>
            {chat.map((m, i) => (
              <div key={i} className={cx('bubble', m.from === 'us' ? 'out' : 'in')}>
                <p>{m.text}</p>
                <span className="t-tiny bubble-time">{m.time}</span>
              </div>
            ))}
          </div>
          <div className="row wrap" style={{ gap: 8, marginTop: 16 }}>
            {quick.map((q) => (
              <Chip key={q.label} variant="soft" onClick={() => insert(q.text.replace('JS-LD-0412', lead.ref))}>{q.label}</Chip>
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
          <section className="card">
            <CardHead title="Quote draft" sub={d.squad} to={quoteUrl} />
            <div className="stack md" style={{ marginTop: 18 }}>
              <div className="row between">
                <div><div>Seats</div><div className="t-caption muted">Organiser travels free</div></div>
                <span className="num">{seats}</span>
              </div>
              <div className="row between">
                <div><div>Price per person</div><div className="t-caption ember">Draft · cost it before quoting</div></div>
                <span className="num">{inr(price)}</span>
              </div>
              <div className="row between">
                <div>Paid seats</div>
                <span className="num">{paid} × {inr(price)}</span>
              </div>
              <hr className="divider" />
              <div className="row between" style={{ alignItems: 'flex-end' }}>
                <span className="muted">Group total</span>
                <span className="t-heading num">{inr(total)}</span>
              </div>
              <Chip variant="primary" icon="plus" block onClick={() => navigate(quoteUrl)}>Send quote on WhatsApp</Chip>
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
              {!lost && (
                <li className="next">
                  <span className="tl-dot" />
                  <div className="t-caption muted">Today · 10:30</div>
                  <Link to={quoteUrl} className="teal t-medium">{nextStep}</Link>
                </li>
              )}
            </ol>
          </section>
        </div>
      </div>
    </>
  )
}
