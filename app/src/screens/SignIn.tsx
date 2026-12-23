import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Avatar, Chip, Ticks } from '../components/ui'
import { useToast } from '../components/overlay'
import { isNative } from '../native'
import { useAuth, homeFor, emailOk, AuthSplash, type Account } from '../auth'
import './SignIn.css'

/** Only same-site paths are allowed as a post-sign-in destination. */
export const safeNext = (n: string | null) => (n && n.startsWith('/') && !n.startsWith('//') && !/^\/(sign-in|sign-up|welcome)/.test(n) ? n : null)
/** Team accounts may go anywhere they asked for; advisors only into their app (or public pages). */
export const landingFor = (a: Account, next: string | null) =>
  next && (a.role === 'team' || next.startsWith('/app') || next.startsWith('/s/')) ? next : homeFor(a)
/** On phones, focusing a field on load throws the keyboard over the form, so only autofocus with a mouse. */
export const autoFocusOk = typeof window !== 'undefined' && !window.matchMedia('(pointer: coarse)').matches

/** The teal brand panel shared by sign-in and sign-up. */
export function AuthBrand({ title, sub, foot }: { title: ReactNode; sub: ReactNode; foot?: ReactNode }) {
  return (
    <aside className="signin-brand">
      <Avatar name="j" size={56} style={{ fontSize: 26, fontWeight: 400, background: '#fff', color: 'var(--teal)' }} />
      <div className="signin-brand-copy">
        <h1 className="t-display-sm">{title}</h1>
        <p>{sub}</p>
      </div>
      <div>
        <div className="signin-ticks"><Ticks total={46} filled={23} color="#fff" rest="rgba(255,255,255,.35)" height={24} gap={5} /></div>
        <div className="t-caption" style={{ marginTop: 10 }}>{foot ?? 'Shimla Squads, leads, advisors and payouts'}</div>
      </div>
    </aside>
  )
}

export function PasswordField({ id, label, value, onChange, autoComplete, error, autoFocus }: {
  id: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string; error?: string; autoFocus?: boolean
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="pw-wrap">
        <input id={id} className="input" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete} autoFocus={autoFocus} aria-invalid={!!error} />
        <button type="button" className="pw-toggle t-caption" onClick={() => setShow((v) => !v)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
      </div>
      {error && <span className="t-caption ember">{error}</span>}
    </div>
  )
}

export default function SignIn() {
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const { user, loading, signIn, sendPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [forgot, setForgot] = useState(false)

  if (loading) return <AuthSplash />
  if (user) return <Navigate to={landingFor(user, next)} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!emailOk(email)) { setError('Enter the email you signed up with'); return }
    if (forgot) {
      setBusy(true)
      const err = await sendPasswordReset(email)
      setBusy(false)
      if (err) { setError(err); return }
      toast('Reset link sent. Check your email')
      setForgot(false); setError('')
      return
    }
    if (!password) { setError('Enter your password'); return }
    setBusy(true)
    const err = await signIn(email, password, remember)
    setBusy(false)
    if (err) { setError(err); return }
    setError('')
    // the redirect happens on the next render, once the profile has loaded
  }

  return (
    <div className="signin">
      <AuthBrand title="Jetsetterss Advisor Studio" sub="Leads, Shimla Squads, advisors and payouts in one place. Sign in to pick up where you left off." />

      <main className="signin-main">
        <section className="card signin-card" aria-labelledby="signin-h">
          <h2 className="t-heading" id="signin-h">{forgot ? 'Reset your password' : 'Sign in'}</h2>
          {next && !forgot && <p className="t-caption muted" style={{ margin: '4px 0 0' }}>Sign in to carry on where you were.</p>}

          <form className="stack" style={{ gap: 18, marginTop: 8 }} onSubmit={submit} noValidate>
            {forgot && <p className="muted" style={{ margin: 0 }}>We’ll email you a link to set a new password.</p>}
            <div className="field">
              <label htmlFor="signin-email">Email</label>
              <input id="signin-email" className="input" type="email" inputMode="email" value={email} autoComplete="email" autoFocus={autoFocusOk}
                onChange={(e) => { setEmail(e.target.value); setError('') }} aria-invalid={!!error && !emailOk(email)} />
            </div>
            {!forgot && (
              <PasswordField id="signin-pw" label="Password" value={password} onChange={(v) => { setPassword(v); setError('') }} autoComplete="current-password" />
            )}
            {error && <span className="t-caption ember" role="alert">{error}</span>}
            {!forgot && (
              <div className="row between wrap" style={{ gap: 10 }}>
                <label className="signin-check">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                  <span>Keep me signed in</span>
                </label>
                <button type="button" className="t-caption teal" onClick={() => { setForgot(true); setError('') }}>Forgot password?</button>
              </div>
            )}
            <Chip type="submit" variant="primary" block disabled={busy}>{busy ? 'One moment…' : forgot ? 'Email me a reset link' : 'Sign in'}</Chip>
            {forgot && <button type="button" className="t-caption muted signin-resend" onClick={() => { setForgot(false); setError('') }}>Back to sign in</button>}
          </form>

          <hr className="divider" style={{ margin: '24px 0 18px' }} />
          <p className="muted" style={{ margin: 0 }}>
            New here? <button type="button" className="teal" onClick={() => navigate(`/sign-up${next ? `?next=${encodeURIComponent(next)}` : ''}`)}>Create an account</button>
          </p>
          <p className="muted" style={{ margin: '10px 0 0' }}>
            Want to sell trips with us? <Link to="/become-an-advisor" className="teal">Become an advisor</Link>
          </p>
          {!isNative && (
            <p className="muted" style={{ margin: '10px 0 0' }}>
              On Android? <Link to="/get-app" className="teal">Get the app</Link>
            </p>
          )}
        </section>
      </main>
    </div>
  )
}
