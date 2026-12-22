import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Avatar, Chip, Ticks } from '../components/ui'
import { useToast } from '../components/overlay'
import { Icon } from '../components/Icon'
import { isNative } from '../native'
import { useAuth, demoAccounts, formatPhone, homeFor, onlyDigits as digits, RESEND_AFTER, type Account } from '../auth'
import './SignIn.css'

/** Only same-site paths are allowed as a post-sign-in destination. */
export const safeNext = (n: string | null) => (n && n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/sign-in') ? n : null)
/** Team accounts may go anywhere they asked for; advisors only into their app (or public pages). */
export const landingFor = (a: Account, next: string | null) =>
  next && (a.role === 'team' || next.startsWith('/app') || next.startsWith('/s/')) ? next : homeFor(a)
const LEN = 6
/** On phones, focusing a field on load throws the keyboard over the form, so only autofocus with a mouse. */
export const autoFocusOk = typeof window !== 'undefined' && !window.matchMedia('(pointer: coarse)').matches

function OtpBoxes({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const empty = value.every((d) => !d)
  useEffect(() => { if (empty) refs.current[0]?.focus() }, [empty])

  const set = (i: number, raw: string) => {
    const chars = raw.replace(/\D/g, '')
    if (!chars) { const n = [...value]; n[i] = ''; onChange(n); return }
    const n = [...value]
    let j = i
    for (const c of chars) { if (j >= LEN) break; n[j++] = c }
    onChange(n)
    refs.current[Math.min(j, LEN - 1)]?.focus()
  }
  const key = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !value[i] && i > 0) {
      e.preventDefault()
      const n = [...value]; n[i - 1] = ''; onChange(n)
      refs.current[i - 1]?.focus()
    } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus()
    else if (e.key === 'ArrowRight' && i < LEN - 1) refs.current[i + 1]?.focus()
  }
  const paste = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    set(i, e.clipboardData.getData('text'))
  }

  return (
    <div className="otp" role="group" aria-label="6-digit code">
      {value.map((d, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el }} className="otp-box num" value={d} inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={LEN} aria-label={`Digit ${i + 1}`}
          onChange={(e) => { const v = e.target.value; set(i, d && v.length === 2 ? v.replace(d, '') : v) }} onKeyDown={(e) => key(i, e)}
          onPaste={(e) => paste(i, e)} onFocus={(e) => e.target.select()} />
      ))}
    </div>
  )
}

export default function SignIn() {
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const { user, pending, requestCode, verifyCode, cancel } = useAuth()
  const [step, setStep] = useState<'phone' | 'code'>(pending ? 'code' : 'phone')
  const [phone, setPhone] = useState(pending ? formatPhone(pending.phone) : '+91 ')
  const [code, setCode] = useState<string[]>(Array(LEN).fill(''))
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now())

  // ticks the resend countdown
  useEffect(() => {
    if (step !== 'code') return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [step])

  if (user) return <Navigate to={landingFor(user, next)} replace />

  const wait = pending ? Math.max(0, Math.ceil((pending.sentAt + RESEND_AFTER - now) / 1000)) : 0
  const expired = !!pending && now > pending.expiresAt

  const send = (num: string) => {
    if (digits(num).length !== 10) { setError('Enter the 10-digit number you use on WhatsApp'); return }
    setError('')
    setPhone(formatPhone(digits(num)))
    setCode(Array(LEN).fill(''))
    requestCode(num)
    setNow(Date.now())
    setStep('code')
  }
  const sendCode = (e: FormEvent) => { e.preventDefault(); send(phone) }

  const check = (entered: string[]) => {
    if (!entered.every(Boolean)) { setError('Enter all 6 digits'); return }
    const r = verifyCode(entered.join(''), remember)
    if (!r.ok) { setError(r.error); setCode(Array(LEN).fill('')); return }
    if (r.account) {
      toast(`Welcome back, ${r.account.name.split(' ')[0]}`)
      navigate(landingFor(r.account, next), { replace: true })
    } else {
      navigate(`/welcome${next ? `?next=${encodeURIComponent(next)}` : ''}${remember ? '' : (next ? '&' : '?') + 'session=1'}`, { replace: true })
    }
  }
  const signIn = (e?: FormEvent) => { e?.preventDefault(); check(code) }
  const onCode = (v: string[]) => {
    setCode(v); setError('')
    if (v.every(Boolean)) check(v) // signs in as soon as the 6th digit lands
  }
  const back = () => { cancel(); setStep('phone'); setError('') }

  return (
    <div className="signin">
      <aside className="signin-brand">
        <Avatar name="j" size={56} style={{ fontSize: 26, fontWeight: 400, background: '#fff', color: 'var(--teal)' }} />
        <div className="signin-brand-copy">
          <h1 className="t-display-sm">Jetsetterss Advisor Studio</h1>
          <p>Leads, Shimla Squads, advisors and payouts in one place. Sign in with the number you use on WhatsApp.</p>
        </div>
        <div>
          <div className="signin-ticks"><Ticks total={46} filled={42} color="#fff" rest="rgba(255,255,255,.35)" height={24} gap={5} /></div>
          <div className="t-caption" style={{ marginTop: 10 }}>42 advisors already selling</div>
        </div>
      </aside>

      <main className="signin-main">
        <section className="card signin-card" aria-labelledby="signin-h">
          <h2 className="t-heading" id="signin-h">{step === 'phone' ? 'Sign in' : 'Enter your code'}</h2>
          {next && step === 'phone' && <p className="t-caption muted" style={{ margin: '4px 0 0' }}>Sign in to carry on where you were.</p>}

          {step === 'phone' ? (
            <form className="stack" style={{ gap: 18, marginTop: 8 }} onSubmit={sendCode} noValidate>
              <p className="muted" style={{ margin: 0 }}>We’ll send a 6-digit code to your WhatsApp. New number? You’ll set up your profile next.</p>
              <div className="field">
                <label htmlFor="signin-phone">WhatsApp number</label>
                <input id="signin-phone" className="input" value={phone} onChange={(e) => { setPhone(e.target.value); setError('') }} inputMode="tel"
                  autoComplete="tel" autoFocus={autoFocusOk} aria-invalid={!!error} aria-describedby={error ? 'signin-err' : undefined} />
              </div>
              {error && <span className="t-caption ember" id="signin-err" role="alert">{error}</span>}
              <label className="signin-check">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                <span>Keep me signed in on this device</span>
              </label>
              <Chip type="submit" variant="primary" icon="send" block>Send code</Chip>

              <div className="signin-demo" aria-label="Sample accounts">
                <span className="t-caption muted">Try a sample account</span>
                <div className="row wrap" style={{ gap: 8 }}>
                  {demoAccounts.map((d) => (
                    <button key={d.phone} type="button" className="chip soft sm" onClick={() => send(d.phone)}>
                      {d.name.split(' ')[0]} · {d.role === 'team' ? 'Team' : 'Advisor'}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <form className="stack" style={{ gap: 18, marginTop: 8 }} onSubmit={signIn} noValidate>
              <p className="muted" style={{ margin: 0 }}>
                We sent it to <span style={{ color: 'var(--ink)' }}>{phone}</span>.{' '}
                <button type="button" className="teal" onClick={back}>Change number</button>
              </p>

              {pending && !expired && (
                <div className="signin-code-note" role="status">
                  <Icon name="message" size={18} />
                  <span className="grow">Demo: WhatsApp isn’t connected yet, so your code is <b className="num">{pending.code}</b></span>
                  <button type="button" className="chip sm" onClick={() => onCode(pending.code.split(''))}>Fill in</button>
                </div>
              )}

              <OtpBoxes value={code} onChange={onCode} />
              {(error || expired) && <span className="t-caption ember" role="alert">{expired && !error ? 'This code has expired. Send a new one' : error}</span>}

              <Chip type="submit" variant="primary" block disabled={!code.every(Boolean)}>Sign in</Chip>
              <button type="button" className="t-caption muted signin-resend" disabled={wait > 0}
                onClick={() => { send(phone); toast('New code sent on WhatsApp') }}>
                {wait > 0 ? `Resend code in 0:${String(wait).padStart(2, '0')}` : 'Didn’t get it? Resend code'}
              </button>
            </form>
          )}

          <hr className="divider" style={{ margin: '24px 0 18px' }} />
          <p className="muted" style={{ margin: 0 }}>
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
