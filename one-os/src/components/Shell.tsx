import { supabase } from '../lib/supabase'
import { useLive } from '../lib/live'
import { UpdateBar } from '../screens/Download'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Icon } from './Icon'
import { Badge, Chip, Sheet, Tile } from './ui'
import { tap } from '../native'
import { useApprovals } from '../screens/Work'
import { WORKSPACES, ws, wsFromPath, toneVars, SHARED_TABS, type Tab, type WsId } from '../data/workspaces'
import { SPECS } from '../data/specs'
import { useStore } from '../store'

function Rail({ current }: { current: WsId }) {
  const { profile, canSee, homePath } = useStore()
  return (
    <nav className="rail" aria-label="Workspaces">
      <Link to={homePath} className="logo" aria-label="ONE OS home">ONE</Link>
      {WORKSPACES.filter(w => canSee(w.id)).map(w => (
        <NavLink key={w.id} to={w.home} className="ws" style={toneVars(w.id)} title={`${w.name} — ${w.role}`} aria-label={w.name} aria-current={current === w.id ? 'page' : undefined}>
          {w.id === 'hq' ? <Icon name="grid" size={20} /> : w.id === 'personal' ? <Icon name="user" size={20} /> : w.short}
        </NavLink>
      ))}
      <hr />
      <NavLink to="/ai" className="nav" title="ONE AI" aria-label="ONE AI">{({ isActive }) => <Icon name="sparkle" weight={isActive ? 'fill' : 'regular'} />}</NavLink>
      <NavLink to="/inbox" className="nav" title="Inbox" aria-label="Inbox">{({ isActive }) => <Icon name="inbox" weight={isActive ? 'fill' : 'regular'} />}</NavLink>
      <NavLink to="/calendar" className="nav" title="Calendar" aria-label="Calendar">{({ isActive }) => <Icon name="cal" weight={isActive ? 'fill' : 'regular'} />}</NavLink>
      <NavLink to="/tasks" className="nav" title="Tasks" aria-label="Tasks">{({ isActive }) => <Icon name="target" weight={isActive ? 'fill' : 'regular'} />}</NavLink>
      <NavLink to="/approvals" className="nav" title="Approvals" aria-label="Approvals">{({ isActive }) => <Icon name="checksq" weight={isActive ? 'fill' : 'regular'} />}</NavLink>
      <div className="spacer" />
      <NavLink to="/settings" className="nav" title="Settings" aria-label="Settings">{({ isActive }) => <Icon name="sliders" weight={isActive ? 'fill' : 'regular'} />}</NavLink>
      <NavLink to="/profile" className="me" title="Profile" aria-label="Profile">{profile.name[0]}</NavLink>
    </nav>
  )
}

function WorkspaceSheet({ current, onClose }: { current: WsId; onClose: () => void }) {
  const nav = useNavigate()
  const { canSee, roleIn } = useStore()
  const go = (to: string) => { tap(); onClose(); nav(to) }
  return (
    <Sheet onClose={onClose} label="Switch workspace">
      <h2 className="t-title" style={{ alignSelf: 'flex-start' }}>Switch workspace</h2>
      <div className="sheet-list">
        {WORKSPACES.filter(w => canSee(w.id)).map(w => (
          <button key={w.id} className={`wsrow ${current === w.id ? 'on' : ''}`} style={toneVars(w.id)} onClick={() => go(w.home)}>
            <Tile tone={w.id} size={44}>{w.id === 'hq' ? <Icon name="grid" size={20} /> : w.id === 'personal' ? <Icon name="user" size={20} /> : w.short}</Tile>
            <span className="txt"><span className="t-strong">{w.name}</span><span className="t-cap muted">{roleIn(w.id) ?? w.role} · {w.line}</span></span>
            {current === w.id && <span className="tick"><Icon name="check" size={18} /></span>}
          </button>
        ))}
      </div>
      <div className="sheet-quick">
        {([['target', 'Tasks', '/tasks'], ['inbox', 'Inbox', '/inbox'], ['checksq', 'Approvals', '/approvals'], ['sliders', 'Settings', '/settings']] as const).map(([i, l, to]) => (
          <button key={to} onClick={() => go(to)}><span className="c"><Icon name={i} duo /></span>{l}</button>
        ))}
      </div>
    </Sheet>
  )
}

function TopBar({ current }: { current: WsId }) {
  const { pathname } = useLocation()
  const { setSearchOpen, roleIn, live, canSee } = useStore()
  const { pending } = useApprovals()
  const [sheet, setSheet] = useState(false)
  const tabsRef = useRef<HTMLDivElement>(null)
  const w = ws(current)
  const hqOk = canSee('hq')
  const blockedWs = current !== 'hq' && !canSee(current)
  const tabs = current === 'hq' && !hqOk ? [['Approvals', '/approvals', 'checksq'] as Tab, ...SHARED_TABS]
    : current === 'hq' && !w.tabs.some(t => t[1] === pathname) ? [...w.tabs, ...SHARED_TABS] : blockedWs ? [] : w.tabs
  const badgeRole = blockedWs ? 'No access' : current === 'hq' && !hqOk ? (live ? 'Your workspaces' : w.role) : roleIn(current) ?? w.role
  const parent = (to: string) => to.split('/').length > 3 ? to.replace(/\/[^/]+$/, '') : null
  const activeTab = tabs.find(t => t[1] === pathname) ?? tabs.find(t => { const p = parent(t[1]); return p && pathname.startsWith(p + '/') })
  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>('[aria-current="page"]')
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [pathname])
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => { const f = () => setScrolled(window.scrollY > 8); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f) }, [])
  return (
    <header className={`topbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="mbar">
        <button className="wsbtn" onClick={() => { tap(); setSheet(true) }} aria-label={`Workspace: ${w.name}. Switch workspace`} aria-haspopup="dialog">
          <Tile tone={current} size={38}>{current === 'hq' ? <Icon name="grid" size={18} /> : current === 'personal' ? <Icon name="user" size={18} /> : w.short}</Tile>
          <span className="txt"><span className="t-strong">{current === 'hq' && !hqOk ? 'ONE OS' : w.name}</span><span className="t-cap muted">{badgeRole}{live ? '' : ' · demo'}</span></span>
          <Icon name="down" size={18} />
        </button>
        <div className="right">
          <button className="iconbtn" aria-label="Search" onClick={() => { tap(); setSearchOpen(true) }}><Icon name="search" /></button>
          <Link className="iconbtn dotted" to="/notifications" aria-label={`Notifications, ${pending.length} pending`} onClick={() => tap()}><Icon name="bell" />{pending.length > 0 && <i className="dot" />}</Link>
        </div>
      </div>
      <div className="tabs" ref={tabsRef} role="tablist" aria-label={`${w.name} sections`}>
        {tabs.map(([label, to]) => <Chip key={to} to={to} active={activeTab?.[1] === to}>{label}</Chip>)}
      </div>
      <div className="right desk">
        <Badge tone={current}>{current === 'hq' && !hqOk ? 'ONE OS' : w.name} · {badgeRole}{live ? '' : ' · demo'}</Badge>
        <button className="iconbtn" aria-label="Search (Ctrl K)" onClick={() => setSearchOpen(true)}><Icon name="search" /></button>
        <Link className="iconbtn" to="/notifications" aria-label="Notifications"><Icon name="bell" /></Link>
      </div>
      {sheet && <WorkspaceSheet current={current} onClose={() => setSheet(false)} />}
    </header>
  )
}

function BottomNav() {
  const { pathname } = useLocation()
  const { homePath, live } = useStore()
  const { pending } = useApprovals()
  // Same query (and cache) as the Home "Unread messages" tile, so the two always agree.
  const unread = useLive('hq-unread', () => supabase.from('threads_oneos').select('id').eq('unread', true), { tables: ['threads_oneos'], enabled: live, realtime: true }).rows.length
  const items: [string, string, string, (p: string) => boolean, number?][] = [
    ['Home', homePath, 'home', p => p === homePath || p === '/approvals' || p === '/flow' || p === '/tasks'],
    ['Businesses', '/businesses', 'grid', p => p === '/businesses' || ['/nivixpe', '/jetsetterss', '/vimex', '/dine'].some(b => p.startsWith(b))],
    ['ONE AI', '/ai', 'sparkle', p => p.startsWith('/ai') || p === '/voice' || p === '/scan'],
    ['Inbox', '/inbox', 'inbox', p => p === '/inbox' || p === '/calendar' || p === '/notifications', unread],
    ['Me', '/profile', 'user', p => p.startsWith('/profile') || p.startsWith('/me') || p === '/settings' || p === '/connect'],
  ]
  const idx = Math.max(0, items.findIndex(i => i[3](pathname)))
  return (
    <nav className="bottomnav" aria-label="Main" style={{ ['--i' as string]: idx }}>
      <span className="pill" aria-hidden />
      {items.map(([label, to, icon, act, badge], i) => (
        <Link key={to} to={to} aria-current={act(pathname) ? 'page' : undefined} onClick={() => tap()}>
          <span className="p"><Icon name={icon} weight={act(pathname) ? 'fill' : 'regular'} />{(i === 0 ? pending.length : badge) ? <b className="nbadge">{i === 0 ? pending.length : badge}</b> : null}</span>{label}
        </Link>
      ))}
    </nav>
  )
}

const EXTRA: [string, string, string][] = [
  ['HQ', '/hq', 'All businesses'], ['Approvals', '/approvals', 'Money, contracts, access'], ['Tasks', '/tasks', 'Assigned to you and your team'], ['ONE AI', '/ai', 'Ask anything'], ['Flow', '/flow', 'Automations'],
  ['Connect', '/connect', 'Pixel, Gemini, Wear OS'], ['Inbox', '/inbox', 'All messages'], ['Calendar', '/calendar', 'This week'], ['Notifications', '/notifications', 'Alerts'],
  ['Settings', '/settings', 'Appearance, privacy'], ['Profile', '/profile', 'You'], ['Security', '/profile/security', 'Passkeys and devices'], ['Personal', '/me', 'Private workspace'],
  ['Voice', '/voice', 'Talk to ONE AI'], ['Scan', '/scan', 'Receipts and documents'], ['Businesses', '/businesses', 'Switch workspace'],
]

function Search() {
  const { searchOpen, setSearchOpen, live } = useStore()
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const ref = useRef<HTMLInputElement>(null)
  const index = useMemo(() => [
    ...EXTRA.map(([title, to, sub]) => ({ title, to, sub, ws: wsFromPath(to) })),
    ...Object.entries(SPECS).filter(([k]) => !k.includes(':')).map(([to, s]) => ({ title: s.title, to, sub: s.sub, ws: s.ws })),
    ...(live ? [] : [{ title: 'Aurora Ventures', to: '/nivixpe/investors/aurora-ventures', sub: 'Investor · NivixPe', ws: 'nivixpe' as WsId },
    { title: 'Monsoon Escapes', to: '/jetsetterss/campaigns/monsoon-escapes', sub: 'Campaign · Jetsetterss', ws: 'jetsetterss' as WsId },
    { title: 'Trip VX-2291', to: '/vimex/trips/vx-2291', sub: 'Live trip · Vimex', ws: 'vimex' as WsId },
    { title: 'The Saffron Room', to: '/dine/restaurants/the-saffron-room', sub: 'Restaurant · Dine Space', ws: 'dine' as WsId }]),
  ], [live])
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
        <UpdateBar />
        {!online && <div className="offline" role="status">You’re offline. Showing the last synced data; approvals will queue until you reconnect.</div>}
        <div className="page" key={pathname}>{children}</div>
      </main>
      <BottomNav />
      <Search />
    </div>
  )
}
