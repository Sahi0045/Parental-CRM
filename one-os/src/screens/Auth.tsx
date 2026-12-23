import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Tile } from '../components/ui'
import { BUSINESSES, WORKSPACES, toneVars, wsFromPath, type WsId } from '../data/workspaces'
import { useStore, CONFIRM_EMAIL } from '../store'
import { supabase, fire, errText } from '../lib/supabase'
import { tap } from '../native'
import { Consent } from './Legal'

const DEMO_NOTE = 'Demo build: illustrative data, no real accounts are contacted.'

function Brand() { return <div className="brand"><span className="dot">1</span>ONE OS</div> }

export function HeroSide({ title, body, children }: { title: ReactNode; body: string; children?: ReactNode }) {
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

export function BizPills() {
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
        <p className="muted" style={{ margin: 0 }}>Sign in once. Every business opens with the role you hold there — the same account works in the Jetsetterss studio.</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
          {[['shield', 'Only what you’re allowed to see', 'Each business shows only to its own team'], ['sparkle', 'ONE AI on your Pixel', 'Drafts and briefs; you approve every send'], ['lock', 'Personal stays personal', 'Your journal and goals are never shared']].map(([i, t, s]) => (
            <div className="row" key={t}><span className="ic"><Icon name={i} size={20} /></span><span className="txt"><span className="t-strong">{t}</span><span className="t-cap muted">{s}</span></span></div>
          ))}
        </div>
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {session ? <Link className="btn block" to={session.mode === 'live' ? '/start' : '/hq'}>Continue as {session.name}</Link> : <Link className="btn block" to="/sign-in">Sign in</Link>}
          <Link className="btn secondary block" to="/invite/demo-invite">I have an invite</Link>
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
  const { signIn, signInLive, signUpLive, sendSignInCode, verifySignInCode, verifySignUpCode, resendSignUpCode, profile, session } = useStore()
  const [mode, setMode] = useState<'in' | 'up' | 'code' | 'confirm'>('in')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [left, setLeft] = useState(0)
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(l => l - 1), 1000); return () => clearTimeout(t) }, [left])
  const sendCode = async () => {
    setErr('')
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr('Enter a valid email address.'); return }
    setBusy(true); const e = await sendSignInCode(email); setBusy(false)
    if (e) { setErr(e); return }
    setSent(true); setLeft(60); setCode('')
  }
  const confirmSignUp = async () => {
    setErr('')
    if (code.replace(/\D/g, '').length < 6) { setErr('Enter the 6-digit code from the email.'); return }
    setBusy(true); const e = await verifySignUpCode(email, code); setBusy(false)
    if (e) setErr(e)
  }
  const checkCode = async () => {
    setErr('')
    if (code.replace(/\D/g, '').length < 6) { setErr('Enter the code from the email.'); return }
    setBusy(true); const e = await verifySignInCode(email, code); setBusy(false)
    if (e) setErr(e)
  }
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => { supabase.rpc('setup_open_oneos').then(({ data }) => setOpen(!!data), () => setOpen(false)) }, [])
  useEffect(() => { if (session?.mode === 'live') nav('/start', { replace: true }) }, [session, nav])
  const submit = async () => {
    setErr('')
    if (mode === 'up' && name.trim().length < 2) { setErr('Add your name.'); return }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr('Enter a valid email address.'); return }
    if (pw.length < (mode === 'up' ? 8 : 1)) { setErr(mode === 'up' ? 'Use at least 8 characters for the password.' : 'Enter your password.'); return }
    setBusy(true)
    const e = mode === 'in' ? await signInLive(email, pw) : await signUpLive(name, email, pw)
    setBusy(false)
    if (e === CONFIRM_EMAIL) { setMode('confirm'); setCode(''); setLeft(60); return }
    if (e) setErr(e)
  }
  return (
    <div className="auth">
      <HeroSide title="Good to see you." body="One sign-in opens every workspace you belong to, with the right role in each. It’s the same account you use for the Jetsetterss studio."><BizPills /></HeroSide>
      <section className="side">
        <h2 className="t-heading">{mode === 'in' ? 'Sign in' : mode === 'code' ? 'Sign in with a code' : mode === 'confirm' ? 'Confirm your email' : 'Create the first account'}</h2>
        {mode === 'up' && <p className="muted" style={{ margin: 0 }}>ONE OS isn’t set up yet. This account becomes the owner, and you can claim the founder role next.</p>}
        {mode === 'confirm' ? (
          <form className="auth-form" onSubmit={e => { e.preventDefault(); void confirmSignUp() }} noValidate>
            <p className="muted" style={{ margin: 0 }}>We sent a 6-digit code to <b>{email.trim()}</b>. Enter it to confirm your email and finish creating your account.</p>
            <div className="input"><label htmlFor="otp2">Code</label><input id="otp2" className="otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={10} autoFocus value={code} onChange={e => { setCode(e.target.value.replace(/[^0-9]/g, '')); setErr('') }} placeholder="••••••" /></div>
            <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)', minHeight: 17 }}>{err}</span>
            <button className="btn block" type="submit" disabled={busy}>{busy ? 'Confirming…' : 'Confirm and continue'}</button>
            <div className="otp-links"><button type="button" className="t-strong" disabled={left > 0 || busy} style={{ opacity: left > 0 ? .5 : 1 }} onClick={async () => { setErr(''); const e = await resendSignUpCode(email); if (e) setErr(e); else setLeft(60) }}>{left > 0 ? `Resend in 0:${String(left).padStart(2, '0')}` : 'Send a new code'}</button>
              <span className="t-cap muted">Check spam if it doesn’t arrive.</span></div>
          </form>
        ) : mode === 'code' ? (
          <form className="auth-form" onSubmit={e => { e.preventDefault(); void (sent ? checkCode() : sendCode()) }} noValidate>
            <p className="muted" style={{ margin: 0 }}>{sent ? `We sent a sign-in code to ${email.trim()}. It expires in one hour.` : 'We’ll email you a one-time code — no password needed.'}</p>
            <div className="input"><label htmlFor="em2">Email</label><input id="em2" type="email" inputMode="email" autoComplete="email" value={email} disabled={sent} onChange={e => { setEmail(e.target.value); setErr('') }} placeholder="you@company.com" /></div>
            {sent && <div className="input"><label htmlFor="otp">Code</label><input id="otp" className="otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={10} autoFocus value={code} onChange={e => { setCode(e.target.value.replace(/[^0-9]/g, '')); setErr('') }} placeholder="••••••••" /></div>}
            <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)', minHeight: 17 }}>{err}</span>
            <button className="btn block" type="submit" disabled={busy}>{busy ? 'One moment…' : sent ? 'Sign in' : 'Send code'}</button>
            {sent && <div className="otp-links"><button type="button" className="t-strong" disabled={left > 0 || busy} style={{ opacity: left > 0 ? .5 : 1 }} onClick={() => void sendCode()}>{left > 0 ? `Resend in 0:${String(left).padStart(2, '0')}` : 'Send a new code'}</button>
              <button type="button" className="muted" onClick={() => { setSent(false); setCode(''); setErr('') }}>Use a different email</button></div>}
          </form>
        ) : (
        <form className="auth-form" onSubmit={e => { e.preventDefault(); void submit() }} noValidate>
          {mode === 'up' && <div className="input"><label htmlFor="nm">Your name</label><input id="nm" autoComplete="name" value={name} onChange={e => setName(e.target.value)} /></div>}
          <div className="input"><label htmlFor="em">Email</label><input id="em" type="email" inputMode="email" autoComplete="email" value={email} onChange={e => { setEmail(e.target.value); setErr('') }} placeholder="you@company.com" /></div>
          <div className="input"><label htmlFor="pw">Password</label>
            <div className="pw-wrap"><input id="pw" type={show ? 'text' : 'password'} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={e => { setPw(e.target.value); setErr('') }} />
              <button type="button" className="pw-eye" onClick={() => setShow(v => !v)} aria-label={show ? 'Hide password' : 'Show password'}><Icon name={show ? 'eye' : 'lock'} size={20} /></button></div></div>
          <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)', minHeight: 17 }}>{err}</span>
          <button className="btn block" type="submit" disabled={busy}>{busy ? 'One moment…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
          {mode === 'up' && <Consent action="creating an account" />}
        </form>
        )}
        {(mode === 'in' || mode === 'code') && <button className="t-strong" onClick={() => { setMode(m => (m === 'code' ? 'in' : 'code')); setErr(''); setSent(false) }}>{mode === 'code' ? 'Use my password instead' : 'Email me a sign-in code instead'}</button>}
        {open && (mode === 'in' || mode === 'up') && <button className="t-strong" onClick={() => { setMode(m => (m === 'in' ? 'up' : 'in')); setErr('') }}>{mode === 'in' ? 'First time? Create the first account' : 'I already have an account'}</button>}
        <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <Link to="/recover" className="t-strong">Forgot password?</Link>
          <span className="t-cap"><Link to="/privacy" className="muted">Privacy</Link> · <Link to="/terms" className="muted">Terms</Link> · <Link to="/welcome" className="muted">Back</Link></span>
        </div>
      </section>
    </div>
  )
}

/** After a live sign-in: claim founder, wait to be added, or continue. */
export function Start() {
  const nav = useNavigate()
  const { session, live, accessLoaded, members, refreshAccess, signOut, toast, homePath, canSee } = useStore()
  const [status, setStatus] = useState<{ has_founder: boolean; can_claim: boolean } | null>(null)
  const [step, setStep] = useState<'check' | 'claim' | 'sample' | 'wait'>('check')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { if (!session) nav('/sign-in', { replace: true }) }, [session, nav])
  useEffect(() => {
    if (!live || !accessLoaded) return
    if (members.length && step === 'check') { const h = localStorage.getItem('one.home'); nav(h && h.startsWith('/') && canSee(wsFromPath(h)) ? h : homePath, { replace: true }); return }
    if (!members.length) void (async () => {
      const { data: accepted } = await supabase.rpc('accept_invites_oneos')
      if (accepted && Number(accepted) > 0) { toast('Invitation accepted — welcome aboard'); await refreshAccess(); return }
      const { data } = await supabase.rpc('founder_status_oneos')
      setStatus(data as typeof status); setStep(data?.can_claim ? 'claim' : 'wait')
    })()
  }, [live, accessLoaded, members.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const claim = async () => {
    setBusy(true); setErr('')
    const { error } = await supabase.rpc('claim_founder_oneos')
    setBusy(false)
    if (error) { setErr(errText(error)); return }
    await refreshAccess(); tap('success'); nav('/choose-workspace', { replace: true })
  }
  const sample = async (load: boolean) => {
    setBusy(true)
    if (load) { const { error } = await supabase.rpc('load_sample_data_oneos'); if (error) { setBusy(false); setErr(errText(error)); return } toast('Sample data loaded') }
    setBusy(false); nav('/choose-workspace', { replace: true })
  }
  return (
    <div className="auth center">
      <div className="box" style={{ width: 'min(560px, 100%)' }}>
        <Brand />
        {step === 'check' && <><span className="fp busy"><Icon name="shield" size={40} /></span><h1 className="t-title">Checking your access…</h1></>}
        {step === 'claim' && <>
          <span className="fp"><Icon name="key" size={40} /></span>
          <h1 className="t-heading">Set up ONE OS</h1>
          <p className="muted" style={{ margin: 0 }}>You’re the owner of this account, so you can become the ONE OS founder. You’ll get every workspace — HQ, NivixPe, Jetsetterss, Vimex and Dine Space — and can add your teams after.</p>
          <button className="btn block" onClick={() => void claim()} disabled={busy}>{busy ? 'Setting up…' : 'Become the founder'}</button>
        </>}
        {step === 'sample' && <>
          <span className="fp" style={{ background: 'var(--one-good-soft)', color: 'var(--one-good)' }}><Icon name="check" size={40} /></span>
          <h1 className="t-heading">You’re the founder</h1>
          <p className="muted" style={{ margin: 0 }}>Start empty and add your real data, or load sample data to see every screen filled in. Sample rows are marked and can be removed any time from Settings.</p>
          <div style={{ display: 'flex', gap: 10, width: '100%', flexWrap: 'wrap' }}>
            <button className="btn secondary" style={{ flex: 1 }} onClick={() => void sample(false)} disabled={busy}>Start empty</button>
            <button className="btn" style={{ flex: 1 }} onClick={() => void sample(true)} disabled={busy}>{busy ? 'Loading…' : 'Load sample data'}</button>
          </div>
        </>}
        {step === 'wait' && <>
          <span className="fp" style={{ background: 'var(--one-vimex-soft)', color: 'var(--one-vimex)' }}><Icon name="clock" size={40} /></span>
          <h1 className="t-heading">Almost there</h1>
          <p className="muted" style={{ margin: 0 }}>You’re signed in as <b>{session?.email}</b>, but you haven’t been added to a workspace yet. {status?.has_founder ? 'Ask your founder to invite you from Settings → Team. If you were invited, open the link in the invitation email.' : 'ONE OS is waiting for its owner to finish setting it up.'}</p>
          <button className="btn block" onClick={() => void refreshAccess().then(() => setStep('check'))}>Check again</button>
          <button className="btn secondary block" onClick={() => void signOut().then(() => nav('/sign-in'))}>Sign out</button>
        </>}
        {err && <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)' }}>{err}</span>}
      </div>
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
  const { session, canSee, roleIn } = useStore()
  return (
    <div className="auth center">
      <div style={{ width: 'min(1040px, 100%)', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <Brand />
        <div><h1 className="t-heading">Where do you want to start{session ? `, ${session.name}` : ''}?</h1><p className="muted" style={{ margin: '6px 0 0' }}>You can switch any time from the rail or the Businesses tab.</p></div>
        <div className="wsgrid">
          {WORKSPACES.filter(w => canSee(w.id)).map(w => (
            <button key={w.id} className="card" style={{ ...toneVars(w.id), textAlign: 'left', gap: 12 }} onClick={() => { localStorage.setItem('one.home', w.home); if (session?.mode === 'live' && session.userId) fire(supabase.from('profiles_oneos').update({ home_path: w.home }).eq('id', session.userId)); nav(w.home) }}>
              <Tile tone={w.id}>{w.id === 'hq' ? <Icon name="grid" /> : w.id === 'personal' ? <Icon name="user" /> : w.short}</Tile>
              <span className="t-title">{w.name}</span>
              <span className="badge" style={toneVars(w.id)}><i />{roleIn(w.id) ?? w.role}</span>
              <span className="muted t-cap">{w.line}</span>
            </button>
          ))}
        </div>
        <Link to="/setup" className="t-strong" style={{ alignSelf: 'center' }}>Set up this device first</Link>
      </div>
    </div>
  )
}

/** Invitation link: /join/:token */
export function Join() {
  const { token = '' } = useParams()
  const nav = useNavigate()
  const { session, signUpLive, verifySignUpCode, resendSignUpCode } = useStore()
  type Info = { valid: boolean; email?: string; name?: string; workspace?: string; role?: string; inviter?: string; status?: string; expires_at?: string }
  const [info, setInfo] = useState<Info | null>(null)
  const [name, setName] = useState('')
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [step, setStep] = useState<'form' | 'confirm'>('form')
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [left, setLeft] = useState(0)
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(l => l - 1), 1000); return () => clearTimeout(t) }, [left])
  useEffect(() => {
    if (!/^[0-9a-f-]{36}$/i.test(token)) { setInfo({ valid: false }); return }
    supabase.rpc('invite_info_oneos', { p_token: token }).then(({ data }) => { const d = (data ?? { valid: false }) as Info; setInfo(d); setName(d.name ?? '') }, () => setInfo({ valid: false }))
  }, [token])
  useEffect(() => { if (session?.mode === 'live') nav('/start', { replace: true }) }, [session, nav])
  const bizName = info?.workspace ? WORKSPACES.find(w => w.id === info.workspace)?.name ?? info.workspace : ''
  const create = async () => {
    setErr('')
    if (name.trim().length < 2) { setErr('Add your name.'); return }
    if (pw.length < 8) { setErr('Use at least 8 characters for the password.'); return }
    setBusy(true); const e = await signUpLive(name, info!.email!, pw, true); setBusy(false)
    if (e === CONFIRM_EMAIL) { setStep('confirm'); setLeft(60); return }
    if (e && /already/i.test(e)) { setErr('An account already uses this email. Sign in instead — the invitation is applied automatically.'); return }
    if (e) setErr(e)
  }
  const confirm = async () => {
    setErr('')
    if (code.length < 6) { setErr('Enter the 6-digit code from the email.'); return }
    setBusy(true); const e = await verifySignUpCode(info!.email!, code); setBusy(false)
    if (e) setErr(e)
  }
  if (!info) return <div className="boot" aria-busy="true"><span className="fp busy" /></div>
  if (!info.valid) return (
    <div className="auth center"><div className="box">
      <Brand />
      <span className="fp" style={{ background: 'var(--one-vimex-soft)', color: 'var(--one-vimex)' }}><Icon name="clock" size={40} /></span>
      <h1 className="t-heading">{info.status === 'accepted' ? 'Invitation already used' : 'This invitation isn’t valid'}</h1>
      <p className="muted" style={{ margin: 0 }}>{info.status === 'accepted' ? 'This invitation has been accepted. Sign in with your email to continue.' : 'It may have expired or been cancelled. Ask the person who invited you to send a new one.'}</p>
      <Link to="/sign-in" className="btn block">Go to sign in</Link>
    </div></div>
  )
  return (
    <div className="auth">
      <HeroSide title={`Join ${bizName} on ONE OS.`} body={`${info.inviter} invited you as ${info.role}. You’ll see ${bizName}’s tasks, approvals, calendar and messages.`} />
      <section className="side">
        <h2 className="t-heading">{step === 'form' ? 'Create your account' : 'Confirm your email'}</h2>
        <div className="row"><span className="ic" style={toneVars((info.workspace ?? 'hq') as WsId)}><Icon name="users" size={20} duo /></span><span className="txt"><span className="t-strong">{bizName} · {info.role}</span><span className="t-cap muted">Invited by {info.inviter} · valid until {new Date(info.expires_at!).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></span></div>
        {step === 'form' ? (
          <form className="auth-form" onSubmit={e => { e.preventDefault(); void create() }} noValidate>
            <div className="input"><label htmlFor="jn">Your name</label><input id="jn" autoComplete="name" value={name} onChange={e => { setName(e.target.value); setErr('') }} /></div>
            <div className="input"><label htmlFor="je">Email</label><input id="je" type="email" value={info.email} disabled /></div>
            <div className="input"><label htmlFor="jp">Choose a password</label>
              <div className="pw-wrap"><input id="jp" type={show ? 'text' : 'password'} autoComplete="new-password" value={pw} onChange={e => { setPw(e.target.value); setErr('') }} />
                <button type="button" className="pw-eye" onClick={() => setShow(v => !v)} aria-label={show ? 'Hide password' : 'Show password'}><Icon name={show ? 'eye' : 'lock'} size={20} /></button></div>
              <span className="t-cap muted">At least 8 characters. Only you will know it.</span></div>
            <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)', minHeight: 17 }}>{err}</span>
            <button className="btn block" disabled={busy}>{busy ? 'Creating…' : 'Create account and join'}</button>
            <Consent action="creating an account" />
          </form>
        ) : (
          <form className="auth-form" onSubmit={e => { e.preventDefault(); void confirm() }} noValidate>
            <p className="muted" style={{ margin: 0 }}>We sent a 6-digit code to <b>{info.email}</b>.</p>
            <div className="input"><label htmlFor="jc">Code</label><input id="jc" className="otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={10} autoFocus value={code} onChange={e => { setCode(e.target.value.replace(/[^0-9]/g, '')); setErr('') }} placeholder="••••••" /></div>
            <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)', minHeight: 17 }}>{err}</span>
            <button className="btn block" disabled={busy}>{busy ? 'Confirming…' : 'Confirm and join'}</button>
            <div className="otp-links"><button type="button" className="t-strong" disabled={left > 0} style={{ opacity: left > 0 ? .5 : 1 }} onClick={async () => { const e = await resendSignUpCode(info.email!); if (e) setErr(e); else setLeft(60) }}>{left > 0 ? `Resend in 0:${String(left).padStart(2, '0')}` : 'Send a new code'}</button><span className="t-cap muted">Check spam if it doesn’t arrive.</span></div>
          </form>
        )}
        <div style={{ marginTop: 'auto' }}><Link to="/sign-in" className="t-strong">I already have an account — sign in</Link></div>
      </section>
    </div>
  )
}

export function Recover() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const send = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr('Enter the email you sign in with.'); return }
    setBusy(true); setErr('')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase())
    setBusy(false)
    if (error) setErr(errText(error)); else setSent(true)
  }
  return (
    <div className="auth center">
      <div className="box" style={{ alignItems: 'stretch', textAlign: 'left' }}>
        <Brand />
        <h1 className="t-heading">Reset your password</h1>
        {sent ? <>
          <p className="muted" style={{ margin: 0 }}>If an account uses <b>{email}</b>, a reset link is on its way. The link opens the Jetsetterss studio, where you set a new password — it works for ONE OS too.</p>
          <Link to="/sign-in" className="btn block">Back to sign in</Link>
        </> : <>
          <p className="muted" style={{ margin: 0 }}>ONE OS and the Jetsetterss studio share one account, so one reset covers both.</p>
          <form className="auth-form" onSubmit={e => { e.preventDefault(); void send() }} noValidate>
            <div className="input"><label htmlFor="rem">Email</label><input id="rem" type="email" autoComplete="email" value={email} onChange={e => { setEmail(e.target.value); setErr('') }} /></div>
            <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)', minHeight: 17 }}>{err}</span>
            <button className="btn block" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
          </form>
          <Link to="/sign-in" className="btn secondary block">Back to sign in</Link>
        </>}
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
