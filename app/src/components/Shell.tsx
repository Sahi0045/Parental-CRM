import { Suspense, useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Icon, type IconName } from './Icon'
import { Avatar, Chip, cx } from './ui'
import { useOverlay } from './overlay'
import { OverlayHost } from '../overlays/registry'
import { useStore, unreadCount, teamOf } from '../store'
import { useAuth } from '../auth'

const rail: { to: string; icon: IconName; label: string; match: string[] }[] = [
  { to: '/', icon: 'grid', label: 'Dashboard', match: ['/'] },
  { to: '/squads', icon: 'mountain', label: 'Squads', match: ['/squads'] },
  { to: '/advisors', icon: 'users', label: 'Advisors', match: ['/advisors'] },
  { to: '/clients', icon: 'user', label: 'Clients and leads', match: ['/clients', '/leads'] },
  { to: '/content', icon: 'camera', label: 'Content', match: ['/content'] },
  { to: '/campaigns', icon: 'megaphone', label: 'Campaigns', match: ['/campaigns'] },
  { to: '/tasks', icon: 'check', label: 'Tasks', match: ['/tasks'] },
]

const tabs = [
  { to: '/', label: 'Dashboard', match: ['/'] },
  { to: '/squads', label: 'Squads', match: ['/squads'] },
  { to: '/leads', label: 'Leads', match: ['/leads'] },
  { to: '/advisors', label: 'Advisors', match: ['/advisors'] },
  { to: '/content', label: 'Content', match: ['/content'] },
  { to: '/campaigns', label: 'Campaigns', match: ['/campaigns'] },
  { to: '/tasks', label: 'Tasks', match: ['/tasks'] },
]

function isActive(path: string, match: string[]) {
  return match.some((m) => (m === '/' ? path === '/' : path === m || path.startsWith(m + '/')))
}

export function Rail() {
  const { pathname } = useLocation()
  const { open, current } = useOverlay()
  const { state } = useStore()
  const unread = unreadCount(state)
  const { user } = useAuth()
  return (
    <nav className="rail" aria-label="Main">
      <NavLink to="/" className="logo" aria-label="Jetsetterss home">
        <Avatar name="j" size={56} ink style={{ fontSize: 26, fontWeight: 400 }} />
      </NavLink>
      {rail.map((r) => (
        <NavLink key={r.to} to={r.to} aria-label={r.label} title={r.label}
          className={cx('icon-btn', isActive(pathname, r.match) && 'active')}>
          <Icon name={r.icon} />
        </NavLink>
      ))}
      <span className="spacer-sm" />
      <button className={cx('icon-btn', current === 'notifications' && 'active')} aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} title="Notifications"
        onClick={() => open('notifications')} style={{ position: 'relative' }}>
        <Icon name="bell" />{unread > 0 && <span className="dot" />}
      </button>
      <NavLink to="/settings" aria-label="Settings" title="Settings"
        className={({ isActive: a }) => cx('icon-btn rail-settings', a && 'active')} style={{ marginTop: 'auto' }}>
        <Icon name="settings" />
      </NavLink>
      {user && (
        <NavLink to="/profile" aria-label={`My profile, ${user.name}`} title={`${user.name} · My profile`}
          className={({ isActive: a }) => cx('rail-me', a && 'active')}>
          <Avatar name={user.name} size={44} ink />
        </NavLink>
      )}
    </nav>
  )
}

export function TopNav() {
  const { pathname } = useLocation()
  const { open } = useOverlay()
  const { state } = useStore()
  const team = teamOf(state)
  const ref = useRef<HTMLDivElement>(null)
  // On phones the tabs scroll sideways: keep the current one in view.
  useEffect(() => {
    const el = ref.current, active = el?.querySelector<HTMLElement>('.chip.active')
    if (el && active && el.scrollWidth > el.clientWidth) el.scrollLeft = Math.max(0, active.offsetLeft - 16)
  }, [pathname])
  return (
    <div className="topnav" ref={ref}>
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} className={cx('chip', isActive(pathname, t.match) && 'active')}>{t.label}</NavLink>
      ))}
      <div className="end">
        {pathname === '/' && (
          team.length > 0 && <div className="avatar-stack" aria-label={`Team: ${team.map((p) => p.name).join(', ')}`}>
            {team.slice(0, 3).map((p) => <Avatar key={p.id} name={p.name} size={40} />)}
            {team.length > 3 && <Avatar name={`+${team.length - 3}`} size={40} ink />}
          </div>
        )}
        <Chip onClick={() => open('share')}>Share</Chip>
      </div>
    </div>
  )
}

export function Shell() {
  return (
    <div className="shell">
      <Rail />
      <main className="main">
        {/* the rail stays put while the next screen's code arrives */}
        <Suspense fallback={<div className="screen-loading" role="status" aria-label="Loading" />}>
          <Outlet />
        </Suspense>
      </main>
      <OverlayHost />
    </div>
  )
}
