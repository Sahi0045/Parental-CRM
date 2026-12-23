// Shared types, the pipeline stages, formatting helpers and the Academy course outline.
// All records (leads, squads, clients…) live in Supabase; see store.tsx.

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN')
/** ₹ in lakh for big totals (₹14.2L); amounts under a lakh stay in rupees (₹0, ₹54,000). */
export const lakh = (n: number) => (Math.abs(n) < 100000 ? inr(n) : '₹' + (n / 100000).toFixed(1).replace(/\.0$/, '') + 'L')

/* ---------- Pipeline ---------- */
export const stages = ['New enquiry', 'Contacted', 'Quote sent', 'Deposit paid', 'Travelled'] as const
export type Stage = (typeof stages)[number]
export const stageColor: Record<Stage, string> = {
  'New enquiry': '#8a8a8a',
  Contacted: '#5fb3d3',
  'Quote sent': '#e8a33d',
  'Deposit paid': '#055b75',
  Travelled: '#333333',
}

export type Lead = {
  id: string
  ref: string
  name: string
  kind: string
  seats: number
  value: number
  source: string
  next: string
  stage: Stage
  city?: string
  advisor?: string
}



/* ---------- Squads ---------- */
export type SquadStatus = 'Travelling' | 'Confirmed' | 'Quote sent' | 'Filling' | 'Enquiring' | 'Travelled'
export type Squad = {
  id: string
  ref: string
  from: string
  to: string
  name: string
  dates: string
  travellers: number
  seats: number
  status: SquadStatus
  host: string
  value: number
}


/* ---------- Advisors ---------- */
export type Advisor = {
  id: string
  name: string
  city: string
  niche: string
  tier: 'Pathfinder' | 'Guide' | 'Explorer'
  seats: number
  earned: number
  since: string
}

export const academyModules = [
  { name: 'Selling a Shimla Squad', pct: 92 },
  { name: 'WhatsApp follow-ups', pct: 76 },
  { name: 'Quoting & your margin', pct: 58 },
  { name: 'Instagram for advisors', pct: 34 },
]

/* ---------- Clients ---------- */
export type Client = {
  id: string
  name: string
  role: 'Organiser' | 'Traveller'
  city: string
  trips: number
  lastTrip: string
  lifetime: number
  source: string
}

/* ---------- Content ---------- */
export type PostType = 'Reel' | 'Carousel' | 'Story'

/* ---------- Follow-ups & notifications ---------- */

export type NoteKind = 'Leads' | 'Advisors' | 'Payments' | 'Other'

