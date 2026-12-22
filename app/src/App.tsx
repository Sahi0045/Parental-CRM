import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { Shell } from './components/Shell'
import { ToastProvider } from './components/overlay'
import { StoreProvider } from './store'
import { AuthProvider, RequireAuth } from './auth'
import { OverlayHost } from './overlays/registry'
import Today from './screens/Today'
import Squads from './screens/Squads'
import SquadDetail from './screens/SquadDetail'
import Advisors from './screens/Advisors'
import Content from './screens/Content'
import Leads from './screens/Leads'
import LeadDetail from './screens/LeadDetail'
import Campaigns from './screens/Campaigns'
import AdvisorProfile from './screens/AdvisorProfile'
import Clients from './screens/Clients'
import BecomeAdvisor from './screens/BecomeAdvisor'
import SignIn from './screens/SignIn'
import Quote from './screens/Quote'
import TripReview from './screens/TripReview'
import PublicSquad from './screens/PublicSquad'
import Settings from './screens/Settings'
import NotFound from './screens/NotFound'
import Welcome from './screens/Welcome'
import Profile from './screens/Profile'
import GetApp from './screens/GetApp'
import AppHome from './app/AppHome'
import AppShare from './app/AppShare'
import AppLeads from './app/AppLeads'
import AppMe from './app/AppMe'
import AppMeEdit from './app/AppMeEdit'

function Bare({ children }: { children: React.ReactNode }) {
  return <>{children}<OverlayHost /></>
}

const router = createBrowserRouter([
  {
    element: <RequireAuth role="team"><Shell /></RequireAuth>,
    children: [
      { path: '/', element: <Today /> },                         // 01
      { path: '/squads', element: <Squads /> },                  // 02
      { path: '/squads/:id', element: <SquadDetail /> },         // 03
      { path: '/squads/:id/review', element: <TripReview /> },   // new · Review step
      { path: '/advisors', element: <Advisors /> },              // 04
      { path: '/advisors/:id', element: <AdvisorProfile /> },    // 09
      { path: '/content', element: <Content /> },                // 05
      { path: '/leads', element: <Leads /> },                    // 06
      { path: '/leads/:id', element: <LeadDetail /> },           // 07
      { path: '/leads/:id/quote', element: <Quote /> },          // new · Quote step
      { path: '/campaigns', element: <Campaigns /> },            // 08
      { path: '/clients', element: <Clients /> },                // 10
      { path: '/settings', element: <Settings /> },              // new
      { path: '/profile', element: <Profile /> },                // new · my profile
      { path: '*', element: <NotFound /> },
    ],
  },
  { path: '/become-an-advisor', element: <Bare><BecomeAdvisor /></Bare> }, // 11 (public)
  { path: '/sign-in', element: <SignIn /> },                                // new (public)
  { path: '/welcome', element: <Welcome /> },                               // new · set-up after a new number is verified
  { path: '/get-app', element: <GetApp /> },                                // public · Android app download
  { path: '/s/:slug', element: <Bare><PublicSquad /></Bare> },             // new (public)
  { path: '/app', element: <RequireAuth role="advisor"><AppHome /></RequireAuth> },                                   // 14
  { path: '/app/share', element: <RequireAuth role="advisor"><AppShare /></RequireAuth> },                            // 15
  { path: '/app/leads', element: <RequireAuth role="advisor"><AppLeads /></RequireAuth> },                            // new
  { path: '/app/me', element: <RequireAuth role="advisor"><AppMe /></RequireAuth> },                                   // new
  { path: '/app/me/edit', element: <RequireAuth role="advisor"><AppMeEdit /></RequireAuth> },                         // new · edit profile
])

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </StoreProvider>
    </AuthProvider>
  )
}
