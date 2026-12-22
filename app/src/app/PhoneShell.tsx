import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../auth'
import { Icon, type IconName } from '../components/Icon'
import './app.css'

const tabs: { to: string; icon: IconName; label: string }[] = [
  { to: '/app', icon: 'grid', label: 'Home' },
  { to: '/app/share', icon: 'mountain', label: 'Share a squad' },
  { to: '/app/leads', icon: 'message', label: 'My leads' },
  { to: '/app/me', icon: 'user', label: 'Me' },
]

/* Phone frame for the Advisor app. On wide screens it shows a 390×844 device on the canvas;
   at phone widths it goes full screen. `overlay` renders above the scroll area (sheets, floating pills). */
export function PhoneShell({ children, overlay }: { children: ReactNode; overlay?: ReactNode }) {
  const { user } = useAuth()
  return (
    <div className="phone-stage">
      {user?.role === 'team' && (
        <div className="phone-preview-bar" role="note">
          <span>Team preview · showing Meera’s advisor app</span>
          <Link to="/" className="chip sm">Back to dashboard</Link>
        </div>
      )}
      <div className="app-phone">
        <div className="phone-screen">
          <div className="phone-status" aria-hidden="true">
            <span className="t-medium">9:41</span>
            <span className="t-caption">5G · 92%</span>
          </div>
          <main className="phone-scroll">{children}</main>
          <nav className="phone-tabs" aria-label="Advisor app">
            {tabs.map((t) => (
              <NavLink key={t.to} to={t.to} end aria-label={t.label} title={t.label}
                className={({ isActive }) => 'phone-tab' + (isActive ? ' active' : '')}>
                <Icon name={t.icon} size={22} />
              </NavLink>
            ))}
          </nav>
          {overlay}
        </div>
      </div>
      <p className="phone-caption t-caption muted">Advisor app preview · open on a phone for full screen</p>
    </div>
  )
}

/* Tick-mark ruler that spreads across the full width. `heights` (0–1) overrides the major/minor rhythm. */
export function Ruler({ total, filled, color = 'var(--teal)', rest = '#d4d4d4', height = 18, major = 5, heights }: {
  total: number; filled: number; color?: string; rest?: string; height?: number; major?: number; heights?: number[]
}) {
  return (
    <div className="ruler" style={{ height }} role="img" aria-label={`${filled} of ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const h = heights ? heights[i % heights.length] : i % major === 0 ? 1 : 0.55
        return <span key={i} style={{ height: height * h, background: i < filled ? color : rest }} />
      })}
    </div>
  )
}

/* Copy text to the clipboard; resolves false when the browser refuses. */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
