import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { Shell } from './components/Shell'
import { ToastProvider } from './components/overlay'
import { StoreProvider } from './store'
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
import AppHome from './app/AppHome'
import AppShare from './app/AppShare'
import AppLeads from './app/AppLeads'
import AppMe from './app/AppMe'

function Bare({ children }: { children: React.ReactNode }) {
  return <>{children}<OverlayHost /></>
}

const router = createBrowserRouter([
  {
    element: <Shell />,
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
      { path: '*', element: <NotFound /> },
    ],
  },
  { path: '/become-an-advisor', element: <Bare><BecomeAdvisor /></Bare> }, // 11 (public)
  { path: '/sign-in', element: <SignIn /> },                                // new (public)
  { path: '/s/:slug', element: <Bare><PublicSquad /></Bare> },             // new (public)
  { path: '/app', element: <AppHome /> },                                   // 14
  { path: '/app/share', element: <AppShare /> },                            // 15
  { path: '/app/leads', element: <AppLeads /> },                            // new
  { path: '/app/me', element: <AppMe /> },                                  // new
])

export default function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </StoreProvider>
  )
}
