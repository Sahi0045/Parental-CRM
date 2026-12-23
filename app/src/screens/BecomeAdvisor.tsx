import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { ArrowButton, Avatar, ChoiceGroup, Chip, Ticks, cx } from '../components/ui'
import { useToast } from '../components/overlay'
import { supabase, errText } from '../supabase'
import './BecomeAdvisor.css'

/* Programme terms shown on this public page (the defaults in Settings). */
const BONUS = '₹1,000'
const SHARE = '70–80%'

const reach = ['10–30', '30–100', '100+'] as const
type Reach = (typeof reach)[number]

const steps: { n: string; icon: IconName; dark?: boolean; title: string; body: string; filled: number }[] = [
  { n: '01', icon: 'share', title: 'Join and get your link', body: 'A personal booking link and WhatsApp templates, ready the same day.', filled: 5 },
  { n: '02', icon: 'academy', title: 'Finish the Academy', body: 'Four short modules: selling a squad, follow-ups, quoting, Instagram.', filled: 9 },
  { n: '03', icon: 'rupee', dark: true, title: 'Fill seats, get paid', body: `${SHARE} of the margin after each trip, plus a ${BONUS} seat bonus for every seat you fill.`, filled: 13 },
]

const suits = ['College seniors', 'Office admins', 'Travel creators', 'Temple and community groups', 'Wedding planners', 'Retired teachers', 'Anyone with a big WhatsApp group']

const digits = (s: string) => s.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')

type Errors = Partial<Record<'name' | 'phone' | 'city', string>>

function JoinForm() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('+91 ')
  const [city, setCity] = useState('')
  const [insta, setInsta] = useState('')
  const [size, setSize] = useState<Reach>('30–100')
  const [errors, setErrors] = useState<Errors>({})
  const [done, setDone] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')

  const validate = (): Errors => {
    const e: Errors = {}
    if (name.trim().length < 2) e.name = 'Please add your full name'
    if (digits(phone).length !== 10) e.phone = 'Enter a 10-digit WhatsApp number'
    if (!city.trim()) e.city = 'Which city are you in?'
    return e
  }

  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    if (busy) return
    const e = validate()
    setErrors(e)
    setFailed('')
    if (Object.keys(e).length) {
      document.getElementById(`join-${Object.keys(e)[0]}`)?.focus()
      return
    }
    setBusy(true)
    const { error } = await supabase.rpc('apply_as_advisor', {
      p_name: name.trim(), p_phone: phone.trim(), p_city: city.trim(), p_people: size, p_instagram: insta.trim(),
    })
    setBusy(false)
    if (error) { setFailed(errText(error)); return }
    setDone(name.trim().split(/\s+/)[0])
  }

  if (done) {
    return (
      <div className="join-done" role="status">
        <span className="icon-btn primary" aria-hidden="true"><Icon name="check" /></span>
        <h2 className="t-title">Thanks {done}, we’ll message you on WhatsApp within a day</h2>
        <p className="muted" style={{ margin: 0 }}>
          Keep an eye on {phone.trim()}. Your personal booking link and the first Academy module come in the same message.
        </p>
        <div className="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
          <Chip variant="primary" icon="arrow-up-right" to="/get-app">Get the Android app</Chip>
          <Chip variant="soft" to="/sign-in">Sign in on the web</Chip>
          <Chip variant="soft" onClick={() => { setDone(null); setName(''); setPhone('+91 '); setCity(''); setInsta('') }}>Apply for someone else</Chip>
        </div>
      </div>
    )
  }

  const err = (k: keyof Errors) => errors[k] && <span className="t-caption ember" id={`join-${k}-err`}>{errors[k]}</span>

  return (
    <form className="join-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="join-name">Full name</label>
        <input id="join-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name"
          autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? 'join-name-err' : undefined} />
        {err('name')}
      </div>
      <div className="field">
        <label htmlFor="join-phone">WhatsApp number</label>
        <input id="join-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel"
          autoComplete="tel" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'join-phone-err' : undefined} />
        {err('phone')}
      </div>
      <div className="field">
        <label htmlFor="join-city">City</label>
        <input id="join-city" className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Jaipur"
          autoComplete="address-level2" aria-invalid={!!errors.city} aria-describedby={errors.city ? 'join-city-err' : undefined} />
        {err('city')}
      </div>
      <div className="field">
        <label htmlFor="join-insta">Instagram handle (optional)</label>
        <input id="join-insta" className="input" value={insta} onChange={(e) => setInsta(e.target.value)} placeholder="@yourhandle" />
      </div>
      <div className="field">
        <label>How many people could you bring in a year?</label>
        <ChoiceGroup options={reach} value={size} onChange={setSize} label="How many people could you bring in a year?" />
      </div>
      {failed && <p className="t-caption ember" role="alert" style={{ margin: 0 }}>We couldn’t send your application: {failed}</p>}
      <Chip type="submit" variant="primary" icon="plus" block disabled={busy}>{busy ? 'Sending' : 'Apply now'}</Chip>
      <p className="t-caption muted" style={{ margin: 0 }}>We’ll message you on WhatsApp within a day.</p>
    </form>
  )
}

export default function BecomeAdvisor() {
  const toast = useToast()
  const { hash } = useLocation()
  const formRef = useRef<HTMLElement>(null)
  const howRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])

  const toForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setTimeout(() => document.getElementById('join-name')?.focus({ preventScroll: true }), 400)
  }
  const toHow = () => howRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="ba-page">
      <header className="ba-nav">
        <Link to="/become-an-advisor" className="ba-logo" aria-label="Jetsetterss home">
          <Avatar name="j" size={44} ink style={{ fontSize: 22, fontWeight: 400 }} />
          <span>jetsetterss</span>
        </Link>
        <nav className="ba-links" aria-label="Site">
          <Link to="/become-an-advisor" className="chip soft" aria-current="page">Advisors</Link>
          <button type="button" className="chip ghost" onClick={toHow}>How it works</button>
          <Link to="/get-app" className="chip ghost">Android app</Link>
        </nav>
        <div className="row ba-nav-end">
          <Link to="/sign-in" className="chip ghost ba-signin"><span className="long">Advisor sign in</span><span className="short">Sign in</span></Link>
          <Chip variant="primary" icon="plus" onClick={toForm}>Become an advisor</Chip>
        </div>
      </header>

      <main>
        <section className="ba-hero">
          <div className="ba-hero-copy">
            <span className="ba-pill">Jetsetterss Advisors · free to join</span>
            <h1 className="ba-h1">Turn your love of travel into income.</h1>
            <p className="muted ba-lede">
              Sell group trips to the hills, pilgrimages and family getaways to the people you already know. Free to join.
              You keep {SHARE} of the margin, plus a {BONUS} seat bonus for every seat you fill.
            </p>
            <ul className="ba-stats">
              <li><span className="t-heading num">{SHARE}</span><span className="t-caption muted">of the margin on every trip</span></li>
              <li><span className="t-heading num">{BONUS}</span><span className="t-caption muted">seat bonus for every seat</span></li>
              <li><span className="t-heading num">₹0</span><span className="t-caption muted">to join, ever</span></li>
            </ul>
          </div>

          <section className="card ba-join" ref={formRef} id="join" aria-labelledby="join-h">
            <div className="row between top">
              <div>
                <h2 className="t-title" id="join-h">Join free</h2>
                <div className="t-caption muted" style={{ marginTop: 4 }}>Takes about 2 minutes</div>
              </div>
              <ArrowButton onClick={toHow} label="How it works" />
            </div>
            <JoinForm />
          </section>
        </section>

        <section className="ba-how" id="how-it-works" ref={howRef} aria-labelledby="how-h">
          <h2 className="t-heading" id="how-h">How it works</h2>
          <p className="muted" style={{ margin: '6px 0 0' }}>Three steps from sign-up to your first payout</p>
          <ol className="ba-steps">
            {steps.map((s) => (
              <li key={s.n} className="card ba-step">
                <div className="row between top">
                  <span className="ba-step-n num">{s.n}</span>
                  <span className={cx('icon-btn', s.dark ? 'active' : 'soft')} aria-hidden="true"><Icon name={s.icon} /></span>
                </div>
                <div className="ba-step-ticks"><Ticks total={13} filled={s.filled} height={16} gap={22} rest="#d9d9d9" /></div>
                <h3 className="t-title">{s.title}</h3>
                <p className="muted" style={{ margin: 0 }}>{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="ba-bottom">
          <div className="card dark ba-bonus">
            <span className="t-caption" style={{ color: 'rgba(255,255,255,.85)' }}>Example: you fill one squad of 10 seats in a month</span>
            <div className="row wrap" style={{ alignItems: 'baseline', gap: 14, margin: '16px 0 18px' }}>
              <span className="t-display num">10 × {BONUS}</span>
              <span className="ba-bonus-unit">seat bonus</span>
            </div>
            <div className="ba-bonus-ticks"><Ticks total={58} filled={10} color="#fff" rest="rgba(255,255,255,.3)" height={22} gap={8.6} /></div>
            <p className="t-caption" style={{ margin: '16px 0 0', color: 'rgba(255,255,255,.85)' }}>
              That is ₹10,000 in seat bonus, plus {SHARE} of the trip margin. Example only: your share depends on the trip and its final price.
            </p>
          </div>

          <div className="card ba-suits">
            <h2 className="t-title">Who it suits</h2>
            <ul className="ba-suit-list">
              {suits.map((s) => <li key={s} className="chip soft">{s}</li>)}
            </ul>
          </div>
        </section>
      </main>

      <footer className="ba-foot t-caption muted">
        <span>© 2026 Jetsetterss</span>
        <span>
          <button type="button" onClick={() => toast('Terms are on their way')}>Terms</button> ·{' '}
          <button type="button" onClick={() => toast('Privacy policy is on its way')}>Privacy</button> ·{' '}
          <button type="button" onClick={toHow}>Advisor FAQ</button> ·{' '}
          <Link to="/get-app">Android app</Link>
        </span>
      </footer>
    </div>
  )
}
