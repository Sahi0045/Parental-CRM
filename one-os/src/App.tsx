import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Shell } from './components/Shell'
import { useStore } from './store'
import { ChooseWorkspace, Invite, Recover, SignedOut, SignIn, Setup, Verify, Welcome } from './screens/Auth'
import { Businesses, Hq, Personal } from './screens/Hq'
import { Approvals, Flow, Inbox, Notifications } from './screens/Work'
import { Calendar } from './screens/Calendar'
import { Ai, Scan, Voice } from './screens/Ai'
import { Connect, Profile, ProfileConnections, ProfileEdit, ProfileSecurity, ProfileWorkspaces, Settings } from './screens/Account'
import { SpecScreen } from './screens/SpecScreen'
import { BusinessHome } from './screens/Business'

function Guard({ children }: { children: ReactNode }) {
  const { session } = useStore()
  const loc = useLocation()
  if (!session) return <Navigate to="/welcome" replace state={{ from: loc.pathname }} />
  return <Shell>{children}</Shell>
}

const APP: [string, ReactNode][] = [
  ['/hq', <Hq />], ['/nivixpe', <BusinessHome id="nivixpe" />], ['/jetsetterss', <BusinessHome id="jetsetterss" />], ['/vimex', <BusinessHome id="vimex" />], ['/dine', <BusinessHome id="dine" />], ['/businesses', <Businesses />], ['/me', <Personal />],
  ['/approvals', <Approvals />], ['/flow', <Flow />], ['/inbox', <Inbox />], ['/calendar', <Calendar />], ['/notifications', <Notifications />],
  ['/ai', <Ai />], ['/voice', <Voice />], ['/scan', <Scan />], ['/connect', <Connect />], ['/settings', <Settings />],
  ['/profile', <Profile />], ['/profile/edit', <ProfileEdit />], ['/profile/security', <ProfileSecurity />], ['/profile/workspaces', <ProfileWorkspaces />], ['/profile/connections', <ProfileConnections />],
]

export default function App() {
  const { session } = useStore()
  return (
    <Routes>
      <Route path="/" element={<Navigate to={session ? (localStorage.getItem('one.home') || '/hq') : '/welcome'} replace />} />
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/sign-in" element={<SignIn />} />
      <Route path="/sign-in/verify" element={<Verify />} />
      <Route path="/choose-workspace" element={<ChooseWorkspace />} />
      <Route path="/recover" element={<Recover />} />
      <Route path="/signed-out" element={<SignedOut />} />
      <Route path="/invite/:token" element={<Invite />} />
      <Route path="/setup" element={<Setup />} />
      {APP.map(([p, el]) => <Route key={p} path={p} element={<Guard>{el}</Guard>} />)}
      <Route path="*" element={<Guard><SpecScreen /></Guard>} />
    </Routes>
  )
}
