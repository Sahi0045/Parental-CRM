import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Shell } from './components/Shell'
import { useStore } from './store'
import { ChooseWorkspace, Invite, Join, Recover, SignedOut, SignIn, Setup, Start, Verify, Welcome } from './screens/Auth'
import { lazy, Suspense } from 'react'
import { wsFromPath } from './data/workspaces'
import { Empty } from './components/ui'
import { Link } from 'react-router-dom'
import { Download } from './screens/Download'
import { Privacy, Terms } from './screens/Legal'

// Screens load on first visit (smaller first download); the rest prefetch when the browser is idle.
const load = {
  hq: () => import('./screens/Hq'), work: () => import('./screens/Work'), calendar: () => import('./screens/Calendar'),
  ai: () => import('./screens/Ai'), account: () => import('./screens/Account'), people: () => import('./screens/People'),
  spec: () => import('./screens/SpecScreen'), business: () => import('./screens/Business'), tasks: () => import('./screens/Tasks'),
}
const Hq = lazy(() => load.hq().then(m => ({ default: m.Hq })))
const Businesses = lazy(() => load.hq().then(m => ({ default: m.Businesses })))
const Personal = lazy(() => load.hq().then(m => ({ default: m.Personal })))
const Approvals = lazy(() => load.work().then(m => ({ default: m.Approvals })))
const Flow = lazy(() => load.work().then(m => ({ default: m.Flow })))
const Inbox = lazy(() => load.work().then(m => ({ default: m.Inbox })))
const Notifications = lazy(() => load.work().then(m => ({ default: m.Notifications })))
const Calendar = lazy(() => load.calendar().then(m => ({ default: m.Calendar })))
const Ai = lazy(() => load.ai().then(m => ({ default: m.Ai })))
const Voice = lazy(() => load.ai().then(m => ({ default: m.Voice })))
const Scan = lazy(() => load.ai().then(m => ({ default: m.Scan })))
const Connect = lazy(() => load.account().then(m => ({ default: m.Connect })))
const Profile = lazy(() => load.account().then(m => ({ default: m.Profile })))
const ProfileConnections = lazy(() => load.account().then(m => ({ default: m.ProfileConnections })))
const ProfileEdit = lazy(() => load.account().then(m => ({ default: m.ProfileEdit })))
const ProfileSecurity = lazy(() => load.account().then(m => ({ default: m.ProfileSecurity })))
const ProfileWorkspaces = lazy(() => load.account().then(m => ({ default: m.ProfileWorkspaces })))
const Settings = lazy(() => load.account().then(m => ({ default: m.Settings })))
const People = lazy(() => load.people().then(m => ({ default: m.People })))
const SpecScreen = lazy(() => load.spec().then(m => ({ default: m.SpecScreen })))
const Tasks = lazy(() => load.tasks().then(m => ({ default: m.Tasks })))
const BusinessHome = lazy(() => load.business().then(m => ({ default: m.BusinessHome })))
export function prefetchScreens() { Object.values(load).forEach(f => { void f().catch(() => {}) }) }

const PageLoading = () => <div className="page-loading" aria-busy="true" aria-label="Loading"><div className="skel" style={{ height: 36, width: '40%' }} /><div className="skel" style={{ height: 160, borderRadius: 28 }} /><div className="skel" style={{ height: 120, borderRadius: 28 }} /></div>

/** Pages that belong to HQ itself. Shared pages (approvals, inbox, calendar, AI, settings, profile) show your own workspaces' data. */
const HQ_ONLY = ['/hq', '/flow', '/crm', '/projects', '/finance', '/people', '/documents', '/analytics', '/admin']

function Guard({ children }: { children: ReactNode }) {
  const { session, authReady, live, accessLoaded, members, canSee } = useStore()
  const loc = useLocation()
  if (!authReady && !session) return <div className="boot" aria-busy="true"><span className="fp busy" /></div>
  if (!session) return <Navigate to="/welcome" replace state={{ from: loc.pathname }} />
  if (live && !accessLoaded) return <div className="boot" aria-busy="true"><span className="fp busy" /></div>
  if (live && members.length === 0) return <Navigate to="/start" replace />
  const ws = wsFromPath(loc.pathname)
  const p = loc.pathname
  const blocked = ws !== 'hq' ? !canSee(ws) : HQ_ONLY.some(x => p === x || p.startsWith(x + '/')) && !canSee('hq')
  return <Shell>{blocked ? <Empty icon="lock" title="No access to this workspace" body="You haven’t been added here. Ask your founder to add you in Settings → People and access." cta={<Link className="btn" to="/businesses">Your workspaces</Link>} /> : <Suspense fallback={<PageLoading />}>{children}</Suspense>}</Shell>
}

const APP: [string, ReactNode][] = [
  ['/hq', <Hq />], ['/nivixpe', <BusinessHome id="nivixpe" />], ['/jetsetterss', <BusinessHome id="jetsetterss" />], ['/vimex', <BusinessHome id="vimex" />], ['/dine', <BusinessHome id="dine" />], ['/businesses', <Businesses />], ['/me', <Personal />],
  ['/approvals', <Approvals />], ['/tasks', <Tasks />], ['/flow', <Flow />], ['/inbox', <Inbox />], ['/calendar', <Calendar />], ['/notifications', <Notifications />],
  ['/ai', <Ai />], ['/voice', <Voice />], ['/scan', <Scan />], ['/connect', <Connect />], ['/settings', <Settings />],
  ['/profile', <Profile />], ['/settings/people', <People />], ['/profile/edit', <ProfileEdit />], ['/profile/security', <ProfileSecurity />], ['/profile/workspaces', <ProfileWorkspaces />], ['/profile/connections', <ProfileConnections />],
]

export default function App() {
  const { session, authReady } = useStore()
  return (
    <Routes>
      <Route path="/" element={!authReady ? <div className="boot" /> : <Navigate to={session ? (session.mode === 'live' ? '/start' : (localStorage.getItem('one.home')?.startsWith('/') ? localStorage.getItem('one.home')! : '/hq')) : '/welcome'} replace />} />
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/sign-in" element={<SignIn />} />
      <Route path="/sign-in/verify" element={<Verify />} />
      <Route path="/choose-workspace" element={<ChooseWorkspace />} />
      <Route path="/recover" element={<Recover />} />
      <Route path="/signed-out" element={<SignedOut />} />
      <Route path="/invite/:token" element={<Invite />} />
      <Route path="/setup" element={<Setup />} />
      <Route path="/start" element={<Start />} />
      <Route path="/join/:token" element={<Join />} />
      <Route path="/download" element={<Download />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      {APP.map(([p, el]) => <Route key={p} path={p} element={<Guard>{el}</Guard>} />)}
      <Route path="*" element={<Guard><SpecScreen /></Guard>} />
    </Routes>
  )
}
