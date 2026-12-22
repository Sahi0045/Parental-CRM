import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Avatar, Chip, Field, InfoRow, Stepper, Tag } from '../components/ui'
import { advisors, inr } from '../data'
import { useStore, depositOf, parseDates } from '../store'
import './PublicSquad.css'

/* Shared links: the advisor's slug points at one squad. */
const slugs: Record<string, string> = { 'meera-rd': 'republic-day-squad' }

function PublicHeader() {
  return (
    <header className="ps-header">
      <Link to="/s/meera-rd" className="row ps-logo" aria-label="Jetsetterss">
        <span className="avatar ink" style={{ width: 44, height: 44, fontSize: 22, fontWeight: 400 }} aria-hidden="true">j</span>
        <span className="ps-wordmark">jetsetterss</span>
      </Link>
      <nav className="ps-nav" aria-label="Site">
        <a href="#included">Trips</a>
        <a href="#top" className="on" aria-current="page">Shimla Squads</a>
        <Link to="/become-an-advisor">Advisors</Link>
        <a href="#host">About</a>
      </nav>
      <div className="ps-header-end">
        <Link to="/sign-in" className="ps-signin">Advisor sign in</Link>
        <a href="#hold" className="chip primary"><Icon name="plus" />Hold my seat</a>
      </div>
    </header>
  )
}

export default function PublicSquad() {
  const { slug = '' } = useParams()
  const { state, actions } = useStore()
  const squad = state.squads.find((s) => s.id === (slugs[slug] ?? slug))
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('+91 ')
  const [people, setPeople] = useState(1)
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({})
  const [held, setHeld] = useState<null | { name: string; people: number }>(null)

  if (!squad) {
    return (
      <div className="ps-page">
        <PublicHeader />
        <section className="card ps-missing">
          <h1 className="t-heading">This link has expired</h1>
          <p className="muted">The squad may be full or the trip has already left. Ask your advisor for a fresh link, or see what's open.</p>
          <Chip variant="primary" to="/s/meera-rd">See the Republic Day Squad</Chip>
        </section>
      </div>
    )
  }

  const host = advisors.find((a) => a.name === squad.host)
  const seatsLeft = Math.max(squad.seats - squad.travellers, 0)
  const price = squad.price ?? (squad.travellers ? Math.round(squad.value / squad.travellers) : 12999)
  const deposit = depositOf(state)
  const when = parseDates(squad.dates)
  const shortDates = when ? `${when.start}–${when.end} ${when.month}` : squad.dates
  const nights = when ? Math.max(when.end - when.start, 1) : null
  const year = !when ? '' : when.month === 'Dec' ? ' 2026' : ' 2027'
  const isRD = squad.id === 'republic-day-squad'
  const firstHost = squad.host.split(' ')[0]

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    if (name.trim().length < 2) errs.name = 'Please add your name'
    if (phone.replace(/\D/g, '').length < 12) errs.phone = 'Add a 10-digit WhatsApp number'
    setErrors(errs)
    if (Object.keys(errs).length) return
    actions.addLead({
      name: name.trim(),
      phone: phone.trim(),
      kind: 'Squad seat',
      seats: people,
      value: people * 12999,
      source: 'Squad page',
      advisor: 'Meera Joshi',
      next: 'Confirm seat hold',
      destination: squad.to,
      dates: squad.dates,
    })
    const seats = Math.min(people, seatsLeft)
    if (seats > 0) actions.holdSeat(squad.id, name.trim(), seats)
    setHeld({ name: name.trim().split(' ')[0], people })
  }

  return (
    <div className="ps-page" id="top">
      <PublicHeader />

      <div className="ps-grid">
        <div className="stack">
          {/* Hero, in the style of the app's share card */}
          <section className="ps-hero">
            <div className="ps-hero-body">
              <span className="tag white ps-seats">{seatsLeft === 0 ? 'Full · join the waitlist' : `${seatsLeft} seat${seatsLeft > 1 ? 's' : ''} left`}</span>
              <h1 className="ps-title">{squad.name}</h1>
              <p className="ps-sub">{squad.to} · {shortDates} · {squad.seats} travellers, private tempo traveller, a host</p>
            </div>
          </section>

          <section className="card" id="included">
            <h2 className="t-title">What's included</h2>
            <p className="t-caption muted" style={{ margin: '4px 0 22px' }}>{nights != null ? `${nights + 1} days, ${nights} nights from ${squad.from}` : `Leaves from ${squad.from}`}</p>
            <div className="ps-included">
              <InfoRow icon="bus" label="Private tempo traveller" sub={`Only your group · leaves ${squad.from}, Kashmere Gate at 22:00`} />
              <InfoRow icon="bed" label={`${squad.to === 'Shimla' ? 'Hotel Rahat Regency' : 'Hand-picked hotel'}${nights != null ? ` · ${nights} nights` : ''}`} sub="Twin-share rooms, breakfast and dinner" />
              <InfoRow icon="user" label={`A named host: ${firstHost}`} sub="Travels with you, start to finish" />
              <InfoRow icon="pin" label={squad.to === 'Shimla' ? `${squad.from} → Chandigarh → Dharampur → ${squad.to}` : `${squad.from} → ${squad.to}`} sub={squad.to === 'Shimla' ? 'Pinjore Gardens stop on the way back' : 'Door-to-door route, stops on request'} />
              <InfoRow icon="calendar" label={`${squad.dates}${year}`} sub={isRD ? 'Republic Day long weekend' : when ? 'Fixed departure' : 'Your host will confirm the dates'} />
              <InfoRow icon="users" label={`Small group of ${squad.seats}`} sub={`${squad.travellers} already going`} />
            </div>
          </section>

          <section className="card ps-host" id="host">
            <Avatar name={squad.host} size={72} />
            <div className="grow">
              <div className="t-caption muted">Hosted by</div>
              <div className="t-title" style={{ margin: '2px 0 4px' }}>{squad.host}</div>
              <div className="t-caption muted">Jetsetterss advisor{host ? ` · ${host.city}` : ''} · {host?.seats ?? 9} seats filled this season</div>
              <p className="ps-host-note">“Heading to Shimla for Republic Day with a small group of {squad.seats}. I'm hosting, ask me anything!”</p>
            </div>
          </section>
        </div>

        <div className="stack ps-side">
          <section className="card">
            <div className="row between top">
              <span className="muted">Price per person</span>
              <Tag tone="ember">Draft</Tag>
            </div>
            <div className="t-display num" style={{ margin: '18px 0 6px' }}>{inr(price)}</div>
            <div className="t-caption muted">per person · draft price, final quote on WhatsApp</div>
            <div className="inner row" style={{ marginTop: 18, gap: 12 }}>
              <Icon name="check" className="teal" />
              <span>The organiser travels free</span>
            </div>
            <div className="t-caption muted" style={{ marginTop: 12 }}>{inr(deposit)} deposit holds your seat · balance by 10 Jan</div>
          </section>

          <section className="card" id="hold">
            {held ? (
              <div className="ps-done" role="status">
                <span className="icon-btn primary" style={{ pointerEvents: 'none' }}><Icon name="check" /></span>
                <h2 className="t-title">Seat held, {held.name}</h2>
                <p className="muted">
                  We're holding {held.people === 1 ? 'your seat' : `${held.people} seats`} for 24 hours.
                  {held.people > seatsLeft && ` Only ${seatsLeft} ${seatsLeft === 1 ? 'is' : 'are'} free right now, so we'll waitlist the rest.`}
                  {' '}{firstHost} will WhatsApp you the deposit link within the hour.
                </p>
                <Chip variant="soft" onClick={() => { setHeld(null); setName(''); setPhone('+91 '); setPeople(1) }}>Hold another seat</Chip>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="stack md">
                <div>
                  <h2 className="t-title">Hold my seat</h2>
                  <div className="t-caption muted" style={{ marginTop: 4 }}>Free for 24 hours, no payment now</div>
                </div>
                <Field label="Full name" hint={errors.name && <span className="ember">{errors.name}</span>}>
                  <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Riya Kapoor" autoComplete="name" aria-invalid={!!errors.name} />
                </Field>
                <Field label="WhatsApp number" hint={errors.phone && <span className="ember">{errors.phone}</span>}>
                  <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" aria-invalid={!!errors.phone} />
                </Field>
                <Field label="People" hint={people > seatsLeft ? `Only ${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left. We'll waitlist the rest.` : undefined}>
                  <Stepper value={people} onChange={setPeople} min={1} max={6} unit={people === 1 ? 'person' : 'people'} />
                </Field>
                <Chip type="submit" variant="primary" icon="plus" block>Hold my seat</Chip>
                <div className="t-caption muted">{firstHost} will message you on WhatsApp within the hour.</div>
              </form>
            )}
          </section>
        </div>
      </div>

      <footer className="ps-footer t-caption muted">
        <span>© 2026 Jetsetterss</span>
        <span>Terms · Privacy · <Link to="/become-an-advisor">Become an advisor</Link></span>
      </footer>
    </div>
  )
}
