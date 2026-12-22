import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Avatar, Chip, Ticks, cx } from '../components/ui'
import { Icon, type IconName } from '../components/Icon'
import { useToast } from '../components/overlay'
import { useAuth, formatPhone, initials, type Role } from '../auth'
import { autoFocusOk, landingFor, safeNext } from './SignIn'
import './SignIn.css'

const roleCards: { role: Role; icon: IconName; title: string; sub: string }[] = [
  { role: 'advisor', icon: 'mountain', title: 'I’m an advisor', sub: 'Sell Shimla Squads to your people and earn on every seat' },
  { role: 'team', icon: 'grid', title: 'I work at Jetsetterss', sub: 'Leads, squads, advisors and campaigns on the team dashboard' },
]
const niches = ['College groups', 'Office offsites', 'Family trips', 'Pilgrimage', 'Friends and couples'] as const
const emailOk = (e: string) => !e || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)

/* Set-up for a number we haven't seen before: reached only after the WhatsApp code checks out. */
export default function Welcome() {
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const remember = params.get('session') !== '1'
  const { user, verifiedPhone, createAccount, cancel } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [city, setCity] = useState('')
  const [role, setRole] = useState<Role>('advisor')
  const [niche, setNiche] = useState<string>(niches[0])
  const [agree, setAgree] = useState(false)
  const [tried, setTried] = useState(false)

  if (user) return <Navigate to={landingFor(user, next)} replace />
  if (!verifiedPhone) return <Navigate to="/sign-in" replace />

  const errs = {
    name: name.trim().length < 2 ? 'Add your full name' : '',
    email: emailOk(email.trim()) ? '' : 'That email doesn’t look right',
    city: city.trim() ? '' : 'Add the city you work from',
    agree: agree ? '' : 'Please accept to carry on',
  }
  const valid = !Object.values(errs).some(Boolean)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!valid) { document.querySelector<HTMLElement>('.welcome-form [aria-invalid="true"]')?.focus(); return }
    const a = createAccount({ name: name.trim(), email: email.trim(), city: city.trim(), role, ...(role === 'advisor' ? { niche } : {}) }, remember)
    toast(`You’re in, ${a.name.split(' ')[0]}`)
    navigate(landingFor(a, next), { replace: true })
  }
  const show = (k: keyof typeof errs) => (tried && errs[k] ? errs[k] : '')

  return (
    <div className="signin">
      <aside className="signin-brand">
        <Avatar name={name.trim() ? initials(name) : 'j'} size={56} style={{ fontSize: name.trim() ? 20 : 26, fontWeight: 400, background: '#fff', color: 'var(--teal)' }} />
        <div className="signin-brand-copy">
          <h1 className="t-display-sm">{name.trim() ? `Hi ${name.trim().split(' ')[0]}.` : 'Welcome to Jetsetterss.'}</h1>
          <p>Your number {formatPhone(verifiedPhone)} is verified. Tell us a little about you and you’re in.</p>
        </div>
        <div>
          <div className="signin-ticks"><Ticks total={46} filled={23} color="#fff" rest="rgba(255,255,255,.35)" height={24} gap={5} /></div>
          <div className="t-caption" style={{ marginTop: 10 }}>Step 2 of 2 · Your profile</div>
        </div>
      </aside>

      <main className="signin-main">
        <section className="card signin-card" aria-labelledby="welcome-h">
          <h2 className="t-heading" id="welcome-h">Set up your profile</h2>
          <form className="stack welcome-form" style={{ gap: 18, marginTop: 8 }} onSubmit={submit} noValidate>
            <div className="welcome-roles" role="radiogroup" aria-label="How you’ll use Jetsetterss">
              {roleCards.map((r) => (
                <button key={r.role} type="button" role="radio" aria-checked={role === r.role}
                  className={cx('welcome-role', role === r.role && 'on')} onClick={() => setRole(r.role)}>
                  <span className="icon-btn soft sm" aria-hidden="true"><Icon name={r.icon} size={18} /></span>
                  <span className="t-medium">{r.title}</span>
                  <span className="t-caption muted">{r.sub}</span>
                </button>
              ))}
            </div>

            <div className="field">
              <label htmlFor="w-name">Full name</label>
              <input id="w-name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoFocus={autoFocusOk}
                placeholder="e.g. Rhea Malhotra" aria-invalid={!!show('name')} />
              {show('name') && <span className="t-caption ember">{show('name')}</span>}
            </div>
            <div className="field">
              <label htmlFor="w-email">Email <span className="muted">(optional)</span></label>
              <input id="w-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email"
                placeholder="For payout statements and receipts" aria-invalid={!!show('email')} />
              {show('email') && <span className="t-caption ember">{show('email')}</span>}
            </div>
            <div className="field">
              <label htmlFor="w-city">City</label>
              <input id="w-city" className="input" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2"
                placeholder="e.g. Chandigarh" aria-invalid={!!show('city')} />
              {show('city') && <span className="t-caption ember">{show('city')}</span>}
            </div>
            {role === 'advisor' && (
              <div className="field">
                <label id="w-niche">Who you’ll mostly take</label>
                <div className="row wrap" style={{ gap: 8 }} role="radiogroup" aria-labelledby="w-niche">
                  {niches.map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={n === niche} className={cx('chip sm', n === niche ? 'active' : 'soft')} onClick={() => setNiche(n)}>{n}</button>
                  ))}
                </div>
              </div>
            )}

            <label className="signin-check">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} aria-invalid={!!show('agree')} />
              <span>I agree to the Jetsetterss {role === 'advisor' ? 'advisor terms' : 'team policies'} and privacy notice</span>
            </label>
            {show('agree') && <span className="t-caption ember" style={{ marginTop: -10 }}>{show('agree')}</span>}

            <Chip type="submit" variant="primary" icon="check" block>Create my account</Chip>
            <button type="button" className="t-caption muted signin-resend" onClick={() => { cancel(); navigate('/sign-in') }}>Use a different number</button>
          </form>
        </section>
      </main>
    </div>
  )
}
