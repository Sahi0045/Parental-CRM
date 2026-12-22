import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Tile } from '../components/ui'
import { BUSINESSES, WORKSPACES, toneVars } from '../data/workspaces'
import { useStore } from '../store'

const DEMO_NOTE = 'Demo build: illustrative data, no real accounts are contacted.'

function Brand() { return <div className="brand"><span className="dot">1</span>ONE OS</div> }

function HeroSide({ title, body, children }: { title: ReactNode; body: string; children?: ReactNode }) {
  return (
    <section className="hero-card">
      <Brand />
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h1 className="t-display" style={{ maxWidth: 620 }}>{title}</h1>
        <p style={{ margin: 0, maxWidth: 520, opacity: .85 }}>{body}</p>
        {children}
      </div>
    </section>
  )
}

function BizPills() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
      {BUSINESSES.map(b => <span key={b.id} className="pill-out"><Tile tone={b.id} size={30} round>{b.short}</Tile>{b.name} · {b.role}</span>)}
    </div>
  )
}

export function Welcome() {
  const { session } = useStore()
  return (
    <div className="auth">
      <HeroSide title="Four companies. One sign-in." body="NivixPe, Jetsetterss, Vimex and Dine Space in one place, with a private space that’s only yours."><BizPills /></HeroSide>
      <section className="side">
        <h2 className="t-heading">Welcome</h2>
        <p className="muted" style={{ margin: 0 }}>Sign in once with your phone and passkey. Every business opens with the role you hold there.</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
          {[['shield', 'Passkey and fingerprint', 'No passwords to remember'], ['sparkle', 'ONE AI on your Pixel', 'Drafts and briefs; you approve every send'], ['lock', 'Personal stays personal', 'Your journal and goals are never shared']].map(([i, t, s]) => (
            <div className="row" key={t}><span className="ic"><Icon name={i} size={20} /></span><span className="txt"><span className="t-strong">{t}</span><span className="t-cap muted">{s}</span></span></div>
          ))}
        </div>
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {session ? <Link className="btn block" to="/hq">Continue as {session.name}</Link> : <Link className="btn block" to="/sign-in">Get started</Link>}
          <Link className="btn secondary block" to="/invite/demo-invite">I have an invite</Link>
          <span className="t-cap muted" style={{ textAlign: 'center' }}>{DEMO_NOTE}</span>
        </div>
      </section>
    </div>
  )
}

function Passkey({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [state, setState] = useState<'idle' | 'busy' | 'ok'>('idle')
  const start = () => { setState('busy'); setTimeout(() => setState('ok'), 1200); setTimeout(onDone, 1900) }
  useEffect(() => { const t = setTimeout(start, 400); return () => clearTimeout(t) }, [])
  return (
    <div className="scrim" role="dialog" aria-modal="true" aria-label="Sign in with passkey">
      <div className="dialog">
        <button className={`fp ${state === 'busy' ? 'busy' : ''}`} onClick={start} aria-label="Touch the fingerprint sensor">
          <Icon name={state === 'ok' ? 'check' : 'finger'} size={44} />
        </button>
        <h2 className="t-title">{state === 'ok' ? 'You’re in' : 'Use your passkey'}</h2>
        <p className="muted" style={{ margin: 0 }}>{state === 'ok' ? 'Verified on this device.' : 'Touch the fingerprint sensor on your Pixel, or use your screen lock.'}</p>
        <span className="t-cap muted">Saved in Google Password Manager · works across your devices</span>
        {state !== 'ok' && <button className="btn secondary" onClick={onCancel}>Use a code instead</button>}
      </div>
    </div>
  )
}

export function SignIn() {
  const nav = useNavigate()
  const { signIn, profile } = useStore()
  const [phone, setPhone] = useState('')
  const [err, setErr] = useState('')
  const [pk, setPk] = useState(false)
  const digits = phone.replace(/\D/g, '')
  const send = () => {
    if (digits.length !== 10) { setErr('Enter your 10-digit mobile number.'); return }
    sessionStorage.setItem('one.phone', digits); nav('/sign-in/verify')
  }
  return (
    <div className="auth">
      <HeroSide title="Good to see you." body="One sign-in opens every workspace you belong to, with the right role in each."><BizPills /></HeroSide>
      <section className="side">
        <h2 className="t-heading">Sign in</h2>
        <button className="btn block" onClick={() => setPk(true)}><Icon name="finger" size={20} />Continue with passkey</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }} className="muted t-cap"><hr style={{ flex: 1, border: 0, borderTop: '1px solid var(--one-line)' }} />or get a code by SMS<hr style={{ flex: 1, border: 0, borderTop: '1px solid var(--one-line)' }} /></div>
        <form className="input" onSubmit={e => { e.preventDefault(); send() }} noValidate>
          <label htmlFor="phone">Mobile number</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input value="+91" readOnly aria-label="Country code" style={{ width: 72 }} />
            <input id="phone" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" value={phone} maxLength={11}
              onChange={e => { setPhone(e.target.value); setErr('') }} aria-invalid={!!err} aria-describedby="phone-err" style={{ flex: 1 }} />
          </div>
          <span id="phone-err" className="t-cap" style={{ color: 'var(--one-critical)', minHeight: 17 }}>{err}</span>
          <button className="btn secondary block" type="submit">Send code</button>
        </form>
        <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <Link to="/recover" className="t-strong">Can’t sign in?</Link>
          <Link to="/welcome" className="muted">Back</Link>
        </div>
        <span className="t-cap muted">{DEMO_NOTE}</span>
      </section>
      {pk && <Passkey onCancel={() => setPk(false)} onDone={() => { signIn({ name: profile.name, phone: 'passkey', device: deviceName() }); nav('/choose-workspace') }} />}
    </div>
  )
}

export function deviceName() {
  const ua = navigator.userAgent
  const m = ua.match(/Android [\d.]+; ([^;)]+)/)
  return m ? m[1].replace(/ Build.*/, '') : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows PC' : /Linux/.test(ua) ? 'Linux PC' : 'This device'
}

export function Verify() {
  const nav = useNavigate()
  const { signIn, profile } = useStore()
  const phone = sessionStorage.getItem('one.phone') ?? ''
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [err, setErr] = useState('')
  const [left, setLeft] = useState(30)
  const refs = useRef<(HTMLInputElement | null)[]>([])
  useEffect(() => { refs.current[0]?.focus() }, [])
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(l => l - 1), 1000); return () => clearTimeout(t) }, [left])
  const submit = (c = code) => {
    if (c.join('').length !== 6) { setErr('Enter all 6 digits.'); return }
    signIn({ name: profile.name, phone, device: deviceName() }); nav('/choose-workspace')
  }
  const set = (i: number, v: string) => {
    const d = v.replace(/\D/g, '')
    if (d.length > 1) { const all = d.slice(0, 6).split(''); const nc = [...all, ...Array(6 - all.length).fill('')]; setCode(nc); refs.current[Math.min(5, all.length)]?.focus(); if (all.length === 6) submit(nc); return }
    const nc = code.map((x, j) => j === i ? d : x); setCode(nc); setErr('')
    if (d && i < 5) refs.current[i + 1]?.focus()
    if (d && i === 5 && nc.join('').length === 6) submit(nc)
  }
  return (
    <div className="auth center">
      <div className="box">
        <Brand />
        <h1 className="t-heading">Enter the code</h1>
        <p className="muted" style={{ margin: 0 }}>We sent a 6-digit code to +91 {phone ? `${phone.slice(0, 2)}•••• ••${phone.slice(-2)}` : 'your phone'}. On your Pixel it fills in by itself.</p>
        <div className="code" role="group" aria-label="6-digit code">
          {code.map((c, i) => <input key={i} ref={el => { refs.current[i] = el }} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={6} value={c} aria-label={`Digit ${i + 1}`}
            onChange={e => set(i, e.target.value)} onKeyDown={e => { if (e.key === 'Backspace' && !code[i] && i > 0) refs.current[i - 1]?.focus() }} />)}
        </div>
        <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)', minHeight: 17 }}>{err}</span>
        <button className="btn block" onClick={() => submit()}>Verify</button>
        <button className="t-strong" disabled={left > 0} onClick={() => setLeft(30)} style={{ opacity: left > 0 ? .5 : 1 }}>{left > 0 ? `Resend in 0:${String(left).padStart(2, '0')}` : 'Resend code'}</button>
        <Link to="/sign-in" className="muted">Use a different number</Link>
        <span className="t-cap muted">Demo: any 6 digits work. No SMS is sent.</span>
      </div>
    </div>
  )
}

export function ChooseWorkspace() {
  const nav = useNavigate()
  const { session } = useStore()
  return (
    <div className="auth center">
      <div style={{ width: 'min(1040px, 100%)', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <Brand />
        <div><h1 className="t-heading">Where do you want to start{session ? `, ${session.name}` : ''}?</h1><p className="muted" style={{ margin: '6px 0 0' }}>You can switch any time from the rail or the Businesses tab.</p></div>
        <div className="wsgrid">
          {WORKSPACES.map(w => (
            <button key={w.id} className="card" style={{ ...toneVars(w.id), textAlign: 'left', gap: 12 }} onClick={() => { localStorage.setItem('one.home', w.home); nav(w.home) }}>
              <Tile tone={w.id}>{w.id === 'hq' ? <Icon name="grid" /> : w.id === 'personal' ? <Icon name="user" /> : w.short}</Tile>
              <span className="t-title">{w.name}</span>
              <span className="badge" style={toneVars(w.id)}><i />{w.role}</span>
              <span className="muted t-cap">{w.line}</span>
            </button>
          ))}
        </div>
        <Link to="/setup" className="t-strong" style={{ alignSelf: 'center' }}>Set up this device first</Link>
      </div>
    </div>
  )
}

export function Recover() {
  const { toast } = useStore()
  return (
    <div className="auth center">
      <div className="box" style={{ alignItems: 'stretch', textAlign: 'left' }}>
        <Brand />
        <h1 className="t-heading">Get back in</h1>
        <p className="muted" style={{ margin: 0 }}>Pick whichever you still have. We never ask for a password.</p>
        {[['phone', 'A trusted device', 'Approve from your Pixel or laptop', 'Request sent to your trusted devices'], ['file', 'A recovery code', 'One of the 10 codes you saved at set-up', 'Recovery code form opened (demo)'], ['users', 'A recovery contact', 'Your co-founder can vouch for you', 'Recovery contact notified (demo)']].map(([i, t, s, m]) => (
          <button key={t} className="row" onClick={() => toast(m)} style={{ width: '100%' }}><span className="ic"><Icon name={i} size={20} /></span><span className="txt"><span className="t-strong">{t}</span><span className="t-cap muted">{s}</span></span><Icon name="arrow" size={20} /></button>
        ))}
        <Link to="/sign-in" className="btn secondary block">Back to sign in</Link>
      </div>
    </div>
  )
}

export function SignedOut() {
  return (
    <div className="auth center">
      <div className="box">
        <span className="fp" style={{ background: 'var(--one-personal-soft)', color: 'var(--one-personal)' }}><Icon name="logout" size={40} /></span>
        <h1 className="t-heading">You’re signed out</h1>
        <p className="muted" style={{ margin: 0 }}>Signed out of every workspace on this device. Approvals you queued offline were kept.</p>
        <Link to="/sign-in" className="btn block">Sign in again</Link>
        <Link to="/welcome" className="muted">Back to welcome</Link>
      </div>
    </div>
  )
}

export function Invite() {
  const { token } = useParams()
  return (
    <div className="auth">
      <HeroSide title="You’re invited to NivixPe." body="Arjun K. added you as Founder & CEO. Accept to see it next to your other workspaces." />
      <section className="side">
        <h2 className="t-heading">Join NivixPe</h2>
        <div className="row"><Tile tone="nivixpe" size={48} round>N</Tile><span className="txt"><span className="t-strong">NivixPe</span><span className="t-cap muted">Role · Founder & CEO</span></span></div>
        <p className="muted" style={{ margin: 0 }}>Invite code <b className="num">{token}</b>. You’ll be able to see investors, regulatory, product, engineering, board and sales.</p>
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Link className="btn block" to="/sign-in">Accept and sign in</Link>
          <Link className="btn secondary block" to="/welcome">Not now</Link>
        </div>
      </section>
    </div>
  )
}

export function Setup() {
  const nav = useNavigate()
  const [done, setDone] = useState<boolean[]>([true, false, false, false])
  const steps: [string, string, string][] = [['finger', 'Passkey saved', 'Fingerprint on Pixel 10 Pro'], ['phone', 'Link this phone', 'Notifications, widgets, approvals'], ['sparkle', 'Gemini permissions', 'Choose what ONE AI can read and draft'], ['sun', 'Appearance', 'Light, dark or match your phone']]
  const count = done.filter(Boolean).length
  return (
    <div className="auth center">
      <div className="box" style={{ alignItems: 'stretch', textAlign: 'left', width: 'min(620px, 100%)' }}>
        <Brand />
        <h1 className="t-heading">Set up this device</h1>
        <div className="progress" style={toneVars('personal')}><i style={{ width: `${count * 25}%` }} /></div>
        <span className="t-cap muted">{count} of 4 done</span>
        {steps.map(([i, t, s], idx) => (
          <button key={t} className="row" style={{ width: '100%' }} onClick={() => setDone(d => d.map((x, j) => j === idx ? !x : x))} aria-pressed={done[idx]}>
            <span className="ic" style={done[idx] ? toneVars('good') : undefined}><Icon name={done[idx] ? 'check' : i} size={20} /></span>
            <span className="txt"><span className="t-strong">{t}</span><span className="t-cap muted">{s}</span></span>
            <span className="meta">{done[idx] ? 'Done' : 'Set up'}</span>
          </button>
        ))}
        <button className="btn block" onClick={() => nav(localStorage.getItem('one.home') || '/hq')}>{count === 4 ? 'Finish' : 'Skip for now'}</button>
      </div>
    </div>
  )
}
