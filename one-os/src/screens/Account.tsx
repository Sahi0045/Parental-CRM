import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Badge, Card, CardHead, Chip, Field, Hero, Row, Tile, Toggle } from '../components/ui'
import { WORKSPACES, toneVars } from '../data/workspaces'
import { useStore, type Theme } from '../store'
import { deviceName } from './Auth'

function ToggleRow({ label, sub, init = true }: { label: string; sub: string; init?: boolean }) {
  const [on, setOn] = useState(init)
  return <div className="trow"><span><span className="t-strong" style={{ display: 'block' }}>{label}</span><span className="t-cap muted">{sub}</span></span><Toggle label={label} on={on} onChange={setOn} /></div>
}

export function Settings() {
  const { theme, setTheme, signOut } = useStore()
  const nav = useNavigate()
  return (
    <>
      <Hero title="Settings" sub="Appearance, notifications, ONE AI and privacy" />
      <div className="grid cols-3" style={{ ['--cols' as string]: 'repeat(3, minmax(0,1fr))' }}>
        <div className="col">
          <Card><CardHead title="Appearance" sub="Applies on every device you sign in to" />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{(['system', 'light', 'dark'] as Theme[]).map(t => <Chip key={t} active={theme === t} onClick={() => setTheme(t)}>{t === 'system' ? 'Match device' : t[0].toUpperCase() + t.slice(1)}</Chip>)}</div>
          </Card>
          <Card><CardHead title="Notifications" />
            <ToggleRow label="Approvals" sub="Always, with sound" /><ToggleRow label="Daily brief at 8:00" sub="From ONE AI" /><ToggleRow label="Quiet hours 22:00–7:00" sub="Only P1 alerts break through" /><ToggleRow label="Wear OS mirroring" sub="Approvals and alerts on your watch" init={false} />
          </Card>
        </div>
        <div className="col">
          <Card tone="jetsetterss"><CardHead title="ONE AI permissions" sub="What Gemini may do on your behalf" />
            <ToggleRow label="Read business data" sub="Summaries and briefs" /><ToggleRow label="Read email and WhatsApp" sub="To draft replies" /><ToggleRow label="Draft replies" sub="Never sends without you" /><ToggleRow label="Read Personal workspace" sub="Off keeps goals and journal private" init={false} /><ToggleRow label="Phone automations" sub="Gemini routines on Pixel" />
          </Card>
        </div>
        <div className="col">
          <Card><CardHead title="Account" />
            <Row title="Profile" sub="Name, photo, contact" icon="user" to="/profile" />
            <Row title="Security" sub="Passkeys, devices, recovery" icon="shield" to="/profile/security" />
            <Row title="Connections" sub="Google, WhatsApp, Slack" icon="link" to="/profile/connections" />
            <Row title="Devices" sub="Pixel, Gemini, Wear OS" icon="phone" to="/connect" />
            <Row title="Admin · roles and audit" sub="Founder only" icon="lock" to="/admin/security" />
          </Card>
          <Card><Field k="Version" v="ONE OS 3.0 · demo" /><Field k="Data" v="Illustrative sample" />
            <button className="btn secondary block" onClick={() => { signOut(); nav('/signed-out') }}><Icon name="logout" size={18} />Sign out</button></Card>
        </div>
      </div>
    </>
  )
}

function ProfileHeader() {
  const { profile, session } = useStore()
  return (
    <Card tone="personal" style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
      <Tile tone="personal" size={88} round><span className="t-heading">{profile.name[0]}</span></Tile>
      <div style={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <h1 className="t-heading">{profile.name}</h1><span className="muted">{profile.title}</span>
        <span className="t-cap muted">{profile.city} · signed in on {session?.device ?? deviceName()}</span>
      </div>
      <Link className="btn secondary" to="/profile/edit">Edit profile</Link>
    </Card>
  )
}

export function Profile() {
  const { signOut } = useStore()
  const nav = useNavigate()
  return (
    <>
      <ProfileHeader />
      <div className="grid cols-2" style={{ ['--cols' as string]: 'minmax(0,1.3fr) minmax(0,1fr)' }}>
        <div className="col"><Card><CardHead title="Your workspaces" sub="One sign-in, a different role in each" to="/profile/workspaces" />
          {WORKSPACES.map(w => <Row key={w.id} title={w.name} sub={w.line} meta={<Badge tone={w.id}>{w.role}</Badge>} icon={w.icon} tone={w.id} to={w.home} />)}
        </Card></div>
        <div className="col"><Card><CardHead title="Account" />
          <Row title="Security" sub="2 passkeys · 3 devices" icon="shield" to="/profile/security" />
          <Row title="Connections" sub="4 connected" icon="link" to="/profile/connections" />
          <Row title="Settings" sub="Appearance and AI" icon="sliders" to="/settings" />
          <Row title="Personal workspace" sub="Private" icon="lock" tone="personal" to="/me" />
          <button className="btn secondary block" style={{ marginTop: 8 }} onClick={() => { signOut(); nav('/signed-out') }}><Icon name="logout" size={18} />Sign out</button>
        </Card></div>
      </div>
    </>
  )
}

export function ProfileEdit() {
  const { profile, setProfile, toast } = useStore()
  const nav = useNavigate()
  const [p, setP] = useState(profile)
  const [err, setErr] = useState('')
  const f = (k: keyof typeof p, label: string, multi = false) => (
    <div className="input"><label htmlFor={k}>{label}</label>
      {multi ? <textarea id={k} rows={3} value={p[k]} onChange={e => setP({ ...p, [k]: e.target.value })} /> : <input id={k} value={p[k]} onChange={e => setP({ ...p, [k]: e.target.value })} />}</div>
  )
  return (
    <>
      <Hero title="Edit profile" sub="Shown to people in your workspaces"><Link className="chip" to="/profile">Cancel</Link></Hero>
      <Card style={{ maxWidth: 760 }}>
        <form style={{ display: 'flex', flexDirection: 'column', gap: 16 }} onSubmit={e => { e.preventDefault(); if (!p.name.trim()) { setErr('Name can’t be empty.'); return } setProfile(p); toast('Profile saved'); nav('/profile') }}>
          {f('name', 'Name')}{err && <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)' }}>{err}</span>}
          {f('title', 'Title')}{f('email', 'Work email')}{f('city', 'City')}{f('bio', 'About', true)}
          <div style={{ display: 'flex', gap: 10 }}><button className="btn" type="submit">Save</button><Link className="btn secondary" to="/profile">Cancel</Link></div>
        </form>
      </Card>
    </>
  )
}

export function ProfileSecurity() {
  const { toast, session } = useStore()
  const [codes, setCodes] = useState(false)
  const [others, setOthers] = useState(true)
  return (
    <>
      <Hero title="Security" sub="Passkeys, devices and recovery" />
      <div className="grid cols-3" style={{ ['--cols' as string]: 'repeat(3, minmax(0,1fr))' }}>
        <div className="col"><Card><CardHead title="Passkeys" sub="No passwords on this account" />
          <Row title="Pixel 10 Pro" sub="Fingerprint · Google Password Manager" icon="finger" tone="good" meta="Primary" />
          <Row title="MacBook" sub="Touch ID · iCloud Keychain" icon="finger" meta="Added Nov 2" />
          <button className="btn secondary" onClick={() => toast('Add passkey — demo')}><Icon name="plus" size={18} />Add passkey</button>
        </Card></div>
        <div className="col"><Card><CardHead title="Signed-in devices" />
          <Row title={session?.device ?? deviceName()} sub="This device · now" icon="phone" tone="good" meta="Current" />
          {others && <><Row title="MacBook · Chrome" sub="Hyderabad · 2 h ago" icon="grid" /><Row title="Pixel Watch 3" sub="Approvals only" icon="clock" /></>}
          {others && <button className="btn secondary" onClick={() => { setOthers(false); toast('Signed out of other devices') }}>Sign out other devices</button>}
        </Card></div>
        <div className="col"><Card><CardHead title="Recovery" />
          <ToggleRow label="Fingerprint for approvals" sub="Money, contracts, access" />
          <ToggleRow label="Recovery contact" sub="Arjun K." />
          <button className="btn secondary" onClick={() => setCodes(c => !c)}>{codes ? 'Hide recovery codes' : 'Show recovery codes'}</button>
          {codes && <div className="textbox num" style={{ fontFamily: 'ui-monospace, monospace' }}>{['4F2K-91QX', '7HMD-20LA', 'Q8ZP-55TN', 'B3VW-6ERC', 'N0YJ-7GSU'].join('  ')}<span className="t-cap muted">Sample codes for the demo.</span></div>}
        </Card></div>
      </div>
    </>
  )
}

export function ProfileWorkspaces() {
  const { toast } = useStore()
  const [home, setHome] = useState(localStorage.getItem('one.home') || '/hq')
  return (
    <>
      <Hero title="Workspaces" sub="Your role, default start and alerts per workspace" />
      <Card>{WORKSPACES.map(w => (
        <div key={w.id} className="trow" style={{ flexWrap: 'wrap' }}>
          <Row title={w.name} sub={w.role} icon={w.icon} tone={w.id} />
          <Chip active={home === w.home} onClick={() => { setHome(w.home); localStorage.setItem('one.home', w.home); toast(`${w.name} is now your start page`) }}>{home === w.home ? 'Start page' : 'Make start page'}</Chip>
        </div>
      ))}</Card>
    </>
  )
}

const CONNS: [string, string, string, boolean][] = [['Google Workspace', 'Mail, Calendar, Drive', 'msg', true], ['Gemini', 'ONE AI on Pixel', 'sparkle', true], ['WhatsApp Business', '4 business numbers', 'phone', true], ['Slack', 'NivixPe workspace', 'users', true], ['LinkedIn', 'Not connected', 'link', false], ['Tally', 'Accounting · not connected', 'rupee', false]]
export function ProfileConnections() {
  const { toast } = useStore()
  const [on, setOn] = useState(CONNS.map(c => c[3]))
  return (
    <>
      <Hero title="Connections" sub="Apps ONE OS can read from. You can disconnect any time." />
      <Card>{CONNS.map(([t, s, i], k) => (
        <div key={t} className="trow"><Row title={t} sub={on[k] ? s.replace('Not connected', 'Connected') : s.includes('Not') ? s : 'Disconnected'} icon={i} tone={on[k] ? 'good' : undefined} />
          <button className={`btn ${on[k] ? 'secondary' : ''}`} onClick={() => { setOn(o => o.map((x, j) => j === k ? !x : x)); toast(`${t} ${on[k] ? 'disconnected' : 'connected'} (demo)`) }}>{on[k] ? 'Disconnect' : 'Connect'}</button></div>
      ))}</Card>
    </>
  )
}

export function Connect() {
  const native = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
  return (
    <>
      <Hero title="Connect" sub="Your Pixel, Gemini and watch, working with ONE OS" />
      <div className="grid cols-3" style={{ ['--cols' as string]: 'repeat(3, minmax(0,1fr))' }}>
        <div className="col"><Card kind="fixed" style={toneVars('jetsetterss')}>
          <Icon name="phone" size={40} /><h2 className="t-title">{native ? deviceName() : 'Pixel 10 Pro'}</h2>
          <span style={{ opacity: .85 }}>{native ? 'This app is running on this phone.' : 'Install the ONE OS app on your Pixel to link it.'}</span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><span className="chip soft">Widgets</span><span className="chip soft">Approvals</span><span className="chip soft">Passkey</span></div>
        </Card></div>
        <div className="col"><Card tone="jetsetterss"><CardHead title="Gemini" sub="“Hey Google, ask ONE OS…”" />
          <ToggleRow label="Morning brief" sub="Read aloud at 8:00" /><ToggleRow label="Voice approvals" sub="Still needs fingerprint" /><ToggleRow label="Routines" sub="Drive mode → trip summaries" init={false} />
          <Link className="chip" to="/voice">Try voice</Link>
        </Card></div>
        <div className="col"><Card><CardHead title="Wear OS" sub="Pixel Watch 3" />
          <Field k="Status" v="Paired" /><Field k="Shows" v="Approvals, next meeting, alerts" />
          <ToggleRow label="Tap to approve" sub="Under ₹50K, with wrist unlock" init={false} />
        </Card></div>
      </div>
    </>
  )
}
