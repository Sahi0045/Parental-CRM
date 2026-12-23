import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Avatar, CardHead, Chip, Field, PageHead, Stepper, cx } from '../components/ui'
import { useToast } from '../components/overlay'
import { inr, stages } from '../data'
import { useStore, depositOf, balanceDaysOf, parseDates, type StoredLead, type StoredSquad } from '../store'
import './Quote.css'

const tripsFrom = (squads: StoredSquad[]) => [
  ...squads.filter((s) => s.status !== 'Travelled' && s.status !== 'Travelling').map((s) => ({
    id: s.id, label: `${s.name} · ${s.dates}`, short: s.name, dates: s.dates, to: s.to, price: s.price, slug: s.isPublic ? s.slug : undefined as string | undefined,
  })),
  { id: 'custom', label: 'Custom trip', short: 'trip', dates: '', to: '', price: undefined as number | undefined, slug: undefined as string | undefined },
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** Balance due: the set number of days before the trip starts, or that many days from today when the dates are unknown. */
function balanceDate(dates: string, days: number) {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const p = parseDates(dates), m = p ? MONTHS.indexOf(p.month) : -1
  if (p && m >= 0) {
    let start = new Date(today.getFullYear(), m, p.start)
    if (start.getTime() < today.getTime() - 60 * 86400000) start = new Date(today.getFullYear() + 1, m, p.start)
    const due = new Date(start.getTime() - days * 86400000)
    if (due.getTime() > today.getTime()) return isoDay(due)
  }
  return isoDay(new Date(today.getTime() + days * 86400000))
}

/* Add-ons are typed in per quote (e.g. a bonfire night or an extra hotel night) with your own price. */
type AddOn = { id: string; label: string; price: number; per: 'group' | 'person' }

const fmtDate = (iso: string) => {
  if (!iso) return 'to be confirmed'
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Quote() {
  const { id = '' } = useParams()
  const { state } = useStore()
  const lead = state.leads.find((l) => l.id === id)
  if (!lead) {
    if (!state.loaded) return null
    return (
      <section className="card" style={{ maxWidth: 560 }}>
        <h1 className="t-heading">Lead not found</h1>
        <p className="muted">There’s no lead to quote for at this address.</p>
        <Chip variant="primary" icon="back" to="/leads">Back to leads</Chip>
      </section>
    )
  }
  return <QuoteBuilder key={lead.id} lead={lead} />
}

function QuoteBuilder({ lead }: { lead: StoredLead }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { state, actions } = useStore()
  const trips = useMemo(() => tripsFrom(state.squads), [state.squads])
  const first = lead.name.split(' ')[0]
  // Start from the open squad to the lead's destination, else the first open squad, else a custom trip
  const [tripId, setTripId] = useState(() => {
    const want = (lead.destination ?? '').toLowerCase()
    return (want && trips.find((t) => t.to.toLowerCase() === want)?.id) || trips[0].id
  })
  const trip = trips.find((t) => t.id === tripId) ?? trips[trips.length - 1]
  const [dates, setDates] = useState(trip.dates || lead.dates || '')
  const [seats, setSeats] = useState(lead.quote?.seats ?? lead.seats)
  const [orgFree, setOrgFree] = useState(true)
  const [price, setPrice] = useState(lead.quote?.pricePerPerson ?? trip.price ?? 0)
  const [addOns, setAddOns] = useState<AddOn[]>([])
  const [aoLabel, setAoLabel] = useState('')
  const [aoPrice, setAoPrice] = useState('')
  const [aoPer, setAoPer] = useState<AddOn['per']>('person')
  const [deposit, setDeposit] = useState(() => depositOf(state))
  const [balanceDue, setBalanceDue] = useState(() => balanceDate(trip.dates || lead.dates || '', balanceDaysOf(state)))

  const paid = Math.max(orgFree ? seats - 1 : seats, 0)
  const lines = useMemo(() => addOns.map((a) => ({
    ...a, total: a.per === 'group' ? a.price : a.price * seats,
  })), [addOns, seats])
  const addAddOn = () => {
    const label = aoLabel.trim(), p = Math.round(Number(aoPrice.replace(/[^\d.]/g, '')))
    if (!label || !(p > 0)) return
    setAddOns((a) => [...a, { id: crypto.randomUUID(), label, price: p, per: aoPer }])
    setAoLabel(''); setAoPrice('')
  }
  const base = paid * price
  const addTotal = lines.reduce((s, l) => s + l.total, 0)
  const total = base + addTotal
  const depositTotal = paid * deposit
  const balance = Math.max(total - depositTotal, 0)
  // The squad's public page, where the group can see the trip and hold seats
  const link = trip.slug ? `${window.location.origin}/s/${trip.slug}` : ''


  const pickTrip = (v: string) => {
    setTripId(v)
    const t = trips.find((x) => x.id === v)
    if (t && t.dates) { setDates(t.dates); setBalanceDue(balanceDate(t.dates, balanceDaysOf(state))) }
    if (t?.price && !lead.quote) setPrice(t.price)
  }

  const text = [
    `Hi ${first}, here is your quote for the ${trip.short}${dates ? ` (${dates})` : ''}:`,
    '',
    `• ${seats} seats${orgFree ? ', organiser travels free' : ''}`,
    `• ${paid} × ${inr(price)} = ${inr(base)}`,
    ...lines.map((l) => `• ${l.label}${l.per === 'person' ? ` (${seats} × ${inr(l.price)})` : ''} = ${inr(l.total)}`),
    '',
    `Group total: ${inr(total)}`,
    `Deposit: ${inr(deposit)} per person (${inr(depositTotal)}) to lock the seats`,
    `Balance ${inr(balance)} due by ${fmtDate(balanceDue)}`,
    ...(link ? ['', `Trip details and seats: ${link}`] : []),
  ].join('\n')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast('Quote text copied')
    } catch {
      toast('Couldn’t copy. Select the text in the preview instead')
    }
  }

  const sendQuote = () => {
    const quoteAt = stages.indexOf('Quote sent')
    actions.updateLead(lead.id, (l) => ({
      quote: { pricePerPerson: price, seats, total, sentAt: new Date().toISOString() },
      stage: stages.indexOf(l.stage) < quoteAt ? 'Quote sent' : l.stage,
      value: total,
      next: 'Follow up on quote',
    }))
    toast(`Quote sent to ${lead.name} on WhatsApp`)
    navigate(`/leads/${lead.id}`)
  }

  return (
    <>
      <Link to={`/leads/${lead.id}`} className="back-link"><Icon name="back" size={18} /> {lead.name} · {lead.kind}</Link>
      <PageHead
        title={`Quote for ${lead.name}`}
        sub={`${lead.ref ? lead.ref + ' · ' : ''}${lead.seats} seats · build it, check the preview, send it on WhatsApp`}
      />

      <div className="quote-grid">
        <section className="card" aria-label="Quote builder">
          <CardHead title="Build the quote" sub="Every change updates the WhatsApp preview" />
          <div className="quote-form">
            <Field label="Trip or Squad">
              <select className="input" value={tripId} onChange={(e) => pickTrip(e.target.value)}>
                {trips.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </Field>
            <Field label="Dates">
              <input className="input" value={dates} onChange={(e) => setDates(e.target.value)} placeholder="e.g. 24 – 27 Jan" />
            </Field>

            <div className="q-row">
              <Field label="Seats">
                <Stepper value={seats} onChange={setSeats} min={1} max={40} unit="seats" />
              </Field>
              <div className="field">
                <span className="field-label">Organiser travels free</span>
                <button type="button" role="switch" aria-checked={orgFree} className={cx('switch', orgFree && 'on')} onClick={() => setOrgFree((v) => !v)}>
                  <span className="knob" />
                  <span>{orgFree ? 'Yes, 1 free seat' : 'No'}</span>
                </button>
              </div>
            </div>

            <Field label="Price per person" hint={<span className="ember">Draft · cost it before quoting</span>}>
              <div className="money">
                <span>₹</span>
                <input className="input" type="number" min={0} step={1} inputMode="numeric" value={price}
                  onChange={(e) => setPrice(Math.max(0, Number(e.target.value) || 0))} aria-label="Price per person in rupees" />
              </div>
            </Field>

            <div className="field">
              <span className="field-label">Add-ons</span>
              {addOns.length > 0 && (
                <div className="row wrap" style={{ gap: 8 }}>
                  {addOns.map((a) => (
                    <button key={a.id} type="button" className="chip active" title="Remove this add-on" aria-label={`Remove ${a.label}`}
                      onClick={() => setAddOns((x) => x.filter((y) => y.id !== a.id))}>
                      {a.label} · {inr(a.price)}{a.per === 'person' ? '/person' : ''}<Icon name="close" size={14} />
                    </button>
                  ))}
                </div>
              )}
              <div className="q-addon-form">
                <input className="input" value={aoLabel} onChange={(e) => setAoLabel(e.target.value)} placeholder="Add-on, e.g. Bonfire night" aria-label="Add-on name"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addAddOn() } }} />
                <input className="input num" value={aoPrice} inputMode="numeric" onChange={(e) => setAoPrice(e.target.value)} placeholder="₹ price" aria-label="Add-on price in rupees"
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addAddOn() } }} />
                <select className="input" value={aoPer} onChange={(e) => setAoPer(e.target.value as AddOn['per'])} aria-label="Priced per">
                  <option value="person">per person</option>
                  <option value="group">per group</option>
                </select>
                <Chip size="sm" variant="soft" icon="plus" onClick={addAddOn} disabled={!aoLabel.trim() || !aoPrice.trim()}>Add</Chip>
              </div>
            </div>

            <div className="q-row">
              <Field label="Deposit per person">
                <div className="money">
                  <span>₹</span>
                  <input className="input" type="number" min={0} inputMode="numeric" value={deposit}
                    onChange={(e) => setDeposit(Math.max(0, Number(e.target.value) || 0))} aria-label="Deposit per person in rupees" />
                </div>
              </Field>
              <Field label="Balance due">
                <input className="input" type="date" value={balanceDue} onChange={(e) => setBalanceDue(e.target.value)} />
              </Field>
            </div>
          </div>

          <div className="card dark q-total">
            <div className="row between top">
              <div>
                <div className="muted">Group total</div>
                <div className="t-caption muted" style={{ marginTop: 4 }}>
                  {paid} paid seats × {inr(price)}{addTotal ? ` + ${inr(addTotal)} add-ons` : ''}
                </div>
              </div>
              <div className="t-display-sm num">{inr(total)}</div>
            </div>
            <div className="q-split">
              <div><div className="t-caption muted">Deposits</div><div className="num">{inr(depositTotal)}</div></div>
              <div><div className="t-caption muted">Balance</div><div className="num">{inr(balance)}</div></div>
              <div><div className="t-caption muted">Due by</div><div>{fmtDate(balanceDue)}</div></div>
            </div>
          </div>
        </section>

        <div className="stack">
          <section className="card" aria-label="WhatsApp preview">
            <CardHead title="Preview" sub={`What ${first} sees on WhatsApp`} />
            <div className="phone">
              <div className="phone-head">
                <Avatar name={lead.name} size={36} />
                <div className="grow">
                  <div className="t-medium">{lead.name}</div>
                  <div className="t-tiny" style={{ opacity: .8 }}>online</div>
                </div>
                <Icon name="phone" size={18} />
              </div>
              <div className="phone-body">
                <div className="bubble-q">
                  <p className="t-medium">Hi {first}, here is your quote for the {trip.short}{dates ? ` (${dates})` : ''}.</p>
                  <dl className="q-lines">
                    <div><dt>{seats} seats{orgFree ? ' · organiser free' : ''}</dt><dd>{paid} × {inr(price)}</dd></div>
                    <div><dt>Seats subtotal</dt><dd>{inr(base)}</dd></div>
                    {lines.map((l) => (
                      <div key={l.id}><dt>{l.label}{l.per === 'person' ? ` · ${seats} ×` : ''}</dt><dd>{inr(l.total)}</dd></div>
                    ))}
                    <div className="q-sum"><dt>Group total</dt><dd>{inr(total)}</dd></div>
                    <div><dt>Deposit per person</dt><dd>{inr(deposit)}</dd></div>
                    <div><dt>Balance due</dt><dd>{fmtDate(balanceDue)}</dd></div>
                  </dl>
                  {link && <span className="q-link"><Icon name="link" size={16} /> {link.replace(/^https?:\/\//, '')}</span>}
                  <span className="t-tiny q-time">Now ✓✓</span>
                </div>
              </div>
            </div>
          </section>

          <section className="card stack md" aria-label="Quote actions">
            <Chip variant="primary" icon="send" block onClick={sendQuote}>Send quote on WhatsApp</Chip>
            <div className="row" style={{ gap: 8 }}>
              <Chip variant="soft" icon="file" className="grow" onClick={() => window.print()}>Print or save PDF</Chip>
              <Chip variant="soft" icon="copy" className="grow" onClick={copy}>Copy text</Chip>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
