import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Avatar, Chip, Ticks } from '../components/ui'
import { useToast } from '../components/overlay'
import './SignIn.css'

const digits = (s: string) => s.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')
const LEN = 6

function OtpBoxes({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  useEffect(() => { refs.current[0]?.focus() }, [])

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
  const [step, setStep] = useState<'phone' | 'code'>('phone')
  const [phone, setPhone] = useState('+91 ')
  const [code, setCode] = useState<string[]>(Array(LEN).fill(''))
  const [advisor, setAdvisor] = useState(false)
  const [error, setError] = useState('')

  const sendCode = (e: FormEvent) => {
    e.preventDefault()
    if (digits(phone).length !== 10) { setError('Enter the 10-digit number you use on WhatsApp'); return }
    setError('')
    setCode(Array(LEN).fill(''))
    setStep('code')
    toast('Code sent on WhatsApp')
  }
  const signIn = (e?: FormEvent) => {
    e?.preventDefault()
    if (!code.every(Boolean)) { setError('Enter all 6 digits'); return }
    setError('')
    navigate(advisor ? '/app' : '/')
  }

  const masked = (() => {
    const d = digits(phone)
    return `+91 ${d.slice(0, 5)} ${d.slice(5)}`
  })()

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
          <h2 className="t-heading" id="signin-h">Sign in</h2>

          {step === 'phone' ? (
            <form className="stack" style={{ gap: 18, marginTop: 8 }} onSubmit={sendCode} noValidate>
              <p className="muted" style={{ margin: 0 }}>We’ll send a 6-digit code to your WhatsApp.</p>
              <div className="field">
                <label htmlFor="signin-phone">WhatsApp number</label>
                <input id="signin-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel"
                  autoComplete="tel" autoFocus aria-invalid={!!error} aria-describedby={error ? 'signin-err' : undefined} />
              </div>
              {error && <span className="t-caption ember" id="signin-err" role="alert">{error}</span>}
              <Chip type="submit" variant="primary" icon="send" block>Send code</Chip>
            </form>
          ) : (
            <form className="stack" style={{ gap: 18, marginTop: 8 }} onSubmit={signIn} noValidate>
              <p className="muted" style={{ margin: 0 }}>
                Enter the code we sent to <span style={{ color: 'var(--ink)' }}>{masked}</span>.{' '}
                <button type="button" className="teal" onClick={() => { setStep('phone'); setError('') }}>Change number</button>
              </p>
              <OtpBoxes value={code} onChange={(v) => { setCode(v); setError('') }} />
              {error && <span className="t-caption ember" role="alert">{error}</span>}

              <label className="signin-toggle">
                <span>
                  <span style={{ display: 'block' }}>I’m an advisor</span>
                  <span className="t-caption muted">Open the advisor app instead of the team dashboard</span>
                </span>
                <button type="button" role="switch" aria-checked={advisor} aria-label="I’m an advisor"
                  className={'si-switch' + (advisor ? ' on' : '')} onClick={() => setAdvisor((a) => !a)}><span /></button>
              </label>

              <Chip type="submit" variant="primary" block disabled={!code.every(Boolean)}>Sign in</Chip>
              <button type="button" className="t-caption muted signin-resend" onClick={() => toast('New code sent on WhatsApp')}>Didn’t get it? Resend code</button>
            </form>
          )}

          <hr className="divider" style={{ margin: '24px 0 18px' }} />
          <p className="muted" style={{ margin: 0 }}>
            New here? <Link to="/become-an-advisor" className="teal">Become an advisor</Link>
          </p>
        </section>
      </main>
    </div>
  )
}
