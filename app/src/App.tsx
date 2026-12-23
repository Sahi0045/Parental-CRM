import { lazy, Suspense, useEffect } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { Shell } from './components/Shell'
import { ToastProvider, useToast } from './components/overlay'
import { StoreProvider, useStore } from './store'
import { AuthProvider, AuthSplash, RequireAuth } from './auth'
import { OverlayHost } from './overlays/registry'
import { UpdateBanner } from './components/UpdateBanner'
const Today = lazy(() => import('./screens/Today'))
const Squads = lazy(() => import('./screens/Squads'))
const SquadDetail = lazy(() => import('./screens/SquadDetail'))
const Advisors = lazy(() => import('./screens/Advisors'))
const Content = lazy(() => import('./screens/Content'))
const Leads = lazy(() => import('./screens/Leads'))
const LeadDetail = lazy(() => import('./screens/LeadDetail'))
const Campaigns = lazy(() => import('./screens/Campaigns'))
const AdvisorProfile = lazy(() => import('./screens/AdvisorProfile'))
const Clients = lazy(() => import('./screens/Clients'))
const BecomeAdvisor = lazy(() => import('./screens/BecomeAdvisor'))
import SignIn from './screens/SignIn'
const Quote = lazy(() => import('./screens/Quote'))
const TripReview = lazy(() => import('./screens/TripReview'))
const PublicSquad = lazy(() => import('./screens/PublicSquad'))
const Settings = lazy(() => import('./screens/Settings'))
const NotFound = lazy(() => import('./screens/NotFound'))
import SignUp from './screens/Welcome'
const Profile = lazy(() => import('./screens/Profile'))
const GetApp = lazy(() => import('./screens/GetApp'))
const Tasks = lazy(() => import('./screens/Tasks'))
const Legal = lazy(() => import('./screens/Legal'))
const AppHome = lazy(() => import('./app/AppHome'))
const AppShare = lazy(() => import('./app/AppShare'))
const AppLeads = lazy(() => import('./app/AppLeads'))
const AppMe = lazy(() => import('./app/AppMe'))
const AppMeEdit = lazy(() => import('./app/AppMeEdit'))

function Bare({ children }: { children: React.ReactNode }) {
  return <><Suspense fallback={<AuthSplash />}>{children}</Suspense><OverlayHost /></>
}
/* Screens load on demand (one small file each); this shows while one arrives. */
const S = ({ children }: { children: React.ReactNode }) => <Suspense fallback={<AuthSplash />}>{children}</Suspense>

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
      { path: '/tasks', element: <Tasks /> },                    // new · tasks and team tracker
      { path: '*', element: <NotFound /> },
    ],
  },
  { path: '/become-an-advisor', element: <Bare><BecomeAdvisor /></Bare> }, // 11 (public)
  { path: '/sign-in', element: <SignIn /> },                                // new (public)
  { path: '/sign-up', element: <SignUp /> },                                // new · create an account
  { path: '/welcome', element: <Navigate to="/sign-up" replace /> },
  { path: '/get-app', element: <S><GetApp /></S> },
  { path: '/privacy', element: <S><Legal page="privacy" /></S> },                       // public · privacy notice
  { path: '/terms', element: <S><Legal page="terms" /></S> },                           // public · terms of use                                // public · Android app download
  { path: '/s/:slug', element: <Bare><PublicSquad /></Bare> },             // new (public)
  { path: '/app', element: <RequireAuth role="advisor"><S><AppHome /></S></RequireAuth> },                                   // 14
  { path: '/app/share', element: <RequireAuth role="advisor"><S><AppShare /></S></RequireAuth> },                            // 15
  { path: '/app/leads', element: <RequireAuth role="advisor"><S><AppLeads /></S></RequireAuth> },                            // new
  { path: '/app/me', element: <RequireAuth role="advisor"><S><AppMe /></S></RequireAuth> },                                   // new
  { path: '/app/me/edit', element: <RequireAuth role="advisor"><S><AppMeEdit /></S></RequireAuth> },                         // new · edit profile
])

/* A save that Supabase rejected (offline, no permission…) shows as a toast; the store has already reloaded. */
function StoreErrors() {
  const { error } = useStore()
  const toast = useToast()
  useEffect(() => { if (error) toast(`Couldn’t save: ${error.message}`) }, [error, toast])
  return null
}

/* Once someone is signed in, fetch their home screen's code in the background so it opens instantly. */
function PrefetchHome() {
  const { state } = useStore()
  useEffect(() => {
    if (!state.loaded) return
    const t = setTimeout(() => { import('./screens/Today'); import('./screens/Leads'); import('./app/AppHome'); import('./app/AppLeads') }, 1200)
    return () => clearTimeout(t)
  }, [state.loaded])
  return null
}

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <ToastProvider>
          <StoreErrors />
          <PrefetchHome />
          <UpdateBanner />
          <RouterProvider router={router} />
        </ToastProvider>
      </StoreProvider>
    </AuthProvider>
  )
}
