import type { ComponentType } from 'react'
import { useOverlay } from '../components/overlay'
import NewLead from './NewLead'
import Notifications from './Notifications'
import NewSquad from './NewSquad'
import InviteAdvisor from './InviteAdvisor'
import PlanPost from './PlanPost'
import NewCampaign from './NewCampaign'
import CollectDeposits from './CollectDeposits'
import AddClient from './AddClient'
import Search from './Search'
import Share from './Share'
import NewBroadcast from './NewBroadcast'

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
}

export function OverlayHost() {
  const { current, close } = useOverlay()
  const C = current ? overlays[current] : undefined
  return C ? <C onClose={close} /> : null
}
