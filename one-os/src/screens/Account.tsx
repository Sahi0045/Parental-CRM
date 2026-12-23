import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Sheet, Toggle } from '../components/ui'
import { appVersionLabel, useRelease } from '../lib/release'
import { WORKSPACES, toneVars, type Tone } from '../data/workspaces'
import { useStore, type Theme } from '../store'
import { useApprovals } from './Work'
import { deviceName } from './Auth'
import { tap } from '../native'
import { supabase, fire, errText } from '../lib/supabase'
import { invalidateAll, useLive } from '../lib/live'

/* =========================================================
   Grouped list building blocks
   ========================================================= */
export function Group({ title, foot, children, id }: { title?: string; foot?: string; children: ReactNode; id?: string }) {
  return (
    <section className="sg" id={id}>
      {title && <h2 className="sg-title">{title}</h2>}
      <div className="sg-list">{children}</div>
      {foot && <p className="sg-foot">{foot}</p>}
    </section>
  )
}

interface RowProps { icon: string; tone?: Tone; label: ReactNode; sub?: ReactNode; value?: ReactNode; to?: string; onClick?: () => void; control?: ReactNode; danger?: boolean; check?: boolean }
export function SRow({ icon, tone = 'hq', label, sub, value, to, onClick, control, danger, check }: RowProps) {
  const inner = (
    <>
      <span className="sg-ic" style={toneVars(danger ? 'critical' : tone)}><Icon name={icon} size={20} duo /></span>
      <span className="sg-txt"><span className="sg-label">{label}</span>{sub && <span className="sg-sub">{sub}</span>}</span>
      {value != null && <span className="sg-val">{value}</span>}
      {control}
      {check && <span className="sg-check"><Icon name="check" size={16} weight="bold" /></span>}
      {(to || onClick) && !control && !check && <span className="sg-chev"><Icon name="chevr" size={18} /></span>}
    </>
  )
  const cls = `sg-row ${danger ? 'danger' : ''}`
  if (to) return <Link className={cls} to={to} onClick={() => tap()}>{inner}</Link>
  if (onClick) return <button className={cls} onClick={() => { tap(); onClick() }}>{inner}</button>
  return <div className={cls}>{inner}</div>
}

function SToggle({ icon, tone, label, sub, init = true, onChange }: { icon: string; tone?: Tone; label: string; sub?: string; init?: boolean; onChange?: (v: boolean) => void }) {
  const [on, setOn] = useState(init)
  const set = (v: boolean) => { tap(); setOn(v); onChange?.(v) }
  return <SRow icon={icon} tone={tone} label={label} sub={sub} control={<Toggle label={label} on={on} onChange={set} />} />
}

function Confirm({ title, body, cta, danger, onYes, onClose }: { title: string; body: string; cta: string; danger?: boolean; onYes: () => void; onClose: () => void }) {
  return (
    <Sheet onClose={onClose} label={title}>
      <h2 className="t-title">{title}</h2>
      <p className="muted" style={{ margin: 0 }}>{body}</p>
      <div style={{ display: 'flex', gap: 10, width: '100%' }}>
        <button className="btn secondary" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
        <button className={`btn ${danger ? 'danger' : ''}`} style={{ flex: 1 }} onClick={onYes}>{cta}</button>
      </div>
    </Sheet>
  )
}

function PageHead({ title, sub, back }: { title: string; sub?: string; back?: string }) {
  return (
    <div className="pg-head">
      {back && <Link to={back} className="pg-back" aria-label="Back"><Icon name="back" size={22} /></Link>}
      <div><h1 className="t-heading">{title}</h1>{sub && <p className="muted">{sub}</p>}</div>
    </div>
  )
}

const themeLabel = (t: Theme) => t === 'system' ? 'System' : t === 'light' ? 'Light' : 'Dark'

/* =========================================================
   Profile
   ========================================================= */
export function Profile() {
  const { profile, theme, signOut, toast, live, members } = useStore()
  const { pending } = useApprovals()
  const nav = useNavigate()
  const [out, setOut] = useState(false)
  const home = WORKSPACES.find(w => w.home === (localStorage.getItem('one.home') || '/hq'))?.name ?? 'HQ'
  const share = () => {
    const text = `${profile.name} — ${profile.title}`
    if (navigator.share) navigator.share({ title: profile.name, text }).catch(() => {})
    else navigator.clipboard?.writeText(text).then(() => toast('Contact copied'), () => toast('Couldn’t copy'))
  }
  return (
    <div className="pf-wrap">
      <aside className="pf-side">
        <section className="pf-hero">
          <div className="pf-av" style={toneVars('personal')}>
            <span>{profile.name[0]}</span>
            <Link to="/profile/edit" className="pf-cam" aria-label="Change photo"><Icon name="camera" size={16} weight="fill" /></Link>
          </div>
          <h1 className="pf-name">{profile.name}</h1>
          <p className="pf-title">{profile.title}</p>
          <span className="pf-meta"><Icon name="pin" size={14} />{profile.city}<span aria-hidden>·</span>{profile.email}</span>
          <div className="pf-stats">
            <Link to="/businesses"><b className="num">4</b><span>Businesses</span></Link>
            <Link to="/approvals"><b className="num">{pending.length}</b><span>Approvals</span></Link>
            {live ? <Link to="/profile/workspaces"><b className="num">{members.length}</b><span>Workspaces</span></Link> : <Link to="/profile/security"><b className="num">2</b><span>Passkeys</span></Link>}
          </div>
          <div className="pf-actions">
            <Link className="btn" to="/profile/edit"><Icon name="edit" size={18} />Edit profile</Link>
            <button className="btn secondary" onClick={share}><Icon name="sharenet" size={18} />Share</button>
          </div>
        </section>
        <section className="pf-roles" aria-label="Your workspaces">
          {WORKSPACES.map(w => (
            <Link key={w.id} to={w.home} className="pf-role" style={toneVars(w.id)} onClick={() => tap()}>
              <span className="pf-role-mark">{w.id === 'hq' ? <Icon name="grid" size={18} /> : w.id === 'personal' ? <Icon name="user" size={18} /> : w.short}</span>
              <b>{w.name}</b><span className="t-cap muted">{w.role}</span>
            </Link>
          ))}
        </section>
      </aside>

      <div className="pf-main">
        <Group title="Account">
          <SRow icon="user" tone="personal" label="Personal information" sub="Name, title, email, city" to="/profile/edit" />
          <SRow icon="shield" tone="good" label="Security" sub={live ? "Password, devices, reset" : "2 passkeys · 3 devices"} to="/profile/security" />
          <SRow icon="link" tone="info" label="Connected apps" sub={live ? "Email is connected" : "Google, Gemini, WhatsApp, Slack"} value={live ? undefined : "4"} to="/profile/connections" />
          <SRow icon="device" tone="jetsetterss" label="Devices" sub="Pixel, Gemini, Wear OS" to="/connect" />
        </Group>
        <Group title="Preferences">
          <SRow icon="palette" tone="nivixpe" label="Appearance" value={themeLabel(theme)} to="/settings#appearance" />
          <SRow icon="bell" tone="dine" label="Notifications" value="On" to="/settings#notifications" />
          <SRow icon="sparkle" tone="jetsetterss" label="ONE AI permissions" value="Drafts only" to="/settings#ai" />
          <SRow icon="grid" tone="vimex" label="Workspaces and start page" value={home} to="/profile/workspaces" />
        </Group>
        <Group title="Support">
          <SRow icon="help" tone="info" label="Help centre" onClick={() => toast('Help centre — coming soon')} />
          <SRow icon="lock" tone="personal" label="Privacy" sub="Personal workspace is never shared" onClick={() => toast('Privacy policy — coming soon')} />
          <SRow icon="info" label="About ONE OS" value={appVersionLabel().replace('ONE OS ', '')} />
        </Group>
        <Group>
          <SRow icon="logout" label="Sign out" danger onClick={() => setOut(true)} />
        </Group>
      </div>
      {out && <Confirm title="Sign out?" body="You’ll be signed out of every workspace on this device. Queued approvals are kept." cta="Sign out" danger onClose={() => setOut(false)} onYes={() => { signOut(); nav('/signed-out') }} />}
    </div>
  )
}

export function ProfileEdit() {
  const { profile, setProfile, toast } = useStore()
  const nav = useNavigate()
  const [p, setP] = useState(profile)
  const [err, setErr] = useState('')
  const dirty = JSON.stringify(p) !== JSON.stringify(profile)
  const save = async () => { if (!p.name.trim()) { setErr('Name can’t be empty.'); return } const e = await setProfile({ ...p, name: p.name.trim() }); if (e) { setErr(e); return } tap('success'); toast('Profile saved'); nav('/profile') }
  const field = (k: keyof typeof p, label: string, opts: { type?: string; multi?: boolean; hint?: string } = {}) => (
    <label className="sg-field">
      <span className="sg-sub">{label}</span>
      {opts.multi ? <textarea rows={3} value={p[k]} onChange={e => setP({ ...p, [k]: e.target.value })} />
        : <input type={opts.type ?? 'text'} value={p[k]} onChange={e => { setP({ ...p, [k]: e.target.value }); if (k === 'name') setErr('') }} aria-invalid={k === 'name' && !!err} />}
      {k === 'name' && err && <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)' }}>{err}</span>}
      {opts.hint && <span className="t-cap muted">{opts.hint}</span>}
    </label>
  )
  return (
    <div className="pg-narrow">
      <PageHead title="Edit profile" back="/profile" />
      <form onSubmit={e => { e.preventDefault(); void save() }} className="pg-form">
        <div className="pf-av pf-av-lg" style={toneVars('personal')}><span>{(p.name || '?')[0]}</span>
          <button type="button" className="pf-cam" aria-label="Change photo" onClick={() => toast('Photo picker — demo')}><Icon name="camera" size={16} weight="fill" /></button></div>
        <Group title="About you">{field('name', 'Name')}{field('title', 'Title')}{field('bio', 'About', { multi: true, hint: 'Shown to people in your workspaces.' })}</Group>
        <Group title="Contact">{field('email', 'Work email', { type: 'email' })}{field('phone', 'Phone', { hint: 'Used for sign-in codes. Change it in Security.' })}{field('city', 'City')}</Group>
        <div className="pg-save"><button className="btn block" type="submit" disabled={!dirty}>Save changes</button></div>
      </form>
    </div>
  )
}

export function ProfileSecurity() {
  const { toast, session, live } = useStore()
  const [busy, setBusy] = useState(false)
  if (live) return (
    <div className="pg-narrow">
      <PageHead title="Security" sub="Password, devices and recovery" back="/profile" />
      <Group title="Sign-in" foot="One account for ONE OS and the Jetsetterss studio.">
        <SRow icon="user" tone="good" label={session?.email ?? 'Your account'} sub="Email and password" />
        <SRow icon="key" tone="warning" label="Change password" sub="We email you a secure link" onClick={async () => {
          if (!session?.email) return
          const { error } = await supabase.auth.resetPasswordForEmail(session.email)
          toast(error ? errText(error) : `Reset link sent to ${session.email}`)
        }} />
      </Group>
      <Group title="Devices">
        <SRow icon="device" tone="good" label={session?.device ?? deviceName()} sub="This device · active now" value="Current" />
        <SRow icon="logout" label={busy ? 'Signing out…' : 'Sign out of all other devices'} danger onClick={async () => {
          setBusy(true); const { error } = await supabase.auth.signOut({ scope: 'others' }); setBusy(false)
          toast(error ? errText(error) : 'Signed out everywhere else')
        }} />
      </Group>
      <Group title="Coming next" foot="Passkeys and fingerprint sign-in arrive in a later update.">
        <SRow icon="finger" tone="info" label="Passkeys" value="Not yet" />
      </Group>
    </div>
  )
  const [codes, setCodes] = useState(false)
  const [others, setOthers] = useState(true)
  const [ask, setAsk] = useState(false)
  return (
    <div className="pg-narrow">
      <PageHead title="Security" sub="Passkeys, devices and recovery" back="/profile" />
      <div className="sec-score" style={toneVars('good')}><span className="sg-ic"><Icon name="shield" size={24} duo /></span><div><b>Your account is well protected</b><span className="t-cap muted">Passkeys on, fingerprint for approvals, recovery contact set.</span></div></div>
      <Group title="Passkeys" foot="Passkeys replace passwords. They live in your device’s password manager.">
        <SRow icon="finger" tone="good" label="Pixel 10 Pro" sub="Fingerprint · Google Password Manager" value="Primary" />
        <SRow icon="laptop" label="MacBook" sub="Touch ID · iCloud Keychain" value="Nov 2" />
        <SRow icon="plus" tone="info" label="Add a passkey" onClick={() => toast('Add passkey — demo')} />
      </Group>
      <Group title="Signed-in devices">
        <SRow icon="device" tone="good" label={session?.device ?? deviceName()} sub="This device · active now" value="Current" />
        {others && <><SRow icon="laptop" label="MacBook · Chrome" sub="Hyderabad · 2 h ago" /><SRow icon="watch" label="Pixel Watch 3" sub="Approvals only" /></>}
        {others && <SRow icon="logout" label="Sign out of other devices" danger onClick={() => setAsk(true)} />}
      </Group>
      <Group title="Protection">
        <SToggle icon="finger" tone="nivixpe" label="Fingerprint for approvals" sub="Money, contracts and access" />
        <SToggle icon="bell" tone="dine" label="New sign-in alerts" sub="Notify me on every new device" />
        <SToggle icon="users" tone="personal" label="Recovery contact" sub="Arjun K." />
      </Group>
      <Group title="Recovery codes" foot="Keep these somewhere safe. Each code works once.">
        <SRow icon={codes ? 'eye' : 'key'} tone="warning" label={codes ? 'Hide recovery codes' : 'Show recovery codes'} onClick={() => setCodes(c => !c)} />
        {codes && <div className="sec-codes num">{['4F2K-91QX', '7HMD-20LA', 'Q8ZP-55TN', 'B3VW-6ERC', 'N0YJ-7GSU', 'T6RA-3KPM'].map(c => <span key={c}>{c}</span>)}<span className="t-cap muted" style={{ gridColumn: '1 / -1' }}>Sample codes for the demo.</span></div>}
      </Group>
      {ask && <Confirm title="Sign out other devices?" body="Your MacBook and Pixel Watch will need to sign in again." cta="Sign out" danger onClose={() => setAsk(false)} onYes={() => { setOthers(false); setAsk(false); toast('Signed out of other devices') }} />}
    </div>
  )
}

export function ProfileWorkspaces() {
  const { toast, live, session, canSee } = useStore()
  const [home, setHome] = useState(localStorage.getItem('one.home') || '/hq')
  return (
    <div className="pg-narrow">
      <PageHead title="Workspaces" sub="Your role in each, and where the app opens" back="/profile" />
      <Group title="Start page" foot="ONE OS opens here after you sign in.">
        {WORKSPACES.filter(w => canSee(w.id)).map(w => (
          <SRow key={w.id} icon={w.icon} tone={w.id} label={w.name} sub={w.role} check={home === w.home}
            onClick={() => { setHome(w.home); localStorage.setItem('one.home', w.home); if (live && session?.userId) fire(supabase.from('profiles_oneos').update({ home_path: w.home }).eq('id', session.userId)); toast(`${w.name} is now your start page`) }} />
        ))}
      </Group>
      <Group title="Alerts by workspace">
        {WORKSPACES.filter(w => w.id !== 'personal').map(w => <SToggle key={w.id} icon="bell" tone={w.id} label={w.name} sub={w.id === 'hq' ? 'Cross-business alerts' : 'Approvals and P1 alerts'} />)}
      </Group>
    </div>
  )
}

const CONNS: [string, string, string, boolean, Tone][] = [
  ['Google Workspace', 'Mail, Calendar, Drive', 'msg', true, 'info'], ['Gemini', 'ONE AI on Pixel', 'sparkle', true, 'jetsetterss'],
  ['WhatsApp Business', '4 business numbers', 'phone', true, 'good'], ['Slack', 'NivixPe workspace', 'users', true, 'nivixpe'],
  ['LinkedIn', 'Posts and messages', 'link', false, 'info'], ['Tally', 'Accounting', 'rupee', false, 'vimex'],
]
export function ProfileConnections() {
  const { toast, live } = useStore()
  if (live) return (
    <div className="pg-narrow">
      <PageHead title="Connected apps" sub="What ONE OS is connected to today" back="/profile" />
      <Group title="Connected">
        <SRow icon="msg" tone="good" label="Email (Resend)" sub="Replies, access and approval emails" value="On" />
        <SRow icon="bank" tone="good" label="Supabase" sub="Your data, accounts and live updates" value="On" />
      </Group>
      <Group title="Coming next" foot="These need their own accounts and keys before they can connect.">
        {([['Google Workspace', 'Mail, Calendar, Drive', 'cal'], ['Gemini', 'ONE AI on Pixel', 'sparkle'], ['WhatsApp Business', 'Replies from the inbox', 'phone'], ['Slack', 'Team messages', 'users'], ['Tally', 'Accounting', 'rupee']] as const).map(([t, sub, i]) => <SRow key={t} icon={i} tone="info" label={t} sub={sub} value="Not yet" />)}
      </Group>
    </div>
  )
  const [on, setOn] = useState(CONNS.map(c => c[3]))
  const row = (k: number) => {
    const [t, s, i, , tone] = CONNS[k]
    return <SRow key={t} icon={i} tone={tone} label={t} sub={on[k] ? s : 'Not connected'}
      control={<button className={`sg-btn ${on[k] ? '' : 'primary'}`} onClick={() => { tap(); setOn(o => o.map((x, j) => j === k ? !x : x)); toast(`${t} ${on[k] ? 'disconnected' : 'connected'} (demo)`) }}>{on[k] ? 'Disconnect' : 'Connect'}</button>} />
  }
  return (
    <div className="pg-narrow">
      <PageHead title="Connected apps" sub="Apps ONE OS can read from. Disconnect any time." back="/profile" />
      <Group title="Connected">{CONNS.map((_, k) => on[k] ? row(k) : null)}</Group>
      <Group title="Available">{CONNS.map((_, k) => !on[k] ? row(k) : null)}{on.every(Boolean) && <SRow icon="check" tone="good" label="Everything is connected" />}</Group>
    </div>
  )
}

export function Connect() {
  const native = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
  return (
    <div className="pg-narrow">
      <PageHead title="Devices" sub="Your Pixel, Gemini and watch, working with ONE OS" back="/profile" />
      <Group title="This phone">
        <SRow icon="device" tone="good" label={native ? deviceName() : 'Pixel 10 Pro'} sub={native ? 'ONE OS app installed on this phone' : 'Install the ONE OS app to link it'} value={native ? 'Linked' : undefined} />
        <SToggle icon="grid" tone="jetsetterss" label="Home-screen widgets" sub="Approvals, today, business pulse" />
        <SToggle icon="finger" tone="nivixpe" label="Approve from notifications" sub="Fingerprint required" />
      </Group>
      <Group title="Gemini" foot="Say “Hey Google, ask ONE OS…” on your Pixel.">
        <SToggle icon="sun" tone="vimex" label="Morning brief" sub="Read aloud at 8:00" />
        <SToggle icon="mic" tone="jetsetterss" label="Voice approvals" sub="Still needs your fingerprint" />
        <SToggle icon="zap" tone="dine" label="Routines" sub="Drive mode → trip summaries" init={false} />
        <SRow icon="mic" tone="info" label="Try voice now" to="/voice" />
      </Group>
      <Group title="Wear OS">
        <SRow icon="watch" label="Pixel Watch 3" sub="Approvals, next meeting, alerts" value="Paired" />
        <SToggle icon="checksq" tone="good" label="Tap to approve on watch" sub="Under ₹50K, with wrist unlock" init={false} />
      </Group>
    </div>
  )
}

/* =========================================================
   Settings
   ========================================================= */
type Item = { key: string; el: ReactNode }
/** Installed Android version and whether an update is waiting. */
function AppVersionRow() {
  const { rel, installed, update } = useRelease()
  const sub = installed
    ? (update ? `Installed ${installed.version} · ${rel?.version} is ready to install` : `Installed ${installed.version} · up to date`)
    : rel ? `Latest version ${rel.version} · download or update` : 'Download ONE OS for Android'
  return <SRow icon="download" tone={update ? 'good' : 'jetsetterss'} label="Android app" sub={sub} value={update ? <span className="ub-badge">Update</span> : undefined} to="/download" />
}

export function Settings() {
  const { theme, setTheme, signOut, toast, live, isFounder, session } = useStore()
  const [sampleAct, setSampleAct] = useState<'load' | 'clear' | null>(null)
  const [testing, setTesting] = useState(false)
  const prefsQ = useLive('myprefs', () => supabase.from('profiles_oneos').select('prefs').eq('id', session?.userId ?? ''), { tables: ['profiles_oneos'], enabled: live && !!session?.userId })
  const logQ = useLive('maillog', () => supabase.from('email_log_oneos').select('status, kind, detail, created_at').order('created_at', { ascending: false }).limit(1), { tables: ['email_log_oneos'], enabled: live && isFounder })
  const prefs = (prefsQ.rows[0]?.prefs ?? {}) as { email_alerts?: boolean; signin_alerts?: boolean; reminders?: boolean; app_updates?: boolean }
  const lastMail = logQ.rows[0] as { status: string; detail: string | null; created_at: string } | undefined
  const mailStatus = !lastMail ? 'Not used yet' : lastMail.status === 'sent' ? 'Working' : lastMail.status === 'skipped' ? 'Not set up' : 'Last email failed'
  const setPref = (k: 'email_alerts' | 'signin_alerts' | 'reminders' | 'app_updates') => (v: boolean) => { if (session?.userId) { const next = { ...prefs, [k]: v }; fire(supabase.from('profiles_oneos').update({ prefs: next }).eq('id', session.userId)); prefsQ.reload() } }
  const setEmailPref = setPref('email_alerts')
  const testMail = async () => {
    setTesting(true)
    const { data, error } = await supabase.functions.invoke('oneos-mail', { body: { kind: 'test' } })
    setTesting(false); logQ.reload()
    if (error) { toast(errText(error)); return }
    toast(data?.ok ? `Test email sent to ${data.to}` : data?.error ?? 'Couldn’t send')
  }
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [out, setOut] = useState(false)
  const [reset, setReset] = useState(false)
  useEffect(() => { const id = location.hash.slice(1); if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350) }, [])

  const sections: { id: string; title: string; icon: string; tone: Tone; foot?: string; items: Item[] }[] = [
    { id: 'notifications', title: 'Notifications', icon: 'bell', tone: 'dine', items: [
      { key: 'approvals alerts', el: <SToggle icon="checksq" tone="nivixpe" label="Approvals" sub="Always, with sound" /> },
      { key: 'daily brief 8:00', el: <SToggle icon="sun" tone="vimex" label="Daily brief at 8:00" sub="From ONE AI" /> },
      { key: 'quiet hours night', el: <SToggle icon="moon" tone="personal" label="Quiet hours" sub="22:00–7:00 · only P1 alerts break through" /> },
      { key: 'wear os watch mirroring', el: <SToggle icon="watch" tone="info" label="Mirror to watch" sub="Approvals and alerts on Wear OS" init={false} /> },
      ...(live && prefsQ.loaded ? [
        { key: 'email me approvals access tasks', el: <SToggle icon="msg" tone="jetsetterss" label="Email me" sub="Tasks assigned to me, approvals, access" init={prefs.email_alerts !== false} onChange={setEmailPref} /> },
        { key: 'reminders email due meeting', el: <SToggle icon="clock" tone="vimex" label="Reminder emails" sub="Tasks due in a day, meetings in 30 min, waiting approvals" init={prefs.reminders !== false} onChange={setPref('reminders')} /> },
        { key: 'app update android version email', el: <SToggle icon="download" tone="nivixpe" label="App update emails" sub="Email me when a new Android version is out" init={prefs.app_updates !== false} onChange={setPref('app_updates')} /> },
        { key: 'sign-in alerts security email', el: <SToggle icon="shield" tone="good" label="Sign-in alerts" sub="Email me when my account signs in" init={prefs.signin_alerts !== false} onChange={setPref('signin_alerts')} /> },
      ] : []),
    ] },
    { id: 'ai', title: 'ONE AI', icon: 'sparkle', tone: 'jetsetterss', foot: 'ONE AI never moves money and never sends anything without your OK.', items: [
      { key: 'read business data', el: <SToggle icon="grid" tone="hq" label="Read business data" sub="Summaries and briefs" /> },
      { key: 'read email whatsapp', el: <SToggle icon="msg" tone="info" label="Read email and WhatsApp" sub="To draft replies" /> },
      { key: 'draft replies', el: <SToggle icon="edit" tone="jetsetterss" label="Draft replies" sub="You review every draft" /> },
      { key: 'personal workspace private', el: <SToggle icon="lock" tone="personal" label="Read Personal workspace" sub="Off keeps goals and journal private" init={false} /> },
      { key: 'phone automations routines', el: <SToggle icon="zap" tone="dine" label="Phone automations" sub="Gemini routines on Pixel" /> },
    ] },
    { id: 'general', title: 'General', icon: 'globe', tone: 'info', items: [
      { key: 'language english', el: <SRow icon="globe" tone="info" label="Language" value="English (India)" onClick={() => toast('More languages coming soon')} /> },
      { key: 'currency rupee inr', el: <SRow icon="rupee" tone="good" label="Currency" value="₹ INR · lakh/crore" /> },
      { key: 'start page workspaces', el: <SRow icon="grid" tone="vimex" label="Workspaces and start page" to="/profile/workspaces" /> },
      { key: 'devices pixel gemini', el: <SRow icon="device" tone="jetsetterss" label="Devices" sub="Pixel, Gemini, Wear OS" to="/connect" /> },
    ] },
    { id: 'privacy', title: 'Privacy and security', icon: 'shield', tone: 'good', items: [
      { key: 'security passkeys', el: <SRow icon="shield" tone="good" label="Security and passkeys" to="/profile/security" /> },
      { key: 'connected apps', el: <SRow icon="link" tone="info" label="Connected apps" to="/profile/connections" /> },
      { key: 'admin roles audit', el: <SRow icon="lock" tone="nivixpe" label="Roles and audit log" sub="Founder only" to="/admin/security" /> },
    ] },
    ...(live ? [{ id: 'data', title: 'Data and access', icon: 'folder', tone: 'vimex' as Tone, items: [
      { key: 'android app download update apk version', el: <AppVersionRow /> },
      { key: 'account signed in live', el: <SRow icon="user" tone="good" label="Signed in" sub={session?.email} value={<span className="mode-pill" style={toneVars('good')}><i />Live</span>} /> },
      ...(isFounder ? [
        { key: 'people access members team', el: <SRow icon="users" tone="nivixpe" label="Team" sub="Invite people, roles, workload" to="/settings/people" /> },
        { key: 'email resend status', el: <SRow icon="msg" tone={mailStatus === 'Working' ? 'good' : mailStatus === 'Not used yet' ? 'info' : 'warning'} label="Email (Resend)" sub={lastMail?.status !== 'sent' && lastMail?.detail ? lastMail.detail : 'Replies, access and approval emails'} value={mailStatus} /> },
        { key: 'send test email', el: <SRow icon="send" tone="info" label={testing ? 'Sending…' : 'Send a test email'} sub="To your own address" onClick={() => { if (!testing) void testMail() }} /> },
      ] : []),
    ] }] : []),
    { id: 'about', title: 'About', icon: 'info', tone: 'hq', items: [
      { key: 'version', el: <SRow icon="info" label="Version" value={appVersionLabel()} /> },
      { key: 'data mode', el: <SRow icon="file" label="Data" value={live ? 'Your Supabase project' : 'Demo on this device'} /> },
      { key: 'privacy notice data protection dpdp', el: <SRow icon="shield" label="Privacy notice" sub="What ONE OS collects and your rights" to="/privacy" /> },
      { key: 'terms of use', el: <SRow icon="file" label="Terms of use" to="/terms" /> },
      ...(!live ? [{ key: 'reset demo data clear', el: <SRow icon="history" tone="warning" label="Reset demo data" sub="Clears your edits on this device" onClick={() => setReset(true)} /> }] : []),
    ] },
  ]
  const ql = q.trim().toLowerCase()
  const themeMatch = !ql || 'appearance theme dark light mode'.includes(ql) || ql.split(' ').some(w => 'appearance theme dark light mode'.includes(w))
  const filtered = sections.map(s => ({ ...s, items: s.items.filter(i => !ql || (s.title + ' ' + i.key).toLowerCase().includes(ql)) })).filter(s => s.items.length)

  return (
    <div className="st-wrap">
      <nav className="st-nav" aria-label="Settings sections">
        {[{ id: 'appearance', title: 'Appearance', icon: 'palette', tone: 'nivixpe' as Tone }, ...sections].map(s => (
          <a key={s.id} href={`#${s.id}`} onClick={e => { e.preventDefault(); document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>
            <span className="sg-ic" style={toneVars(s.tone)}><Icon name={s.icon} size={18} duo /></span>{s.title}
          </a>
        ))}
      </nav>
      <div className="st-main">
        <PageHead title="Settings" />
        <label className="st-search"><Icon name="search" size={20} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search settings" aria-label="Search settings" />{q && <button type="button" onClick={() => setQ('')} aria-label="Clear search"><Icon name="x" size={18} /></button>}</label>

        {themeMatch && (
          <Group title="Appearance" id="appearance" foot="Applies on every device you sign in to.">
            <div className="th-pick" role="radiogroup" aria-label="Theme">
              {(['system', 'light', 'dark'] as Theme[]).map(t => (
                <button key={t} role="radio" aria-checked={theme === t} className={`th-opt ${theme === t ? 'on' : ''}`} onClick={() => { tap(); setTheme(t) }}>
                  <span className={`th-prev ${t}`}><span className="th-l"><i /><i /><i /></span>{t === 'system' && <span className="th-r"><i /><i /><i /></span>}</span>
                  <span className="th-name"><span className="th-radio" />{themeLabel(t)}</span>
                </button>
              ))}
            </div>
          </Group>
        )}
        {filtered.map(s => <Group key={s.id} id={s.id} title={s.title} foot={s.foot}>{s.items.map(i => <Fragment key={i.key}>{i.el}</Fragment>)}</Group>)}
        {ql && !themeMatch && filtered.length === 0 && <p className="muted st-none">No settings match “{q}”.</p>}
        {!ql && <Group><SRow icon="logout" label="Sign out" danger onClick={() => setOut(true)} /></Group>}
      </div>
      {out && <Confirm title="Sign out?" body="You’ll be signed out of every workspace on this device. Queued approvals are kept." cta="Sign out" danger onClose={() => setOut(false)} onYes={() => { signOut(); nav('/signed-out') }} />}
      {sampleAct && <Confirm title={sampleAct === 'load' ? 'Load sample data?' : 'Remove sample data?'}
        body={sampleAct === 'load' ? 'Adds illustrative rows to every business, flagged as samples. Anyone with access to a business will see them.' : 'Deletes every sample row. Records you or your team added stay.'}
        cta={sampleAct === 'load' ? 'Load' : 'Remove'} danger={sampleAct === 'clear'} onClose={() => setSampleAct(null)}
        onYes={async () => {
          const { error } = await supabase.rpc(sampleAct === 'load' ? 'load_sample_data_oneos' : 'clear_sample_data_oneos')
          setSampleAct(null)
          if (error) toast(errText(error)); else { invalidateAll(); toast(sampleAct === 'load' ? 'Sample data loaded' : 'Sample data removed') }
        }} />}
      {reset && <Confirm title="Reset demo data?" body="This clears your profile edits, start page, chat history and added events on this device. You stay signed in." cta="Reset" danger onClose={() => setReset(false)}
        onYes={() => { try { ['one.profile', 'one.home'].forEach(k => localStorage.removeItem(k)); sessionStorage.clear() } catch { /* ignore */ } location.reload() }} />}
    </div>
  )
}
