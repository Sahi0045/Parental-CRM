import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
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

/** One box for an emailed 6-digit code (works with phone keyboards and code autofill). */
export function CodeField({ value, onChange, error, autoFocus = true }: { value: string; onChange: (v: string) => void; error?: string; autoFocus?: boolean }) {
  return (
    <div className="field">
      <label htmlFor="code-input">6-digit code</label>
      <input id="code-input" className="input code-input num" value={value} inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} aria-invalid={!!error} placeholder="••••••" />
      {error && <span className="t-caption ember" role="alert">{error}</span>}
    </div>
  )
}

/** "Resend code" with a 60-second wait between sends (matches the server limit). */
export function useResend(send: () => Promise<string | null>) {
  const [wait, setWait] = useState(0)
  useEffect(() => { if (!wait) return; const t = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(t) }, [wait])
  const resend = async () => { if (wait) return null; const e = await send(); if (!e) setWait(60); return e }
  return { wait, resend, start: () => setWait(60) }
}

export default function SignIn() {
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const { user, loading, signIn, sendPasswordReset, sendSignInCode, signInWithCode } = useAuth()
  const [mode, setMode] = useState<'password' | 'code' | 'forgot'>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const again = useResend(() => sendSignInCode(email, remember))

  if (loading) return <AuthSplash />
  if (user) return <Navigate to={landingFor(user, next)} replace />

  const switchTo = (m: typeof mode) => { setMode(m); setError(''); setCode(''); setCodeSent(false) }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!emailOk(email)) { setError('Enter the email you signed up with'); return }
    setBusy(true); setError('')
    let err: string | null = null
    if (mode === 'forgot') {
      err = await sendPasswordReset(email)
      if (!err) { toast('Reset link sent. Check your email'); switchTo('password') }
    } else if (mode === 'code' && !codeSent) {
      err = await sendSignInCode(email, remember)
      if (!err) { setCodeSent(true); again.start(); toast('Code sent. Check your email') }
    } else if (mode === 'code') {
      if (code.length !== 6) err = 'Enter the 6-digit code from the email'
      else err = await signInWithCode(email, code)
    } else {
      if (!password) err = 'Enter your password'
      else err = await signIn(email, password, remember)
    }
    setBusy(false)
    if (err) setError(err)
  }

  const title = mode === 'forgot' ? 'Reset your password' : mode === 'code' ? (codeSent ? 'Enter your code' : 'Sign in with a code') : 'Sign in'
  const cta = busy ? 'One moment…' : mode === 'forgot' ? 'Email me a reset link' : mode === 'code' ? (codeSent ? 'Sign in' : 'Email me a code') : 'Sign in'

  return (
    <div className="signin">
      <AuthBrand title="Jetsetterss Advisor Studio" sub="Leads, Shimla Squads, advisors and payouts in one place. Sign in to pick up where you left off." />

      <main className="signin-main">
        <section className="card signin-card" aria-labelledby="signin-h">
          <h2 className="t-heading" id="signin-h">{title}</h2>
          {next && mode === 'password' && <p className="t-caption muted" style={{ margin: '4px 0 0' }}>Sign in to carry on where you were.</p>}

          {mode !== 'forgot' && !codeSent && (
            <div className="seg signin-modes" role="tablist" aria-label="How to sign in">
              <button type="button" role="tab" aria-selected={mode === 'password'} className={'chip' + (mode === 'password' ? ' active' : '')} onClick={() => switchTo('password')}>Password</button>
              <button type="button" role="tab" aria-selected={mode === 'code'} className={'chip' + (mode === 'code' ? ' active' : '')} onClick={() => switchTo('code')}>Email me a code</button>
            </div>
          )}

          <form className="stack" style={{ gap: 18, marginTop: 8 }} onSubmit={submit} noValidate>
            {mode === 'forgot' && <p className="muted" style={{ margin: 0 }}>We’ll email you a link to set a new password.</p>}
            {mode === 'code' && !codeSent && <p className="muted" style={{ margin: 0 }}>We’ll email you a 6-digit code. No password needed.</p>}
            {codeSent ? (
              <>
                <p className="muted" style={{ margin: 0 }}>
                  We sent a code to <span style={{ color: 'var(--ink)' }}>{email}</span>.{' '}
                  <button type="button" className="teal" onClick={() => { setCodeSent(false); setCode(''); setError('') }}>Change email</button>
                </p>
                <CodeField value={code} onChange={(v) => { setCode(v); setError('') }} />
              </>
            ) : (
              <div className="field">
                <label htmlFor="signin-email">Email</label>
                <input id="signin-email" className="input" type="email" inputMode="email" value={email} autoComplete="email" autoFocus={autoFocusOk}
                  onChange={(e) => { setEmail(e.target.value); setError('') }} aria-invalid={!!error && !emailOk(email)} />
              </div>
            )}
            {mode === 'password' && (
              <PasswordField id="signin-pw" label="Password" value={password} onChange={(v) => { setPassword(v); setError('') }} autoComplete="current-password" />
            )}
            {error && !codeSent && <span className="t-caption ember" role="alert">{error}</span>}
            {codeSent && error && <span className="t-caption ember" role="alert">{error}</span>}
            {mode !== 'forgot' && !codeSent && (
              <div className="row between wrap" style={{ gap: 10 }}>
                <label className="signin-check">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                  <span>Keep me signed in</span>
                </label>
                {mode === 'password' && <button type="button" className="t-caption teal" onClick={() => switchTo('forgot')}>Forgot password?</button>}
              </div>
            )}
            <Chip type="submit" variant="primary" block disabled={busy}>{cta}</Chip>
            {codeSent && (
              <button type="button" className="t-caption muted signin-resend" disabled={again.wait > 0}
                onClick={async () => { const e = await again.resend(); toast(e ?? 'New code sent') }}>
                {again.wait > 0 ? `Resend code in ${again.wait}s` : 'Didn’t get it? Resend the code'}
              </button>
            )}
            {mode === 'forgot' && <button type="button" className="t-caption muted signin-resend" onClick={() => switchTo('password')}>Back to sign in</button>}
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
