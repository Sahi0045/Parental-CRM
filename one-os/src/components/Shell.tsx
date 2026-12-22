import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Icon } from './Icon'
import { Badge, Chip } from './ui'
import { WORKSPACES, ws, wsFromPath, toneVars, SHARED_TABS, type WsId } from '../data/workspaces'
import { SPECS } from '../data/specs'
import { useStore } from '../store'

function Rail({ current }: { current: WsId }) {
  const { profile } = useStore()
  return (
    <nav className="rail" aria-label="Workspaces">
      <Link to="/hq" className="logo" aria-label="ONE OS home">ONE</Link>
      {WORKSPACES.map(w => (
        <NavLink key={w.id} to={w.home} className="ws" style={toneVars(w.id)} title={`${w.name} — ${w.role}`} aria-label={w.name} aria-current={current === w.id ? 'page' : undefined}>
          {w.id === 'hq' ? <Icon name="grid" size={20} /> : w.id === 'personal' ? <Icon name="user" size={20} /> : w.short}
        </NavLink>
      ))}
      <hr />
      <NavLink to="/ai" className="nav" title="ONE AI" aria-label="ONE AI"><Icon name="sparkle" /></NavLink>
      <NavLink to="/inbox" className="nav" title="Inbox" aria-label="Inbox"><Icon name="inbox" /></NavLink>
      <NavLink to="/calendar" className="nav" title="Calendar" aria-label="Calendar"><Icon name="cal" /></NavLink>
      <NavLink to="/approvals" className="nav" title="Approvals" aria-label="Approvals"><Icon name="checksq" /></NavLink>
      <div className="spacer" />
      <NavLink to="/settings" className="nav" title="Settings" aria-label="Settings"><Icon name="sliders" /></NavLink>
      <NavLink to="/profile" className="me" title="Profile" aria-label="Profile">{profile.name[0]}</NavLink>
    </nav>
  )
}

function TopBar({ current }: { current: WsId }) {
  const { pathname } = useLocation()
  const { setSearchOpen } = useStore()
  const w = ws(current)
  const tabs = current === 'hq' && !w.tabs.some(t => t[1] === pathname) ? [...w.tabs, ...SHARED_TABS] : w.tabs
  const parent = (to: string) => to.split('/').length > 3 ? to.replace(/\/[^/]+$/, '') : null
  const activeTab = tabs.find(t => t[1] === pathname) ?? tabs.find(t => { const p = parent(t[1]); return p && pathname.startsWith(p + '/') })
  return (
    <header className="topbar">
      <div className="tabs" role="tablist" aria-label={`${w.name} sections`}>
        {tabs.map(([label, to]) => <Chip key={to} to={to} active={activeTab?.[1] === to}>{label}</Chip>)}
      </div>
      <div className="right">
        <Badge tone={current}>{w.name} · {w.role}</Badge>
        <button className="iconbtn" aria-label="Search (Ctrl K)" onClick={() => setSearchOpen(true)}><Icon name="search" /></button>
        <Link className="iconbtn" to="/notifications" aria-label="Notifications"><Icon name="bell" /></Link>
      </div>
    </header>
  )
}

function BottomNav() {
  const { pathname } = useLocation()
  const items: [string, string, string, (p: string) => boolean][] = [
    ['Home', '/hq', 'home', p => p === '/hq'],
    ['Businesses', '/businesses', 'grid', p => p === '/businesses' || ['/nivixpe', '/jetsetterss', '/vimex', '/dine'].some(b => p.startsWith(b))],
    ['ONE AI', '/ai', 'sparkle', p => p.startsWith('/ai') || p === '/voice'],
    ['Inbox', '/inbox', 'inbox', p => p === '/inbox'],
    ['Me', '/profile', 'user', p => p.startsWith('/profile') || p.startsWith('/me') || p === '/settings'],
  ]
  return (
    <nav className="bottomnav" aria-label="Main">
      {items.map(([label, to, icon, act]) => (
        <Link key={to} to={to} aria-current={act(pathname) ? 'page' : undefined}><span className="p"><Icon name={icon} /></span>{label}</Link>
      ))}
    </nav>
  )
}

const EXTRA: [string, string, string][] = [
  ['HQ', '/hq', 'All businesses'], ['Approvals', '/approvals', 'Money, contracts, access'], ['ONE AI', '/ai', 'Ask anything'], ['Flow', '/flow', 'Automations'],
  ['Connect', '/connect', 'Pixel, Gemini, Wear OS'], ['Inbox', '/inbox', 'All messages'], ['Calendar', '/calendar', 'This week'], ['Notifications', '/notifications', 'Alerts'],
  ['Settings', '/settings', 'Appearance, privacy'], ['Profile', '/profile', 'You'], ['Security', '/profile/security', 'Passkeys and devices'], ['Personal', '/me', 'Private workspace'],
  ['Voice', '/voice', 'Talk to ONE AI'], ['Scan', '/scan', 'Receipts and documents'], ['Businesses', '/businesses', 'Switch workspace'],
]

function Search() {
  const { searchOpen, setSearchOpen } = useStore()
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const ref = useRef<HTMLInputElement>(null)
  const index = useMemo(() => [
    ...EXTRA.map(([title, to, sub]) => ({ title, to, sub, ws: wsFromPath(to) })),
    ...Object.entries(SPECS).filter(([k]) => !k.includes(':')).map(([to, s]) => ({ title: s.title, to, sub: s.sub, ws: s.ws })),
    { title: 'Aurora Ventures', to: '/nivixpe/investors/aurora-ventures', sub: 'Investor · NivixPe', ws: 'nivixpe' as WsId },
    { title: 'Monsoon Escapes', to: '/jetsetterss/campaigns/monsoon-escapes', sub: 'Campaign · Jetsetterss', ws: 'jetsetterss' as WsId },
    { title: 'Trip VX-2291', to: '/vimex/trips/vx-2291', sub: 'Live trip · Vimex', ws: 'vimex' as WsId },
    { title: 'The Saffron Room', to: '/dine/restaurants/the-saffron-room', sub: 'Restaurant · Dine Space', ws: 'dine' as WsId },
  ], [])
  useEffect(() => { if (searchOpen) { setQ(''); setTimeout(() => ref.current?.focus(), 10) } }, [searchOpen])
  if (!searchOpen) return null
  const res = index.filter(i => (i.title + ' ' + i.sub).toLowerCase().includes(q.toLowerCase())).slice(0, 9)
  const go = (to: string) => { setSearchOpen(false); nav(to) }
  return (
    <div className="scrim" onClick={() => setSearchOpen(false)} onKeyDown={e => e.key === 'Escape' && setSearchOpen(false)}>
      <div className="search" role="dialog" aria-modal="true" aria-label="Search" onClick={e => e.stopPropagation()}>
        <input ref={ref} value={q} onChange={e => setQ(e.target.value)} placeholder="Search people, deals, trips, restaurants…" aria-label="Search"
          onKeyDown={e => { if (e.key === 'Enter' && res[0]) go(res[0].to); if (e.key === 'Escape') setSearchOpen(false) }} />
        {res.length === 0 && <p className="muted" style={{ padding: '8px 12px' }}>Nothing matches “{q}”. Try a business name or a person.</p>}
        {res.map(r => (
          <button key={r.to + r.title} className="row" style={{ padding: '6px 12px' }} onClick={() => go(r.to)}>
            <span className="ic" style={toneVars(r.ws)}><Icon name={ws(r.ws).icon} size={20} /></span>
            <span className="txt"><span className="t-strong">{r.title}</span><span className="t-cap muted">{r.sub}</span></span>
            <span className="meta">{ws(r.ws).name}</span>
          </button>
        ))}
        <span className="t-cap muted" style={{ padding: '0 12px' }}>Enter to open · Esc to close · Ctrl/⌘ K anywhere</span>
      </div>
    </div>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const current = wsFromPath(pathname)
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="app" data-workspace={current}>
      <Rail current={current} />
      <main className="main" id="main">
        <TopBar current={current} />
        {!online && <div className="offline" role="status">You’re offline. Showing the last synced data; approvals will queue until you reconnect.</div>}
        {children}
      </main>
      <BottomNav />
      <Search />
    </div>
  )
}
