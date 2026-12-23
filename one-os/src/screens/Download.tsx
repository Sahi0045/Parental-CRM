import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { useStore } from '../store'
import { mb, useRelease } from '../lib/release'
import { BizPills, HeroSide } from './Auth'

/** Public page: download (or update) the ONE OS Android app. No sign-in needed. */
export function Download() {
  const { session } = useStore()
  const { rel, installed, update, apk } = useRelease()
  const notes = (rel?.notes ?? '').split('\n').map(l => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)
  const date = rel ? new Date(rel.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
  return (
    <div className="auth">
      <HeroSide title="ONE OS for Android" body="All four businesses on your phone — approvals, tasks, inbox and calendar. Sign in with the same email you use on the web."><BizPills /></HeroSide>
      <section className="side">
        <h2 className="t-heading">{installed ? (update ? 'Update available' : 'You’re up to date') : 'Get the app'}</h2>
        <p className="muted" style={{ margin: 0 }}>
          {rel ? <>Version <b className="num">{rel.version}</b> · released {date}{rel.size_bytes ? ` · ${mb(rel.size_bytes)}` : ''}</> : 'Latest version'}
          {installed && <><br />Installed on this phone: {installed.version}</>}
        </p>
        {notes.length > 0 && (
          <div className="dl-notes"><span className="t-strong">What’s new</span><ul>{notes.map(n => <li key={n}>{n}</li>)}</ul></div>
        )}
        <a className="btn block" href={apk} download="ONE-OS.apk"><Icon name="download" size={18} />{update ? 'Download the update' : 'Download for Android'}</a>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 4 }}>
          {[['download', 'Download on your phone', 'Open this page on your Android phone and tap the button'],
            ['shield', 'Allow the install', 'If Android asks, allow installs from your browser (once)'],
            ['check', 'Open the file and tap Install', 'Updating keeps you signed in — nothing is lost']].map(([i, t, s]) => (
            <div className="row" key={t}><span className="ic"><Icon name={i} size={20} /></span><span className="txt"><span className="t-strong">{t}</span><span className="t-cap muted">{s}</span></span></div>
          ))}
        </div>
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Link className="btn secondary block" to={session ? '/' : '/sign-in'}>{session ? 'Back to ONE OS' : 'Use ONE OS on the web'}</Link>
          <span className="t-cap muted" style={{ textAlign: 'center' }}>Everyone on your team gets an email whenever a new version is out.</span>
        </div>
      </section>
    </div>
  )
}

/** Slim bar inside the Android app when a newer version has been published. */
export function UpdateBar() {
  const { update, rel, apk } = useRelease()
  if (!update || !rel) return null
  return (
    <a className="update-bar" href={apk} role="status"><Icon name="download" size={18} /><span><b>ONE OS {rel.version} is ready.</b> Tap to download the update.</span></a>
  )
}
