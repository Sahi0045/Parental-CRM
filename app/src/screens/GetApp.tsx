import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { isNative } from '../native'
import './GetApp.css'

/* Public page to install the Android app. The APK is served from /downloads on the same site. */
export const APK = { url: '/downloads/jetsetterss.apk', version: '1.2.3', size: '4.2 MB', minAndroid: 'Android 7 or newer' }

const isIOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent)
const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)

function AppMark({ size = 88 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 108 108" aria-hidden="true" className="ga-mark">
      <rect x="6" y="6" width="96" height="96" rx="24" fill="#055B75" />
      <circle cx="57" cy="37" r="5.6" fill="#fff" />
      <path d="M57 47.5 V68 C57 76.5 52 80.5 44.5 79.5" fill="none" stroke="#fff" strokeWidth="9.5" strokeLinecap="round" />
    </svg>
  )
}

const steps = [
  { title: 'Download the app', sub: `Tap the button. It’s ${APK.size}.` },
  { title: 'Open the file', sub: 'If Android asks, allow your browser to install apps, then tap Install.' },
  { title: 'Sign in', sub: 'Use your email with your password or a 6-digit code we email you. Advisors land in their app, the team in the dashboard.' },
]

export default function GetApp() {
  return (
    <div className="ga-page">
      <header className="ga-header">
        <Link to="/sign-in" className="row ga-logo" aria-label="Jetsetterss">
          <span className="avatar ink" style={{ width: 44, height: 44, fontSize: 22, fontWeight: 400 }} aria-hidden="true">j</span>
          <span className="ga-wordmark">jetsetterss</span>
        </Link>
        <Link to="/sign-in" className="chip">Sign in on the web</Link>
      </header>

      <main className="ga-grid">
        <section className="card ga-hero" aria-labelledby="ga-h">
          <AppMark />
          <h1 id="ga-h" className="t-display-sm">Jetsetterss for Android</h1>
          <p className="ga-lead">Leads, Shimla Squads, deposits and your earnings in your pocket. Opens straight to your day.</p>

          {isNative ? (
            <p className="tag teal ga-installed">You’re already using the app</p>
          ) : (
            <>
              <a className="chip primary ga-download" href={APK.url} download="jetsetterss.apk">
                <Icon name="arrow-up-right" size={18} style={{ transform: 'rotate(135deg)' }} />Download for Android
              </a>
              <div className="t-caption muted ga-meta">Version {APK.version} · {APK.size} · {APK.minAndroid}</div>
              {isIOS && (
                <p className="ga-note">The app is Android only for now. On iPhone, open the website in Safari and use Share → Add to Home Screen.</p>
              )}
            </>
          )}
        </section>

        <div className="stack">
          <section className="card" aria-labelledby="ga-steps">
            <h2 id="ga-steps" className="t-title">Install in three steps</h2>
            <ol className="ga-steps">
              {steps.map((s, i) => (
                <li key={s.title}>
                  <span className="ga-num num">{i + 1}</span>
                  <span>
                    <span className="t-medium" style={{ display: 'block' }}>{s.title}</span>
                    <span className="t-caption muted">{s.sub}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {!isAndroid && !isNative && (
            <section className="card ga-qr" aria-labelledby="ga-qr-h">
              <img src="/downloads/get-app-qr.svg" alt="QR code for this page" width={132} height={132} />
              <div>
                <h2 id="ga-qr-h" className="t-title">On a computer?</h2>
                <p className="t-caption muted" style={{ margin: '6px 0 0' }}>Scan this with your Android phone’s camera to open this page there and download the app.</p>
              </div>
            </section>
          )}

          <section className="card ga-small" aria-label="Good to know">
            <div className="list-row"><Icon name="check" size={18} /><span>You stay signed in on the phone.</span></div>
            <div className="list-row"><Icon name="check" size={18} /><span>Installing a new version over the old one keeps you signed in.</span></div>
            <div className="list-row"><Icon name="check" size={18} /><span>Prefer the browser? Everything also works at this website.</span></div>
          </section>
        </div>
      </main>

      <footer className="ga-foot t-caption muted">
        <span>© 2026 Jetsetterss</span>
        <Link to="/become-an-advisor">Become an advisor</Link>
      </footer>
    </div>
  )
}
