import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../auth'
import { Icon, type IconName } from '../components/Icon'
import type { State, StoredSquad } from '../store'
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
          <span>Team preview · your own advisor view</span>
          <Link to="/" className="chip sm">Back to dashboard</Link>
        </div>
      )}
      <div className="app-phone">
        <div className="phone-screen">
          <div className="phone-status" aria-hidden="true">
            <span className="t-medium">{new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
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
export function Ruler({ total, filled, color = 'var(--teal)', rest = '#d4d4d4', height = 18, major = 5, heights, label }: {
  total: number; filled: number; color?: string; rest?: string; height?: number; major?: number; heights?: number[]; label?: string
}) {
  return (
    <div className="ruler" style={{ height }} role="img" aria-label={label ?? `${filled} of ${total}`}>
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

/* Squads an advisor can share: the upcoming ones they host first, then other public squads with seats left. */
const upcoming = (q: StoredSquad) => q.status !== 'Travelled' && q.status !== 'Travelling'
export function squadsToShare(state: State, userId: string | undefined) {
  const hosted = state.squads.filter((q) => userId && q.hostId === userId && upcoming(q))
  const open = state.squads.filter((q) => !hosted.includes(q) && q.isPublic && upcoming(q) && q.travellers < q.seats)
  return { hosted, all: [...hosted, ...open] }
}
export const seatsLeft = (q: StoredSquad) => Math.max(q.seats - q.travellers, 0)
export const squadLink = (q: StoredSquad) => `${location.origin}/s/${q.slug}`
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? ''
