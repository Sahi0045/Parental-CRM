// Spec-driven module screens (Figma 14–54). Every number here is illustrative demo data.
import type { Tone, WsId } from './workspaces'

export type Cell = string | { p: number } | { b: string; tone: Tone } | { two: [string, string] }
export type Block =
  | { t: 'table'; title: string; sub?: string; cols: string[]; rows: Cell[][]; to?: string }
  | { t: 'rows'; title: string; sub?: string; items: [string, string, string, string?, Tone?][]; to?: string }
  | { t: 'bars'; title: string; sub?: string; big?: string; values: number[]; labels: string[] }
  | { t: 'stages'; title: string; sub?: string; items: [string, string, number][] }
  | { t: 'accent'; title: string; body: string; cta?: [string, string]; kind?: 'accent' | 'deep' }
  | { t: 'fields'; title: string; sub?: string; items: [string, string][] }
  | { t: 'toggles'; title: string; sub?: string; items: [string, string, boolean][] }
  | { t: 'text'; title: string; body: string }
export interface Spec { title: string; sub: string; ws: WsId; kpis?: [string, string, string?][]; cols: Block[][]; actions?: string[] }

const st = (b: string, tone: Tone): Cell => ({ b, tone })
const ok = (b: string) => st(b, 'good'), warn = (b: string) => st(b, 'warning'), bad = (b: string) => st(b, 'critical'), info = (b: string) => st(b, 'info')
const two = (a: string, b: string): Cell => ({ two: [a, b] })
const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const SPECS: Record<string, Spec> = {
  /* ---------------- NivixPe ---------------- */
  '/nivixpe': { title: 'NivixPe', sub: 'Founder & CEO · payments infrastructure', ws: 'nivixpe', actions: ['Board pack', 'New update'],
    kpis: [['Monthly volume', '₹412Cr', '+18% vs Nov'], ['Merchants live', '2,184', '+126 this month'], ['Runway', '22 mo', 'at current burn'], ['Uptime', '99.98%', '30-day']],
    cols: [
      [{ t: 'bars', title: 'Payment volume', sub: 'Last six months, ₹ crore', big: '₹412Cr', values: [228, 261, 290, 318, 349, 412], labels: months }],
      [{ t: 'table', title: 'Investor pipeline', sub: 'Series A · target ₹120Cr', to: '/nivixpe/investors/aurora-ventures', cols: ['Investor', 'Stage', 'Ticket'], rows: [
        [two('Aurora Ventures', 'Lead · Priya M.'), ok('Term sheet'), '₹45Cr'], [two('Kestrel Capital', 'Partner call'), info('Diligence'), '₹25Cr'], [two('Banyan Growth', 'Intro via board'), warn('First meeting'), '₹20Cr'], [two('Northgate', 'Angel syndicate'), info('Diligence'), '₹8Cr']] }],
      [{ t: 'accent', kind: 'deep', title: 'ONE AI briefing', body: 'RBI payment aggregator renewal is due in 19 days. Two documents are still missing from the regulatory file.', cta: ['Open regulatory', '/nivixpe/regulatory'] },
       { t: 'rows', title: 'Today', items: [['Board prep with CFO', '10:30 · 45 min', 'Now', 'cal', 'nivixpe'], ['Aurora diligence call', '14:00 · Meet', '2 pm', 'phone', 'nivixpe'], ['Sign merchant MSA', 'Awaiting you', 'Due', 'file', 'warning']] }],
    ] },
  '/nivixpe/investors/:id': { title: 'Aurora Ventures', sub: 'Series A lead · term sheet stage', ws: 'nivixpe', actions: ['Share data room', 'Log call'],
    kpis: [['Ticket', '₹45Cr', 'of ₹120Cr round'], ['Pre-money', '₹480Cr', 'proposed'], ['Days in stage', '9', 'target ≤ 14'], ['Diligence', '72%', '18 of 25 items']],
    cols: [
      [{ t: 'fields', title: 'Terms', sub: 'Draft term sheet v3', items: [['Instrument', 'CCPS'], ['Board seat', '1 + 1 observer'], ['Liquidation pref.', '1× non-participating'], ['ESOP top-up', '8% post'], ['Exclusivity', '30 days']] }],
      [{ t: 'stages', title: 'Diligence checklist', items: [['Financial', '6 of 6', 100], ['Legal', '5 of 7', 71], ['Tech & security', '4 of 6', 67], ['Regulatory', '3 of 6', 50]] }],
      [{ t: 'rows', title: 'Activity', items: [['Partner meeting', 'Priya M., Arjun K.', 'Dec 18', 'users', 'nivixpe'], ['Term sheet v3 received', 'Redlines from counsel', 'Dec 16', 'file', 'nivixpe'], ['Data room opened', '142 files shared', 'Dec 11', 'folder', 'nivixpe']] }],
    ] },
  '/nivixpe/regulatory': { title: 'Regulatory', sub: 'Licences, audits and filings', ws: 'nivixpe', actions: ['Upload filing'],
    kpis: [['Open filings', '4', '1 due this month'], ['PA licence', '19 days', 'renewal window'], ['Audit findings', '2', 'both low'], ['KYC pass rate', '96.4%', '+0.8 pt']],
    cols: [
      [{ t: 'table', title: 'Filings', cols: ['Filing', 'Regulator', 'Due', 'Status'], rows: [
        ['PA renewal', 'RBI', 'Jan 10', warn('Docs missing')], ['Quarterly MIS', 'RBI', 'Jan 15', info('Drafting')], ['SOC 2 Type II', 'Auditor', 'Feb 28', ok('On track')], ['DPDP notice', 'MeitY', 'Mar 31', ok('Filed')]] }],
      [{ t: 'stages', title: 'PA renewal file', sub: '7 of 9 documents', items: [['Net-worth certificate', 'Done', 100], ['Escrow audit', 'Done', 100], ['Board resolution', 'Pending signature', 60], ['Cyber audit', 'With auditor', 40]] },
       { t: 'accent', kind: 'deep', title: 'Reminder set', body: 'ONE AI will nudge the compliance lead every Monday until the file is complete.' }],
    ] },
  '/nivixpe/product': { title: 'Product', sub: 'Roadmap and adoption', ws: 'nivixpe',
    kpis: [['Active APIs', '38', '+3 this quarter'], ['Adoption — UPI Autopay', '41%', 'of merchants'], ['NPS', '62', '+5'], ['Open bugs', '27', '4 high']],
    cols: [[{ t: 'table', title: 'Roadmap', cols: ['Feature', 'Quarter', 'Progress'], rows: [['UPI Autopay v2', 'Q1', { p: 80 }], ['Merchant dashboard redesign', 'Q1', { p: 55 }], ['Cross-border payouts', 'Q2', { p: 20 }], ['Smart routing', 'Q2', { p: 35 }]] }],
      [{ t: 'bars', title: 'Weekly active merchants', values: [1620, 1710, 1790, 1880, 1990, 2050], labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'] }]] },
  '/nivixpe/engineering': { title: 'Engineering', sub: 'Delivery, reliability and incidents', ws: 'nivixpe',
    kpis: [['Deploys this week', '46', 'median 22 min'], ['Uptime', '99.98%', '30-day'], ['p95 latency', '182 ms', '−14 ms'], ['On-call pages', '3', 'all resolved']],
    cols: [[{ t: 'rows', title: 'Incidents', items: [['Settlement delay — Axis', 'Resolved in 18 min', 'Dec 19', 'alert', 'warning'], ['Webhook retries spike', 'Resolved in 6 min', 'Dec 14', 'zap', 'good'], ['Dashboard 500s', 'Resolved in 11 min', 'Dec 9', 'alert', 'good']] }],
      [{ t: 'stages', title: 'Sprint 48', sub: 'Ends Dec 27', items: [['Done', '31 pts', 62], ['In review', '9 pts', 18], ['In progress', '10 pts', 20]] }]] },
  '/nivixpe/board': { title: 'Board', sub: 'Meetings, packs and resolutions', ws: 'nivixpe', actions: ['Build board pack'],
    cols: [[{ t: 'rows', title: 'Upcoming', items: [['Q4 board meeting', 'Jan 8 · Bengaluru', 'Jan 8', 'cal', 'nivixpe'], ['Audit committee', 'Jan 22 · virtual', 'Jan 22', 'cal', 'nivixpe']] },
      { t: 'rows', title: 'Resolutions to sign', items: [['ESOP pool expansion', 'Circulated Dec 17', 'Sign', 'file', 'warning'], ['Bank mandate update', 'Circulated Dec 12', 'Sign', 'file', 'warning']] }],
      [{ t: 'fields', title: 'Board', items: [['You', 'Founder & CEO'], ['Meera S.', 'Independent'], ['Rahul T.', 'Seed investor'], ['Observer', 'Aurora (post-close)']] }]] },
  '/nivixpe/sales': { title: 'Sales', sub: 'Enterprise merchant pipeline', ws: 'nivixpe',
    kpis: [['Pipeline', '₹38Cr', 'annual volume'], ['Won this month', '14', '₹6.2Cr'], ['Win rate', '31%', '+4 pt'], ['Cycle', '41 days', 'median']],
    cols: [[{ t: 'table', title: 'Top deals', cols: ['Merchant', 'Stage', 'Annual volume'], rows: [[two('Zestly Foods', 'QSR · 420 outlets'), ok('Contract'), '₹9.4Cr'], [two('UrbanKart', 'E-commerce'), info('Pilot'), '₹7.1Cr'], [two('Medivia', 'Pharmacy chain'), warn('Pricing'), '₹4.8Cr']] }],
      [{ t: 'stages', title: 'Funnel', items: [['Qualified', '64', 100], ['Demo', '38', 59], ['Pilot', '17', 27], ['Contract', '9', 14]] }]] },

  /* ---------------- Jetsetterss ---------------- */
  '/jetsetterss': { title: 'Jetsetterss', sub: 'Marketing Head · travel', ws: 'jetsetterss', actions: ['New campaign'],
    kpis: [['Bookings (Dec)', '3,912', '+22% vs Nov'], ['Marketing ROI', '4.6×', 'blended'], ['CAC', '₹1,240', '−9%'], ['Partners live', '86', '+7']],
    cols: [
      [{ t: 'bars', title: 'Bookings', sub: 'Last six months', big: '3,912', values: [2240, 2510, 2390, 2980, 3200, 3912], labels: months }],
      [{ t: 'table', title: 'Campaigns', to: '/jetsetterss/campaigns/monsoon-escapes', cols: ['Campaign', 'Channel', 'ROI'], rows: [[two('Monsoon Escapes', 'Kerala · Goa'), 'Meta + Google', '5.2×'], [two('Winter in Kashmir', 'Packages'), 'Instagram', '4.1×'], [two('Dubai Shopping Fest', 'Flights + hotels'), 'Google', '3.6×']] }],
      [{ t: 'accent', title: 'Advisor of the month', body: 'Ananya R. closed 64 bookings worth ₹48L. Commission run is ready for your approval.', cta: ['Review commissions', '/jetsetterss/commissions'] },
       { t: 'rows', title: 'Today', items: [['Creative review', '11:00 · studio', '11 am', 'camera', 'jetsetterss'], ['Partner call — Vistara Holidays', '15:30', '3:30', 'phone', 'jetsetterss']] }],
    ] },
  '/jetsetterss/partnerships': { title: 'Partnerships', sub: 'Airlines, hotels and DMCs', ws: 'jetsetterss', actions: ['Add partner'],
    kpis: [['Active partners', '86', '+7'], ['Revenue share', '₹1.9Cr', 'this quarter'], ['Renewals due', '5', 'next 30 days']],
    cols: [[{ t: 'table', title: 'Partners', cols: ['Partner', 'Type', 'Bookings', 'Status'], rows: [[two('Vistara Holidays', 'Airline packages'), 'Airline', '612', ok('Active')], [two('Taj Leisure', '42 properties'), 'Hotel', '488', ok('Active')], [two('Atlas DMC', 'Dubai, Bali'), 'DMC', '301', warn('Renewal')], [two('Seabird Cruises', 'Andaman'), 'Cruise', '96', info('New')]] }],
      [{ t: 'rows', title: 'Renewals', items: [['Atlas DMC', 'Contract ends Jan 14', '23 d', 'file', 'warning'], ['Coral Resorts', 'Contract ends Jan 30', '39 d', 'file', 'jetsetterss']] }]] },
  '/jetsetterss/campaigns/:id': { title: 'Monsoon Escapes', sub: 'Kerala · Goa · Coorg packages', ws: 'jetsetterss', actions: ['Duplicate', 'Pause'],
    kpis: [['Spend', '₹18.4L', 'of ₹25L'], ['Bookings', '1,208', 'attributed'], ['ROI', '5.2×', 'blended'], ['CTR', '3.8%', 'Meta + Google']],
    cols: [[{ t: 'bars', title: 'Bookings by week', values: [120, 180, 210, 260, 202, 236], labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'] }],
      [{ t: 'table', title: 'Channels', cols: ['Channel', 'Spend', 'ROI'], rows: [['Meta', '₹8.2L', '5.8×'], ['Google', '₹7.1L', '4.9×'], ['Influencers', '₹3.1L', '4.4×']] }],
      [{ t: 'rows', title: 'Creatives', items: [['Backwaters reel', '1.2M views', 'Top', 'camera', 'jetsetterss'], ['Goa sunset carousel', '640K reach', '2nd', 'camera', 'jetsetterss']] }]] },
  '/jetsetterss/advisors': { title: 'Advisors', sub: 'Travel advisor network', ws: 'jetsetterss',
    kpis: [['Advisors', '214', '+18'], ['Avg bookings', '18', 'per advisor / mo'], ['Top tier', '22', 'Gold']],
    cols: [[{ t: 'table', title: 'Leaderboard', cols: ['Advisor', 'City', 'Bookings', 'Value'], rows: [[two('Ananya R.', 'Gold'), 'Hyderabad', '64', '₹48L'], [two('Karthik V.', 'Gold'), 'Chennai', '52', '₹39L'], [two('Zoya F.', 'Silver'), 'Mumbai', '41', '₹31L'], [two('Rohit P.', 'Silver'), 'Pune', '37', '₹26L']] }],
      [{ t: 'stages', title: 'Onboarding', items: [['Applied', '46', 100], ['Trained', '29', 63], ['Certified', '18', 39]] }]] },
  '/jetsetterss/coupons': { title: 'Coupons', sub: 'Codes, usage and leakage', ws: 'jetsetterss', actions: ['Create code'],
    cols: [[{ t: 'table', title: 'Live codes', cols: ['Code', 'Discount', 'Used', 'Status'], rows: [['MONSOON15', '15%', '842', ok('Live')], ['FIRSTTRIP', '₹1,500', '1,204', ok('Live')], ['KASHMIR10', '10%', '216', warn('Ending')], ['STAFF50', '50%', '61', bad('Leak risk')]] }],
      [{ t: 'accent', kind: 'deep', title: 'Leak check', body: 'STAFF50 appeared on two coupon sites this week. ONE AI suggests capping it at 5 uses per account.' }]] },
  '/jetsetterss/merchandise': { title: 'Merchandise', sub: 'Branded travel kits', ws: 'jetsetterss',
    kpis: [['Units sold', '1,486', 'December'], ['Revenue', '₹7.4L', '+12%'], ['Low stock', '3', 'SKUs']],
    cols: [[{ t: 'table', title: 'Stock', cols: ['Item', 'Price', 'Stock'], rows: [['Passport wallet', '₹899', { p: 18 }], ['Carry-on tag set', '₹349', { p: 64 }], ['Neck pillow', '₹1,199', { p: 41 }], ['Travel journal', '₹599', { p: 12 }]] }]] },
  '/jetsetterss/commissions': { title: 'Commissions', sub: 'Advisor and partner payouts', ws: 'jetsetterss', actions: ['Approve run'],
    kpis: [['December run', '₹14.2L', '214 advisors'], ['Held', '₹62K', '4 disputes'], ['Paid YTD', '₹1.41Cr']],
    cols: [[{ t: 'table', title: 'December run', cols: ['Payee', 'Bookings', 'Amount', 'Status'], rows: [['Ananya R.', '64', '₹1.92L', warn('Awaiting you')], ['Karthik V.', '52', '₹1.56L', warn('Awaiting you')], ['Atlas DMC', '301', '₹2.4L', info('Partner')], ['Zoya F.', '41', '₹1.23L', bad('Disputed')]] }]] },
  '/jetsetterss/intelligence': { title: 'Market intelligence', sub: 'Demand, pricing and competitors', ws: 'jetsetterss',
    cols: [[{ t: 'bars', title: 'Search demand — Bali', sub: 'Index, last six months', values: [42, 48, 55, 61, 74, 88], labels: months }],
      [{ t: 'rows', title: 'Signals', items: [['Bali fares down 12%', 'IndiGo added daily non-stop', 'New', 'trend', 'good'], ['Competitor sale — Goa', '20% off till Dec 31', 'Watch', 'alert', 'warning'], ['Visa-free Thailand extended', 'Through 2027', 'New', 'plane', 'info']] }]] },

  /* ---------------- Vimex ---------------- */
  '/vimex': { title: 'Vimex', sub: 'Founder · fleet and mobility', ws: 'vimex', actions: ['Dispatch'],
    kpis: [['Trips today', '1,284', '+6% vs last Mon'], ['Fleet utilisation', '87%', '412 of 474'], ['On-time', '94.1%', '7-day'], ['Revenue (Dec)', '₹2.3Cr', '+11%']],
    cols: [
      [{ t: 'bars', title: 'Revenue', sub: 'Last six months, ₹ lakh', big: '₹2.3Cr', values: [168, 175, 182, 196, 207, 230], labels: months }],
      [{ t: 'table', title: 'Live trips', to: '/vimex/trips/vx-2291', cols: ['Trip', 'Driver', 'ETA'], rows: [[two('VX-2291', 'HITEC City → Airport'), 'Ravi K.', '18 min'], [two('VX-2288', 'Gachibowli → Kondapur'), 'Salim A.', '6 min'], [two('VX-2280', 'Warehouse run'), 'Prakash N.', bad('Delayed')]] }],
      [{ t: 'accent', title: 'Fuel alert', body: 'Diesel spend is 8% over plan this week. Three vehicles show idling above 40 minutes a day.', cta: ['Open fuel', '/vimex/fuel'] },
       { t: 'rows', title: 'Maintenance', items: [['TS09 EA 4412', 'Service overdue 3 days', 'Late', 'truck', 'critical'], ['TS07 UB 1180', 'Tyres due Dec 28', '6 d', 'truck', 'vimex']] }],
    ] },
  '/vimex/trips/:id': { title: 'Trip VX-2291', sub: 'HITEC City → RGIA Airport · corporate', ws: 'vimex', actions: ['Call driver', 'Share live link'],
    kpis: [['ETA', '18 min', '24 km left'], ['Fare', '₹1,240', 'corporate rate'], ['Speed', '52 km/h', 'within limit']],
    cols: [[{ t: 'stages', title: 'Progress', items: [['Pickup', '09:42', 100], ['On route', '31 of 55 km', 56], ['Drop', 'ETA 10:38', 0]] }],
      [{ t: 'fields', title: 'Details', items: [['Driver', 'Ravi K. · 4.9★'], ['Vehicle', 'TS09 EB 7781 · Ertiga'], ['Customer', 'Zentech Systems'], ['Payment', 'Monthly invoice']] }]] },
  '/vimex/fleet': { title: 'Fleet', sub: '474 vehicles across 3 cities', ws: 'vimex', actions: ['Add vehicle'],
    kpis: [['On road', '412', '87%'], ['In service', '38', '8%'], ['Idle', '24', '5%']],
    cols: [[{ t: 'table', title: 'Vehicles', cols: ['Vehicle', 'Type', 'Health', 'Status'], rows: [['TS09 EB 7781', 'Ertiga', { p: 92 }, ok('On trip')], ['TS09 EA 4412', 'Innova', { p: 48 }, bad('Service due')], ['TS07 UB 1180', 'Tata Ace', { p: 71 }, ok('On trip')], ['KA01 MK 2290', 'Dzire', { p: 85 }, info('Idle')]] }]] },
  '/vimex/drivers': { title: 'Drivers', sub: 'Rosters, ratings and safety', ws: 'vimex',
    kpis: [['Active today', '398', 'of 451'], ['Avg rating', '4.78', '★'], ['Safety alerts', '5', 'this week']],
    cols: [[{ t: 'table', title: 'Drivers', cols: ['Driver', 'Trips', 'Rating', 'Status'], rows: [[two('Ravi K.', 'Hyderabad'), '1,842', '4.9', ok('On trip')], [two('Salim A.', 'Hyderabad'), '1,210', '4.8', ok('On trip')], [two('Prakash N.', 'Bengaluru'), '960', '4.6', warn('Delayed')]] }]] },
  '/vimex/billing': { title: 'Billing', sub: 'Corporate invoices and collections', ws: 'vimex',
    kpis: [['Outstanding', '₹48.6L', '23 invoices'], ['Overdue', '₹11.2L', '6 invoices'], ['DSO', '34 days']],
    cols: [[{ t: 'table', title: 'Invoices', cols: ['Customer', 'Invoice', 'Amount', 'Status'], rows: [['Zentech Systems', 'INV-1182', '₹6.4L', ok('Paid')], ['Medline Labs', 'INV-1176', '₹4.1L', bad('Overdue 12d')], ['Orbit Logistics', 'INV-1171', '₹8.9L', info('Sent')]] }]] },
  '/vimex/fuel': { title: 'Fuel', sub: 'Spend, efficiency and idling', ws: 'vimex',
    kpis: [['Spend this week', '₹9.8L', '+8% vs plan'], ['Avg km/l', '13.6', '−0.4'], ['High idling', '3', 'vehicles']],
    cols: [[{ t: 'bars', title: 'Weekly fuel spend (₹ lakh)', values: [8.6, 8.9, 9.1, 8.8, 9.4, 9.8], labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'] }],
      [{ t: 'rows', title: 'Idling above 40 min/day', items: [['TS09 EA 4412', '58 min/day', 'High', 'clock', 'critical'], ['KA01 MK 2290', '47 min/day', 'High', 'clock', 'warning'], ['TS07 UB 1180', '42 min/day', 'Watch', 'clock', 'warning']] }]] },
  '/vimex/customers': { title: 'Customers', sub: 'Corporate accounts', ws: 'vimex',
    cols: [[{ t: 'table', title: 'Accounts', cols: ['Customer', 'Trips (Dec)', 'Revenue', 'Health'], rows: [['Zentech Systems', '3,120', '₹38L', ok('Healthy')], ['Orbit Logistics', '1,940', '₹29L', ok('Healthy')], ['Medline Labs', '820', '₹11L', warn('Late payer')]] }]] },

  /* ---------------- Dine Space ---------------- */
  '/dine': { title: 'Dine Space', sub: 'Founder · restaurant discovery', ws: 'dine', actions: ['New offer'],
    kpis: [['Reservations (Dec)', '48,210', '+31%'], ['Restaurants live', '1,326', '+84'], ['GMV', '₹6.8Cr', '+19%'], ['Cities', '6', '2 launching']],
    cols: [
      [{ t: 'bars', title: 'Reservations', sub: 'Last six months, thousands', big: '48.2K', values: [24, 27, 31, 35, 37, 48], labels: months }],
      [{ t: 'table', title: 'Top restaurants', to: '/dine/restaurants/the-saffron-room', cols: ['Restaurant', 'City', 'Covers'], rows: [[two('The Saffron Room', 'North Indian'), 'Hyderabad', '2,410'], [two('Koi & Kin', 'Pan-Asian'), 'Bengaluru', '1,980'], [two('Olive Courtyard', 'Mediterranean'), 'Mumbai', '1,744']] }],
      [{ t: 'accent', title: 'New Year rush', body: 'Dec 31 bookings are already 2.4× last year. ONE AI suggests opening waitlists at the top 40 restaurants.', cta: ['Open offers', '/dine/offers'] },
       { t: 'rows', title: 'Support queue', items: [['Refund — double charge', 'Priority · 2h old', 'P1', 'alert', 'critical'], ['Table not honoured', 'Koi & Kin', 'P2', 'msg', 'dine']] }],
    ] },
  '/dine/restaurants/:id': { title: 'The Saffron Room', sub: 'North Indian · Jubilee Hills, Hyderabad', ws: 'dine', actions: ['Message owner', 'Feature'],
    kpis: [['Covers (Dec)', '2,410', '+18%'], ['Rating', '4.7', '1,204 reviews'], ['No-show rate', '6.2%', '−1.1 pt'], ['Payout due', '₹3.8L', 'Dec 31']],
    cols: [[{ t: 'bars', title: 'Covers by day', values: [280, 310, 290, 340, 420, 460, 310], labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] }],
      [{ t: 'fields', title: 'Listing', items: [['Owner', 'Harpreet S.'], ['Plan', 'Dine Pro'], ['Commission', '8%'], ['Tables', '32 · 140 seats']] }],
      [{ t: 'rows', title: 'Recent reviews', items: [['“Best dal makhani in town”', '5★ · Megha', '2d', 'msg', 'dine'], ['“Slow on a Saturday”', '3★ · Arun', '4d', 'msg', 'warning']] }]] },
  '/dine/offers': { title: 'Offers', sub: 'Deals and campaigns', ws: 'dine', actions: ['New offer'],
    cols: [[{ t: 'table', title: 'Live offers', cols: ['Offer', 'Restaurants', 'Redemptions', 'Status'], rows: [['NYE early bird 20%', '40', '3,812', ok('Live')], ['Weekday lunch ₹299', '210', '9,406', ok('Live')], ['Dessert on us', '64', '1,120', warn('Ending')]] }],
      [{ t: 'stages', title: 'Offer funnel', items: [['Views', '412K', 100], ['Taps', '88K', 21], ['Bookings', '14K', 3]] }]] },
  '/dine/cities': { title: 'Cities', sub: 'Launch status by city', ws: 'dine',
    cols: [[{ t: 'table', title: 'Cities', cols: ['City', 'Restaurants', 'Reservations', 'Status'], rows: [['Hyderabad', '412', '16.2K', ok('Live')], ['Bengaluru', '366', '13.9K', ok('Live')], ['Mumbai', '298', '10.4K', ok('Live')], ['Pune', '140', '4.1K', ok('Live')], ['Chennai', '64', '—', info('Launch Jan 20')], ['Delhi NCR', '46', '—', warn('Signing')]] }]] },
  '/dine/customers': { title: 'Customers', sub: 'Diners and loyalty', ws: 'dine',
    kpis: [['Monthly diners', '1.9L', '+24%'], ['Repeat rate', '38%', '+3 pt'], ['Loyalty members', '42K']],
    cols: [[{ t: 'stages', title: 'Loyalty tiers', items: [['Bronze', '31K', 74], ['Silver', '8.6K', 20], ['Gold', '2.4K', 6]] }]] },
  '/dine/payments': { title: 'Payments', sub: 'Payouts and settlements · powered by NivixPe', ws: 'dine',
    kpis: [['Payouts due', '₹1.2Cr', 'Dec 31'], ['Settled (Dec)', '₹4.9Cr'], ['Failed', '3', 'retrying']],
    cols: [[{ t: 'table', title: 'Payout batch — Dec 31', cols: ['Restaurant', 'Gross', 'Net', 'Status'], rows: [['The Saffron Room', '₹4.1L', '₹3.8L', info('Scheduled')], ['Koi & Kin', '₹3.4L', '₹3.1L', info('Scheduled')], ['Bombay Brasserie', '₹1.2L', '₹1.1L', bad('Bank mismatch')]] }]] },
  '/dine/support': { title: 'Support', sub: 'Diner and restaurant tickets', ws: 'dine',
    kpis: [['Open', '41', '6 priority'], ['First reply', '7 min', 'median'], ['CSAT', '4.6']],
    cols: [[{ t: 'rows', title: 'Queue', items: [['Refund — double charge', 'Diner · Hyderabad', 'P1', 'alert', 'critical'], ['Table not honoured', 'Koi & Kin', 'P2', 'msg', 'warning'], ['Menu update request', 'Olive Courtyard', 'P3', 'file', 'dine']] }]] },

  /* ---------------- Personal ---------------- */
  '/me/goals': { title: 'Goals', sub: '2027 personal goals · private to you', ws: 'personal',
    cols: [[{ t: 'stages', title: 'This year', items: [['Run a half marathon', '16 of 21 km', 76], ['Read 24 books', '17 read', 71], ['Two family trips', '1 done', 50], ['Sleep 7h avg', '6h 42m', 88]] }],
      [{ t: 'accent', title: 'Weekly nudge', body: 'You ran 3 times this week. One more 8 km run keeps you on track for March.' }]] },
  '/me/journal': { title: 'Journal', sub: 'Private notes · end-to-end encrypted', ws: 'personal', actions: ['New entry'],
    cols: [[{ t: 'rows', title: 'Entries', items: [['Clarity on Series A', 'Aurora feels right. Push for 1× pref.', 'Dec 20', 'book', 'personal'], ['Team offsite ideas', 'Coorg, March, all four teams', 'Dec 15', 'book', 'personal'], ['What drained me', 'Too many status meetings', 'Dec 9', 'book', 'personal']] }]] },
  '/me/travel': { title: 'Travel', sub: 'Trips and documents', ws: 'personal',
    cols: [[{ t: 'rows', title: 'Upcoming', items: [['Bengaluru — board meeting', 'Jan 7–8 · 6E 512', 'Jan 7', 'plane', 'personal'], ['Dubai — family', 'Feb 14–19 · via Jetsetterss', 'Feb 14', 'plane', 'personal']] }],
      [{ t: 'fields', title: 'Documents', items: [['Passport', 'Valid to 2031'], ['UAE visa', 'Apply by Jan 20'], ['Frequent flyer', 'IndiGo BluChip Gold']] }]] },
  '/me/contacts': { title: 'Contacts', sub: 'People who matter', ws: 'personal',
    cols: [[{ t: 'rows', title: 'Keep in touch', items: [['Amma', 'Call on Sundays', 'Sun', 'phone', 'personal'], ['Vikram (mentor)', 'Last met 5 weeks ago', 'Due', 'users', 'warning'], ['College group', 'Reunion Jan 25', 'Jan 25', 'users', 'personal']] }]] },

  /* ---------------- Cross-business ---------------- */
  '/crm': { title: 'CRM', sub: 'Every relationship across four businesses', ws: 'hq', actions: ['Add contact'],
    kpis: [['Contacts', '12,480'], ['Open deals', '146', '₹62Cr'], ['Follow-ups due', '23', 'today']],
    cols: [[{ t: 'table', title: 'Relationships', cols: ['Name', 'Business', 'Stage', 'Next step'], rows: [[two('Priya M.', 'Aurora Ventures'), st('NivixPe', 'nivixpe'), ok('Term sheet'), 'Dec 23'], [two('Arvind S.', 'Vistara Holidays'), st('Jetsetterss', 'jetsetterss'), info('Renewal'), 'Dec 26'], [two('Neha G.', 'Zentech Systems'), st('Vimex', 'vimex'), ok('Expansion'), 'Jan 3'], [two('Harpreet S.', 'The Saffron Room'), st('Dine Space', 'dine'), info('Feature deal'), 'Jan 5']] }]] },
  '/projects': { title: 'Projects', sub: 'Cross-business initiatives', ws: 'hq',
    cols: [[{ t: 'table', title: 'Initiatives', cols: ['Project', 'Business', 'Owner', 'Progress'], rows: [['Series A close', st('NivixPe', 'nivixpe'), 'You', { p: 72 }], ['Dine Space Chennai launch', st('Dine', 'dine'), 'Kavya', { p: 58 }], ['EV pilot — 40 vehicles', st('Vimex', 'vimex'), 'Imran', { p: 35 }], ['Summer campaign plan', st('Jetsetterss', 'jetsetterss'), 'You', { p: 20 }]] }]] },
  '/finance': { title: 'Finance', sub: 'Group cash and P&L', ws: 'hq',
    kpis: [['Group cash', '₹86Cr'], ['Monthly burn', '₹3.9Cr', 'net'], ['Revenue (Dec)', '₹11.4Cr', '+16%'], ['Payables due', '₹2.1Cr', '7 days']],
    cols: [[{ t: 'bars', title: 'Group revenue (₹ crore)', values: [7.1, 7.8, 8.4, 9.2, 9.8, 11.4], labels: months }],
      [{ t: 'table', title: 'By business', cols: ['Business', 'Revenue', 'Margin'], rows: [[st('NivixPe', 'nivixpe'), '₹3.4Cr', '21%'], [st('Jetsetterss', 'jetsetterss'), '₹2.9Cr', '14%'], [st('Vimex', 'vimex'), '₹2.3Cr', '11%'], [st('Dine Space', 'dine'), '₹2.8Cr', '9%']] }]] },
  '/people': { title: 'People', sub: 'Teams across the group', ws: 'hq',
    kpis: [['Headcount', '612'], ['Open roles', '28'], ['Attrition', '9%', 'annualised']],
    cols: [[{ t: 'table', title: 'Teams', cols: ['Business', 'Headcount', 'Open roles', 'Lead'], rows: [[st('NivixPe', 'nivixpe'), '184', '12', 'Arjun K.'], [st('Jetsetterss', 'jetsetterss'), '96', '4', 'You'], [st('Vimex', 'vimex'), '248', '7', 'Imran H.'], [st('Dine Space', 'dine'), '84', '5', 'Kavya R.']] }]] },
  '/documents': { title: 'Documents', sub: 'Contracts, decks and filings', ws: 'hq', actions: ['Upload'],
    cols: [[{ t: 'rows', title: 'Recent', items: [['Aurora term sheet v3.pdf', 'NivixPe · shared with counsel', 'Dec 16', 'file', 'nivixpe'], ['Atlas DMC renewal.docx', 'Jetsetterss', 'Dec 14', 'file', 'jetsetterss'], ['Zentech MSA.pdf', 'Vimex · signed', 'Dec 10', 'file', 'vimex'], ['Chennai launch plan.key', 'Dine Space', 'Dec 8', 'file', 'dine']] }]] },
  '/analytics': { title: 'Analytics', sub: 'Group metrics', ws: 'hq',
    kpis: [['Group revenue', '₹11.4Cr', '+16% MoM'], ['Customers', '2.4L', 'all businesses'], ['NPS', '58', 'blended']],
    cols: [[{ t: 'bars', title: 'Customers (thousands)', values: [142, 158, 171, 189, 204, 241], labels: months }],
      [{ t: 'stages', title: 'Revenue mix', items: [['NivixPe', '30%', 30], ['Dine Space', '25%', 25], ['Jetsetterss', '25%', 25], ['Vimex', '20%', 20]] }]] },
  '/admin/security': { title: 'Security', sub: 'Access, roles and audit log', ws: 'hq',
    kpis: [['Users', '612', 'SSO enforced'], ['Admins', '9'], ['Risky sign-ins', '0', '30-day']],
    cols: [[{ t: 'table', title: 'Roles', cols: ['Role', 'Scope', 'People'], rows: [['Founder (you)', 'All workspaces', '1'], ['Business admin', 'One business', '8'], ['Finance', 'Finance views', '14'], ['Member', 'Own team', '589']] }],
      [{ t: 'toggles', title: 'Policies', items: [['Passkey required', 'All admins', true], ['Fingerprint for approvals', 'Money and contracts', true], ['AI can draft, not send', 'Default for ONE AI', true], ['Block personal email export', 'Personal workspace', true]] }],
      [{ t: 'rows', title: 'Audit log', items: [['You approved commission run', 'Jetsetterss · fingerprint', '2h', 'shield', 'good'], ['Kavya exported city report', 'Dine Space', '5h', 'file', 'info'], ['ONE AI drafted 3 replies', 'Not sent — awaiting you', '6h', 'sparkle', 'info']] }]] },
}

/** The spec key a path resolves to (e.g. /vimex/trips/vx-2291 → /vimex/trips/:id). */
export function specKey(path: string): string | undefined {
  if (SPECS[path]) return path
  return Object.keys(SPECS).find(k => k.includes(':') && new RegExp('^' + k.replace(/:[^/]+/g, '[^/]+') + '$').test(path))
}
export function matchSpec(path: string): Spec | undefined {
  if (SPECS[path]) return SPECS[path]
  for (const k of Object.keys(SPECS)) {
    if (!k.includes(':')) continue
    const re = new RegExp('^' + k.replace(/:[^/]+/g, '[^/]+') + '$')
    if (re.test(path)) return SPECS[k]
  }
}
