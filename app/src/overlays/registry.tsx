import { lazy, Suspense, type ComponentType } from 'react'
import { useOverlay } from '../components/overlay'
const NewLead = lazy(() => import('./NewLead'))
const Notifications = lazy(() => import('./Notifications'))
const NewSquad = lazy(() => import('./NewSquad'))
const InviteAdvisor = lazy(() => import('./InviteAdvisor'))
const PlanPost = lazy(() => import('./PlanPost'))
const NewCampaign = lazy(() => import('./NewCampaign'))
const CollectDeposits = lazy(() => import('./CollectDeposits'))
const AddClient = lazy(() => import('./AddClient'))
const Search = lazy(() => import('./Search'))
const Share = lazy(() => import('./Share'))
const NewBroadcast = lazy(() => import('./NewBroadcast'))
const TaskEditor = lazy(() => import('./TaskEditor'))

// ?modal=<key> opens the overlay. Every overlay gets onClose.
export const overlays: Record<string, ComponentType<{ onClose: () => void }>> = {
  'new-lead': NewLead,            // 12 · Figma
  notifications: Notifications,   // 13 · Figma
  'new-squad': NewSquad,          // new
  'invite-advisor': InviteAdvisor, // new
  'plan-post': PlanPost,          // new
  'new-campaign': NewCampaign,    // new
  'collect-deposits': CollectDeposits, // new
  'add-client': AddClient,        // new
  search: Search,                 // new
  share: Share,                   // new
  'new-broadcast': NewBroadcast,  // new · Resend email broadcast
  task: TaskEditor,               // new · add or edit a task
}

export function OverlayHost() {
  const { current, close } = useOverlay()
  const C = current ? overlays[current] : undefined
  return C ? <Suspense fallback={null}><C onClose={close} /></Suspense> : null
}
