import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Avatar, Chip, Field, InfoRow, Stepper, Tag } from '../components/ui'
import { inr } from '../data'
import { parseDates } from '../store'
import { supabase, errText } from '../supabase'
import './PublicSquad.css'

/* What get_public_squad returns: only what is safe to show anyone with the link. */
type PublicSquadData = {
  id: string; slug: string; name: string; from: string; to: string; dates: string; seats: number; taken: number
  price: number | null; status: string; transport: string | null; stay: string | null; host: string | null; hostCity: string | null
}
type HoldResult = { held: number; waitlisted: number; seatsLeft: number }

function PublicHeader({ slug }: { slug: string }) {
  return (
    <header className="ps-header">
      <Link to={slug ? `/s/${slug}` : '/become-an-advisor'} className="row ps-logo" aria-label="Jetsetterss">
        <span className="avatar ink" style={{ width: 44, height: 44, fontSize: 22, fontWeight: 400 }} aria-hidden="true">j</span>
        <span className="ps-wordmark">jetsetterss</span>
      </Link>
      <nav className="ps-nav" aria-label="Site">
        <a href="#included">Trip</a>
        <a href="#top" className="on" aria-current="page">Squads</a>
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
  const [squad, setSquad] = useState<PublicSquadData | null | undefined>(undefined)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('+91 ')
  const [people, setPeople] = useState(1)
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)
  const [held, setHeld] = useState<null | ({ name: string } & HoldResult)>(null)

  useEffect(() => {
    let live = true
    setSquad(undefined)
    supabase.rpc('get_public_squad', { p_slug: slug }).then(({ data, error }) => {
      if (!live) return
      setSquad(error || !data ? null : (data as unknown as PublicSquadData))
    })
    return () => { live = false }
  }, [slug])

  if (squad === undefined) {
    return (
      <div className="ps-page">
        <PublicHeader slug={slug} />
        <section className="card ps-missing" aria-busy="true">
          <p className="muted">Loading the trip…</p>
        </section>
      </div>
    )
  }

  if (!squad) {
    return (
      <div className="ps-page">
        <PublicHeader slug="" />
        <section className="card ps-missing">
          <h1 className="t-heading">This link has expired</h1>
          <p className="muted">The squad may be full or the trip has already left. Ask your advisor for a fresh link.</p>
          <Chip variant="primary" to="/become-an-advisor">About Jetsetterss advisors</Chip>
        </section>
      </div>
    )
  }

  const seatsLeft = Math.max(squad.seats - squad.taken, 0)
  const when = parseDates(squad.dates)
  const shortDates = when ? `${when.start}–${when.end} ${when.month}` : squad.dates
  const nights = when && when.end > when.start ? when.end - when.start : null
  const firstHost = squad.host ? squad.host.split(' ')[0] : ''
  const who = firstHost || 'Your host'

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    if (name.trim().length < 2) errs.name = 'Please add your name'
    if (phone.replace(/\D/g, '').length < 10) errs.phone = 'Add a 10-digit WhatsApp number'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    const { data, error } = await supabase.rpc('hold_seat', { p_slug: squad.slug, p_name: name.trim(), p_phone: phone.trim(), p_people: people })
    setBusy(false)
    if (error || !data) { setErrors({ form: errText(error) }); return }
    const r = data as unknown as HoldResult
    setHeld({ name: name.trim().split(' ')[0], ...r })
    setSquad((s) => (s ? { ...s, taken: s.taken + r.held } : s))
  }

  const tripBits = [squad.to, shortDates, `${squad.seats} travellers`, squad.transport?.toLowerCase(), squad.host ? 'a host' : ''].filter(Boolean)

  return (
    <div className="ps-page" id="top">
      <PublicHeader slug={squad.slug} />

      <div className="ps-grid">
        <div className="stack">
          {/* Hero, in the style of the app's share card */}
          <section className="ps-hero">
            <div className="ps-hero-body">
              <span className="tag white ps-seats">{seatsLeft === 0 ? 'Full · join the waitlist' : `${seatsLeft} seat${seatsLeft > 1 ? 's' : ''} left`}</span>
              <h1 className="ps-title">{squad.name}</h1>
              <p className="ps-sub">{tripBits.join(' · ')}</p>
            </div>
          </section>

          <section className="card" id="included">
            <h2 className="t-title">What's included</h2>
            <p className="t-caption muted" style={{ margin: '4px 0 22px' }}>{nights != null ? `${nights + 1} days, ${nights} nights from ${squad.from}` : `Leaves from ${squad.from}`}</p>
            <div className="ps-included">
              {squad.transport && <InfoRow icon="bus" label={squad.transport} sub={`Only your group · leaves from ${squad.from}`} />}
              {squad.stay && <InfoRow icon="bed" label={`${squad.stay}${nights != null ? ` · ${nights} nights` : ''}`} sub="Your host will share the room details" />}
              {squad.host && <InfoRow icon="user" label={`A named host: ${firstHost}`} sub="Travels with you, start to finish" />}
              <InfoRow icon="pin" label={`${squad.from} → ${squad.to}`} sub="Your host will share the full route" />
              <InfoRow icon="calendar" label={squad.dates} sub={when ? 'Fixed departure' : 'Your host will confirm the dates'} />
              <InfoRow icon="users" label={`Small group of ${squad.seats}`} sub={squad.taken ? `${squad.taken} already going` : 'Be the first to join'} />
            </div>
          </section>

          {squad.host && (
            <section className="card ps-host" id="host">
              <Avatar name={squad.host} size={72} />
              <div className="grow">
                <div className="t-caption muted">Hosted by</div>
                <div className="t-title" style={{ margin: '2px 0 4px' }}>{squad.host}</div>
                <div className="t-caption muted">Jetsetterss host{squad.hostCity ? ` · ${squad.hostCity}` : ''}</div>
              </div>
            </section>
          )}
        </div>

        <div className="stack ps-side">
          {squad.price != null && squad.price > 0 && (
            <section className="card">
              <div className="row between top">
                <span className="muted">Price per person</span>
                <Tag tone="ember">Draft</Tag>
              </div>
              <div className="t-display num" style={{ margin: '18px 0 6px' }}>{inr(squad.price)}</div>
              <div className="t-caption muted">per person · draft price, final quote on WhatsApp</div>
              <div className="t-caption muted" style={{ marginTop: 12 }}>A small deposit holds your seat.</div>
            </section>
          )}

          <section className="card" id="hold">
            {held ? (
              <div className="ps-done" role="status">
                <span className="icon-btn primary" style={{ pointerEvents: 'none' }}><Icon name="check" /></span>
                <h2 className="t-title">{held.held > 0 ? `Seat held, ${held.name}` : `You're on the waitlist, ${held.name}`}</h2>
                <p className="muted">
                  {held.held > 0 && `We're holding ${held.held === 1 ? 'your seat' : `${held.held} seats`} for 24 hours.`}
                  {held.waitlisted > 0 && ` ${held.waitlisted === 1 ? 'One person is' : `${held.waitlisted} people are`} on the waitlist, and we'll tell you if a seat opens.`}
                  {' '}{who} will WhatsApp you within the hour.
                </p>
                <Chip variant="soft" onClick={() => { setHeld(null); setName(''); setPhone('+91 '); setPeople(1) }}>Hold another seat</Chip>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="stack md">
                <div>
                  <h2 className="t-title">{seatsLeft === 0 ? 'Join the waitlist' : 'Hold my seat'}</h2>
                  <div className="t-caption muted" style={{ marginTop: 4 }}>Free for 24 hours, no payment now</div>
                </div>
                <Field label="Full name" hint={errors.name && <span className="ember">{errors.name}</span>}>
                  <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" aria-invalid={!!errors.name} />
                </Field>
                <Field label="WhatsApp number" hint={errors.phone && <span className="ember">{errors.phone}</span>}>
                  <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" aria-invalid={!!errors.phone} />
                </Field>
                <Field label="People" hint={people > seatsLeft ? (seatsLeft ? `Only ${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left. We'll waitlist the rest.` : `The squad is full. We'll waitlist you.`) : undefined}>
                  <Stepper value={people} onChange={setPeople} min={1} max={6} unit={people === 1 ? 'person' : 'people'} />
                </Field>
                {errors.form && <div className="t-caption ember" role="alert">{errors.form}</div>}
                <Chip type="submit" variant="primary" icon="plus" block disabled={busy}>{busy ? 'Holding…' : seatsLeft === 0 ? 'Join the waitlist' : 'Hold my seat'}</Chip>
                <div className="t-caption muted">{who} will message you on WhatsApp within the hour.</div>
              </form>
            )}
          </section>
        </div>
      </div>

      <footer className="ps-footer t-caption muted">
        <span>© {new Date().getFullYear()} Jetsetterss</span>
        <span><Link to="/terms">Terms</Link> · <Link to="/privacy">Privacy</Link> · <Link to="/become-an-advisor">Become an advisor</Link></span>
      </footer>
    </div>
  )
}
