import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { Chip, cx } from '../components/ui'
import { Icon, type IconName } from '../components/Icon'
import { useToast } from '../components/overlay'
import { useAuth, emailOk, onlyDigits, AuthSplash } from '../auth'
import { AuthBrand, CodeField, PasswordField, autoFocusOk, landingFor, safeNext, useResend } from './SignIn'
import './SignIn.css'

type Kind = 'advisor' | 'team'
const roleCards: { kind: Kind; icon: IconName; title: string; sub: string }[] = [
  { kind: 'advisor', icon: 'mountain', title: 'I’m an advisor', sub: 'Sell Shimla Squads to your people and earn on every seat' },
  { kind: 'team', icon: 'grid', title: 'I work at Jetsetterss', sub: 'Leads, squads, advisors and campaigns on the team dashboard' },
]
const niches = ['College groups', 'Office offsites', 'Family trips', 'Pilgrimage', 'Friends and couples'] as const

/* Create an account. The database decides the role: the first account is the Owner, emails the team
   invited join the team, everyone else starts as an advisor. */
export default function SignUp() {
  const toast = useToast()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const { user, loading, signUp, confirmSignUp, resendSignUpCode } = useAuth()
  const [step, setStep] = useState<'form' | 'code'>('form')
  const [code, setCode] = useState('')
  const again = useResend(() => resendSignUpCode(email))
  // An emailed team invite links here with ?email=…
  const [kind, setKind] = useState<Kind>(params.get('email') ? 'team' : 'advisor')
  const [name, setName] = useState('')
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('+91 ')
  const [city, setCity] = useState('')
  const [niche, setNiche] = useState<string>(niches[0])
  const [agree, setAgree] = useState(false)
  const [remember, setRemember] = useState(true)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (loading) return <AuthSplash />
  if (user) return <Navigate to={landingFor(user, next)} replace />

  const errs = {
    name: name.trim().length < 2 ? 'Add your full name' : '',
    email: emailOk(email) ? '' : kind === 'team' ? 'Use the email your team invited' : 'Add your email',
    password: password.length < 8 ? 'Use at least 8 characters' : '',
    phone: onlyDigits(phone).length === 10 ? '' : 'Add the 10-digit number you use on WhatsApp',
    city: city.trim() ? '' : 'Add the city you work from',
    agree: agree ? '' : 'Please accept to carry on',
  }
  const show = (k: keyof typeof errs) => (tried && errs[k] ? errs[k] : '')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true); setError('')
    if (Object.values(errs).some(Boolean)) { document.querySelector<HTMLElement>('.welcome-form [aria-invalid="true"]')?.focus(); return }
    setBusy(true)
    const err = await signUp({ email, password, name, phone, city, niche: kind === 'advisor' ? niche : undefined }, remember)
    setBusy(false)
    if (err === 'code') { setStep('code'); again.start(); setError(''); return }
    if (err) { setError(err); return }
    toast(`You’re in, ${name.trim().split(' ')[0]}`)
  }

  return (
    <div className="signin">
      <AuthBrand
        title={name.trim() ? `Hi ${name.trim().split(' ')[0]}.` : 'Welcome to Jetsetterss.'}
        sub="Create your account in a minute. Advisors get their own app with leads, squads to share and earnings."
        foot="Create your account"
      />

      <main className="signin-main">
        <section className="card signin-card" aria-labelledby="welcome-h">
          <h2 className="t-heading" id="welcome-h">{step === 'code' ? 'Confirm your email' : 'Create your account'}</h2>
          {step === 'code' ? (
            <form className="stack" style={{ gap: 18, marginTop: 8 }} noValidate onSubmit={async (e) => {
              e.preventDefault()
              if (code.length !== 6) { setError('Enter the 6-digit code from the email'); return }
              setBusy(true); const err = await confirmSignUp(email, code); setBusy(false)
              if (err) { setError(err); return }
              toast(`You’re in, ${name.trim().split(' ')[0]}. A welcome email is on its way`)
            }}>
              <p className="muted" style={{ margin: 0 }}>
                We sent a 6-digit code to <span style={{ color: 'var(--ink)' }}>{email}</span>. Enter it to finish creating your account.
              </p>
              <CodeField value={code} onChange={(v) => { setCode(v); setError('') }} error={error} />
              <Chip type="submit" variant="primary" icon="check" block disabled={busy}>{busy ? 'Checking…' : 'Confirm and continue'}</Chip>
              <button type="button" className="t-caption muted signin-resend" disabled={again.wait > 0}
                onClick={async () => { const e = await again.resend(); toast(e ?? 'New code sent') }}>
                {again.wait > 0 ? `Resend code in ${again.wait}s` : 'Didn’t get it? Resend the code'}
              </button>
              <button type="button" className="t-caption muted signin-resend" onClick={() => { setStep('form'); setCode(''); setError('') }}>Use a different email</button>
            </form>
          ) : (
          <form className="stack welcome-form" style={{ gap: 18, marginTop: 8 }} onSubmit={submit} noValidate>
            <div className="welcome-roles" role="radiogroup" aria-label="How you’ll use Jetsetterss">
              {roleCards.map((r) => (
                <button key={r.kind} type="button" role="radio" aria-checked={kind === r.kind}
                  className={cx('welcome-role', kind === r.kind && 'on')} onClick={() => setKind(r.kind)}>
                  <span className="icon-btn soft sm" aria-hidden="true"><Icon name={r.icon} size={18} /></span>
                  <span className="t-medium">{r.title}</span>
                  <span className="t-caption muted">{r.sub}</span>
                </button>
              ))}
            </div>
            {kind === 'team' && (
              <p className="signup-note" style={{ margin: 0 }}>
                Team access comes with an invite. Sign up with the email your team invited and you’ll get the dashboard straight away; without an invite you’ll start in the advisor app.
              </p>
            )}

            <div className="field">
              <label htmlFor="w-name">Full name</label>
              <input id="w-name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoFocus={autoFocusOk}
                placeholder="e.g. Rhea Malhotra" aria-invalid={!!show('name')} />
              {show('name') && <span className="t-caption ember">{show('name')}</span>}
            </div>
            <div className="field">
              <label htmlFor="w-email">Email</label>
              <input id="w-email" className="input" type="email" inputMode="email" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }}
                autoComplete="email" aria-invalid={!!show('email')} />
              {show('email') && <span className="t-caption ember">{show('email')}</span>}
            </div>
            <PasswordField id="w-pw" label="Password" value={password} onChange={setPassword} autoComplete="new-password" error={show('password')} />
            <div className="field">
              <label htmlFor="w-phone">WhatsApp number</label>
              <input id="w-phone" className="input" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" aria-invalid={!!show('phone')} />
              {show('phone') && <span className="t-caption ember">{show('phone')}</span>}
            </div>
            <div className="field">
              <label htmlFor="w-city">City</label>
              <input id="w-city" className="input" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2"
                placeholder="e.g. Chandigarh" aria-invalid={!!show('city')} />
              {show('city') && <span className="t-caption ember">{show('city')}</span>}
            </div>
            {kind === 'advisor' && (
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
              <span>I agree to the Jetsetterss <a href="/terms" target="_blank" rel="noopener">terms</a> and <a href="/privacy" target="_blank" rel="noopener">privacy notice</a></span>
            </label>
            {show('agree') && <span className="t-caption ember" style={{ marginTop: -10 }}>{show('agree')}</span>}
            <label className="signin-check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              <span>Keep me signed in</span>
            </label>

            {error && <span className="t-caption ember" role="alert">{error}</span>}
            <Chip type="submit" variant="primary" icon="check" block disabled={busy}>{busy ? 'Creating your account…' : 'Create my account'}</Chip>
          </form>
          )}

          <hr className="divider" style={{ margin: '24px 0 18px' }} />
          <p className="muted" style={{ margin: 0 }}>
            Already have an account? <Link to={`/sign-in${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="teal">Sign in</Link>
          </p>
        </section>
      </main>
    </div>
  )
}
