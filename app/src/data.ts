// Sample data, taken from the Figma screens. Names and numbers are sample data;
// the ₹11,999–13,499 Shimla Squad price is a draft that still needs costing.

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN')
export const lakh = (n: number) => '₹' + (n / 100000).toFixed(1).replace(/\.0$/, '') + 'L'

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

export const leads: Lead[] = [
  { id: 'kavya-iyer', ref: 'JS-LD-0412', name: 'Kavya Iyer', kind: 'College trip', seats: 10, value: 124990, source: 'Instagram', next: 'Call 10:30', stage: 'New enquiry', city: 'Chandigarh', advisor: 'Meera Joshi' },
  { id: 'harsh-vardhan', ref: 'JS-LD-0415', name: 'Harsh Vardhan', kind: 'Family', seats: 6, value: 54000, source: 'Phone', next: 'Call 14:00', stage: 'New enquiry', city: 'Delhi' },
  { id: 'simran-gill', ref: 'JS-LD-0417', name: 'Simran Gill', kind: 'Friends', seats: 10, value: 119990, source: 'Advisor · Meera', next: 'WhatsApp today', stage: 'New enquiry', city: 'Chandigarh', advisor: 'Meera Joshi' },
  { id: 'ritesh-malhotra', ref: 'JS-LD-0398', name: 'Ritesh Malhotra', kind: 'Office', seats: 12, value: 168000, source: 'WhatsApp', next: 'Send itinerary', stage: 'Contacted', city: 'Gurugram' },
  { id: 'aditi-rao', ref: 'JS-LD-0401', name: 'Aditi Rao', kind: 'Friends', seats: 8, value: 99992, source: 'WhatsApp', next: 'Follow up Mon', stage: 'Contacted', city: 'Noida' },
  { id: 'farhan-ali', ref: 'JS-LD-0404', name: 'Farhan Ali', kind: 'Family', seats: 5, value: 47500, source: 'Phone', next: 'Call Tue', stage: 'Contacted', city: 'Delhi' },
  { id: 'sameer-bhat', ref: 'JS-LD-0388', name: 'Sameer Bhat', kind: 'Offsite', seats: 20, value: 259980, source: 'Email', next: 'Quote due 21 Dec', stage: 'Quote sent', city: 'Delhi' },
  { id: 'neha-kapoor', ref: 'JS-LD-0391', name: 'Neha Kapoor', kind: 'Squad', seats: 10, value: 129990, source: 'Advisor · Arjun', next: 'Send deposit link', stage: 'Quote sent', city: 'Noida', advisor: 'Arjun Khanna' },
  { id: 'ananya-sharma', ref: 'JS-LD-0377', name: 'Ananya Sharma', kind: 'Squad', seats: 10, value: 116991, source: 'WhatsApp', next: '6 of 9 paid', stage: 'Deposit paid', city: 'Delhi', advisor: 'Meera Joshi' },
  { id: 'vikram-sethi', ref: 'JS-LD-0380', name: 'Vikram Sethi', kind: 'Pilgrimage', seats: 14, value: 140000, source: 'Phone', next: 'Balance 10 Jan', stage: 'Deposit paid', city: 'Jammu', advisor: 'Imran Qureshi' },
  { id: 'rohit-verma', ref: 'JS-LD-0360', name: 'Rohit Verma', kind: 'Squad', seats: 10, value: 129990, source: 'Review asked', next: 'Review 2 Jan', stage: 'Travelled', city: 'Gurugram' },
]

export const stageTotals: Record<Stage, { count: number; value: string }> = {
  'New enquiry': { count: 8, value: '₹6.9L' },
  Contacted: { count: 6, value: '₹7.2L' },
  'Quote sent': { count: 5, value: '₹6.1L' },
  'Deposit paid': { count: 4, value: '₹5.3L' },
  Travelled: { count: 3, value: '₹3.1L' },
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
export const squads: Squad[] = [
  { id: 'new-year-squad', ref: 'JS-SHM-0119', from: 'Delhi', to: 'Shimla', name: 'New Year Squad · Golden Oak', dates: '28 – 31 Dec', travellers: 10, seats: 10, status: 'Travelling', host: 'Rohit Verma', value: 129990 },
  { id: 'republic-day-squad', ref: 'JS-SHM-0124', from: 'Delhi', to: 'Shimla', name: 'Republic Day Squad', dates: '24 – 27 Jan', travellers: 9, seats: 10, status: 'Confirmed', host: 'Meera Joshi', value: 116991 },
  { id: 'manali-offsite', ref: 'JS-MNL-0031', from: 'Delhi', to: 'Manali', name: 'Office offsite · 12 pax', dates: '6 – 9 Feb', travellers: 12, seats: 12, status: 'Quote sent', host: 'Arjun Khanna', value: 168000 },
  { id: 'valentines-weekend', ref: 'JS-SHM-0127', from: 'Delhi', to: 'Shimla', name: 'Valentine’s Long Weekend', dates: '13 – 16 Feb', travellers: 7, seats: 10, status: 'Filling', host: 'Meera Joshi', value: 90993 },
  { id: 'haridwar-family', ref: 'JS-HDW-0012', from: 'Delhi', to: 'Haridwar', name: 'Family pilgrimage', dates: '21 – 23 Feb', travellers: 6, seats: 6, status: 'Enquiring', host: 'Imran Qureshi', value: 54000 },
  { id: 'kasauli-college', ref: 'JS-KSL-0008', from: 'Chandigarh', to: 'Kasauli', name: 'College batch trip', dates: '1 – 3 Mar', travellers: 10, seats: 10, status: 'Enquiring', host: 'Priya Menon', value: 124990 },
  { id: 'vaishno-devi', ref: 'JS-VSD-0021', from: 'Delhi', to: 'Vaishno Devi', name: 'Pilgrimage · 14 pax', dates: '14 – 17 Mar', travellers: 14, seats: 14, status: 'Confirmed', host: 'Imran Qureshi', value: 140000 },
]

export const republicDayTravellers = [
  { name: 'Ananya Sharma', short: 'Ananya', paid: true },
  { name: 'Kunal Mehta', short: 'Kunal', paid: true },
  { name: 'Riya Sood', short: 'Riya', paid: true },
  { name: 'Dev Verma', short: 'Dev', paid: true },
  { name: 'Nisha Pant', short: 'Nisha', paid: true },
  { name: 'Sahil Kohli', short: 'Sahil', paid: true },
  { name: 'Tara Joshi', short: 'Tara', paid: false },
  { name: 'Yash Bansal', short: 'Yash', paid: false },
  { name: 'Mehak Gupta', short: 'Mehak', paid: false },
]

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
export const advisors: Advisor[] = [
  { id: 'meera-joshi', name: 'Meera Joshi', city: 'Chandigarh', niche: 'College groups', tier: 'Pathfinder', seats: 9, earned: 38400, since: 'Aug 2026' },
  { id: 'arjun-khanna', name: 'Arjun Khanna', city: 'Delhi', niche: 'Office offsites', tier: 'Guide', seats: 7, earned: 29750, since: 'Sep 2026' },
  { id: 'priya-menon', name: 'Priya Menon', city: 'Bengaluru', niche: 'Family trips', tier: 'Guide', seats: 5, earned: 21200, since: 'Sep 2026' },
  { id: 'imran-qureshi', name: 'Imran Qureshi', city: 'Lucknow', niche: 'Pilgrimage', tier: 'Explorer', seats: 4, earned: 12800, since: 'Oct 2026' },
  { id: 'tanvi-desai', name: 'Tanvi Desai', city: 'Pune', niche: 'Friends trips', tier: 'Explorer', seats: 3, earned: 9600, since: 'Nov 2026' },
  { id: 'karan-bedi', name: 'Karan Bedi', city: 'Jaipur', niche: 'Honeymoon', tier: 'Explorer', seats: 0, earned: 0, since: 'Dec 2026' },
]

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
export const clients: Client[] = [
  { id: 'ananya-sharma', name: 'Ananya Sharma', role: 'Organiser', city: 'Delhi', trips: 2, lastTrip: 'Shimla · Jan 2027', lifetime: 194991, source: 'WhatsApp' },
  { id: 'rohit-verma', name: 'Rohit Verma', role: 'Organiser', city: 'Gurugram', trips: 3, lastTrip: 'Shimla · Dec 2026', lifetime: 312400, source: 'Referral' },
  { id: 'vikram-sethi', name: 'Vikram Sethi', role: 'Organiser', city: 'Jammu', trips: 1, lastTrip: 'Vaishno Devi · Mar', lifetime: 140000, source: 'Phone' },
  { id: 'neha-kapoor', name: 'Neha Kapoor', role: 'Organiser', city: 'Noida', trips: 1, lastTrip: 'Shimla · quote sent', lifetime: 0, source: 'Advisor' },
  { id: 'sunita-mehra', name: 'Sunita Mehra', role: 'Traveller', city: 'Delhi', trips: 2, lastTrip: 'Kasauli · Oct 2026', lifetime: 27800, source: 'Referral' },
  { id: 'dev-verma', name: 'Dev Verma', role: 'Traveller', city: 'Delhi', trips: 1, lastTrip: 'Shimla · Jan 2027', lifetime: 12999, source: 'Squad' },
  { id: 'pooja-khanna', name: 'Pooja Khanna', role: 'Organiser', city: 'Chandigarh', trips: 2, lastTrip: 'Manali · Nov 2026', lifetime: 206000, source: 'Instagram' },
  { id: 'aman-jain', name: 'Aman Jain', role: 'Traveller', city: 'Jaipur', trips: 1, lastTrip: 'Haridwar · Sep 2026', lifetime: 9000, source: 'Phone' },
]

/* ---------- Content ---------- */
export type PostType = 'Reel' | 'Carousel' | 'Story'
export const weekDays = [
  { d: 'Mon', n: 21 }, { d: 'Tue', n: 22 }, { d: 'Wed', n: 23 }, { d: 'Thu', n: 24 },
  { d: 'Fri', n: 25 }, { d: 'Sat', n: 26 }, { d: 'Sun', n: 27 },
]
export const posts: Record<'jetsetterss' | 'advisors', { type: PostType; title: string }[]> = {
  jetsetterss: [
    { type: 'Reel', title: 'Snow on Mall Road' },
    { type: 'Carousel', title: 'What a Squad includes' },
    { type: 'Reel', title: 'Meet host Meera' },
    { type: 'Story', title: 'Hills or beach?' },
    { type: 'Reel', title: 'Christmas in Shimla' },
    { type: 'Reel', title: 'Tempo traveller tour' },
    { type: 'Carousel', title: 'Republic Day: 1 seat left' },
  ],
  advisors: [
    { type: 'Reel', title: 'A day as an advisor' },
    { type: 'Carousel', title: 'How the ₹1,000 bonus works' },
    { type: 'Story', title: 'Need experience? Q&A' },
    { type: 'Reel', title: 'Meera filled 9 seats' },
    { type: 'Carousel', title: 'Academy, module 1' },
    { type: 'Story', title: 'Live join call, 7pm' },
    { type: 'Reel', title: 'Earnings explained' },
  ],
}

/* ---------- Follow-ups & notifications ---------- */
export const followUps = [
  { name: 'Kavya Iyer', what: 'College trip · 10 seats', time: '10:30', icon: 'phone' as const, lead: 'kavya-iyer' },
  { name: 'Ritesh Malhotra', what: 'Send January itinerary', time: '11:15', icon: 'message' as const, lead: 'ritesh-malhotra' },
  { name: 'Neha Kapoor', what: 'Deposit reminder', time: '12:00', icon: 'message' as const, lead: 'neha-kapoor' },
  { name: 'Sameer Bhat', what: 'Offsite quote · 20 pax', time: '15:30', icon: 'phone' as const, lead: 'sameer-bhat' },
]

export type NoteKind = 'Leads' | 'Advisors' | 'Payments' | 'Other'
export const notifications = [
  { day: 'Today', kind: 'Leads' as NoteKind, icon: 'message' as const, tone: 'teal', title: 'Kavya Iyer replied on WhatsApp', sub: '“Can you share the itinerary?”', time: '2 min', unread: true, to: '/leads/kavya-iyer' },
  { day: 'Today', kind: 'Payments' as NoteKind, icon: 'rupee' as const, tone: 'ink', title: 'Deposit received from Dev Verma', sub: '₹9,750 · Republic Day Squad', time: '18 min', unread: true, to: '/squads/republic-day-squad' },
  { day: 'Today', kind: 'Advisors' as NoteKind, icon: 'users' as const, tone: 'white', title: 'New advisor application', sub: 'Riya Kapoor, Jaipur · 30–100 people a year', time: '1 h', unread: true, to: '/advisors' },
  { day: 'Today', kind: 'Leads' as NoteKind, icon: 'calendar' as const, tone: 'white', title: 'Quote due today', sub: 'Sameer Bhat · office offsite, 20 people', time: '2 h', unread: true, to: '/leads/sameer-bhat' },
  { day: 'Yesterday', kind: 'Other' as NoteKind, icon: 'mountain' as const, tone: 'plain', title: 'Republic Day Squad is 9/10 full', sub: 'One seat left before 24 Jan', time: '', unread: false, to: '/squads/republic-day-squad' },
  { day: 'Yesterday', kind: 'Other' as NoteKind, icon: 'camera' as const, tone: 'plain', title: '“Snow on Mall Road” passed 6K reach', sub: '14 DMs and 3 squad enquiries', time: '', unread: false, to: '/content' },
  { day: 'Yesterday', kind: 'Other' as NoteKind, icon: 'bell' as const, tone: 'plain', title: 'Cold email starts in 2 days', sub: 'The new mailbox finishes warming on 22 Dec', time: '', unread: false, to: '/campaigns' },
]

export const team = ['Meera Joshi', 'Arjun Khanna', 'Priya Menon']
