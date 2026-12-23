import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/ui'
import { useStore } from '../store'
import { day, dismissedVersion, dismissVersion, isAndroidWeb, mb, notesOf, SITE, useRelease } from '../lib/release'
import { tap } from '../native'
import { BizPills, HeroSide } from './Auth'

/** QR code of the download page, so a desktop visitor can open it on their phone. */
function PhoneQr() {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let alive = true
    void import('qrcode').then(q => q.toDataURL(`${SITE}/download`, { margin: 1, width: 360, color: { dark: '#1F1F1F', light: '#FFFFFF' } })).then(u => { if (alive) setSrc(u) }).catch(() => {})
    return () => { alive = false }
  }, [])
  return (
    <div className="dl-qr">
      {src ? <img src={src} alt="QR code for the ONE OS download page" width={104} height={104} /> : <div className="skel" style={{ width: 104, height: 104, borderRadius: 14 }} />}
      <div><span className="t-strong">On your computer?</span><span className="t-cap muted">Scan this with your Android phone’s camera to open this page there, then tap Download.</span></div>
    </div>
  )
}

/** Public page: download (or update) the ONE OS Android app. No sign-in needed. */
export function Download() {
  const { session } = useStore()
  const { rel, list, installed, update, apk, ready } = useRelease()
  const native = Capacitor.isNativePlatform()
  const desktop = !native && !isAndroidWeb()
  const notes = notesOf(rel)
  const older = list.slice(1)
  const upToDate = !!installed && !update
  const title = !ready ? 'Get the app' : installed ? (update ? 'Update available' : 'You’re up to date') : 'Get the app'
  return (
    <div className="auth">
      <HeroSide title="ONE OS for Android" body="All four businesses on your phone — approvals, tasks, inbox and calendar. Sign in with the same email you use on the web."><BizPills /></HeroSide>
      <section className="side">
        <h2 className="t-heading">{title}</h2>
        <p className="muted" style={{ margin: 0 }}>
          {rel ? <>Version <b className="num">{rel.version}</b> · released {day(rel.created_at)}{rel.size_bytes ? ` · ${mb(rel.size_bytes)}` : ''}</> : 'Latest version'}
          {installed && <><br />Installed on this phone: <b className="num">{installed.version}</b></>}
        </p>
        {notes.length > 0 && (
          <div className="dl-notes"><span className="t-strong">What’s new{rel ? ` in ${rel.version}` : ''}</span><ul>{notes.map(n => <li key={n}>{n}</li>)}</ul></div>
        )}
        {!upToDate && (
          <a className="btn block" href={apk} onClick={() => tap('medium')}><Icon name="download" size={18} />{update ? `Download ${rel?.version ?? 'the update'}` : 'Download for Android'}</a>
        )}
        {desktop && <PhoneQr />}
        {!upToDate && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 4 }}>
            {[['download', update ? 'Download the update' : 'Download on your phone', native ? 'It opens in your browser and downloads there' : 'Open this page on your Android phone and tap the button'],
              ['shield', 'Allow the install', 'If Android asks, allow installs from your browser (only the first time)'],
              ['check', update ? 'Open the file and tap Update' : 'Open the file and tap Install', 'Updating keeps you signed in — nothing is lost']].map(([i, t, s]) => (
              <div className="row" key={t}><span className="ic"><Icon name={i} size={20} /></span><span className="txt"><span className="t-strong">{t}</span><span className="t-cap muted">{s}</span></span></div>
            ))}
          </div>
        )}
        {older.length > 0 && (
          <details className="dl-history">
            <summary className="t-strong">Earlier versions</summary>
            {older.map(r => (
              <div key={r.version} className="dl-old">
                <span className="t-strong"><span className="num">{r.version}</span> <span className="t-cap muted">· {day(r.created_at)}</span></span>
                {notesOf(r).length > 0 && <ul>{notesOf(r).map(n => <li key={n}>{n}</li>)}</ul>}
              </div>
            ))}
          </details>
        )}
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Link className="btn secondary block" to={session ? '/' : '/sign-in'}>{session ? 'Back to ONE OS' : 'Use ONE OS on the web'}</Link>
          <span className="t-cap muted" style={{ textAlign: 'center' }}>Everyone on your team gets an email whenever a new version is out.</span>
        </div>
      </section>
    </div>
  )
}

/** Inside the Android app: a bar when a newer version is out. Tap for what's new; ✕ hides it until the next version. */
export function UpdateBar() {
  const { update, rel, apk } = useRelease()
  const [hidden, setHidden] = useState<string | null>(dismissedVersion)
  const [open, setOpen] = useState(false)
  if (!update || !rel || hidden === rel.version) return null
  const notes = notesOf(rel)
  return (
    <>
      <div className="update-bar" role="status">
        <button className="ub-main" onClick={() => { tap(); setOpen(true) }}>
          <span className="ub-ic"><Icon name="download" size={18} /></span>
          <span className="ub-txt"><b>ONE OS {rel.version} is ready</b><span>Tap to see what’s new and update</span></span>
        </button>
        <button className="ub-x" aria-label="Hide until the next version" onClick={() => { dismissVersion(rel.version); setHidden(rel.version) }}><Icon name="x" size={16} /></button>
      </div>
      {open && (
        <Sheet onClose={() => setOpen(false)} label={`ONE OS ${rel.version}`}>
          <h2 className="t-title">ONE OS {rel.version}</h2>
          <p className="muted" style={{ margin: 0 }}>Released {day(rel.created_at)}{rel.size_bytes ? ` · ${mb(rel.size_bytes)}` : ''}. Install it over this app — you stay signed in.</p>
          {notes.length > 0 && <div className="dl-notes" style={{ width: '100%' }}><span className="t-strong">What’s new</span><ul>{notes.map(n => <li key={n}>{n}</li>)}</ul></div>}
          <a className="btn block" href={apk} onClick={() => { tap('medium'); setOpen(false) }}><Icon name="download" size={18} />Download the update</a>
          <span className="t-cap muted">It downloads in your browser. Open the file and tap Update.</span>
        </Sheet>
      )}
    </>
  )
}
