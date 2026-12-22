import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { ArrowButton, Avatar, Chip, IconButton } from '../components/ui'
import { useToast } from '../components/overlay'
import { useStore } from '../store'
import { useAdvisorName } from '../auth'
import { PhoneShell, Ruler } from './PhoneShell'

/* Earnings ruler rhythm from the Figma frame: uneven tall/short ticks. */
const earnHeights = [1, 0.62, 0.75, 1, 0.58, 0.82, 0.66, 1, 0.6, 0.78, 0.92, 0.64, 0.7, 1, 0.6]

export default function AppHome() {
  const toast = useToast()
  const { state } = useStore()
  const me = useAdvisorName()
  const sample = me === 'Meera Joshi' // the sample advisor carries the Figma earnings; new advisors start at zero
  const rd = state.squads.find((q) => q.id === 'republic-day-squad')
  const rdLeft = rd ? Math.max(rd.seats - rd.travellers, 0) : 0
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })
  // The advisor's open leads that still need a call: new, contacted, or waiting on a quote she sent.
  const calls = state.leads
    .filter((l) => l.advisor === me && !l.lost && (l.stage === 'New enquiry' || l.stage === 'Contacted' || (l.quote && l.stage === 'Quote sent')))
    .slice(0, 3)
    .map((l) => ({
      id: l.id, name: l.name, phone: l.phone,
      sub: `${l.kind} · ${l.seats} ${l.seats === 1 ? 'person' : 'people'} · ${l.next.replace(/^Call\s+/i, '')}`,
    }))
  return (
    <PhoneShell>
      <header className="app-head">
        <div>
          <div className="t-caption muted">{today}</div>
          <h1 className="t-heading">Hi {me.split(' ')[0]}</h1>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <IconButton icon="bell" label="Alerts" onClick={() => toast('No new alerts')} />
          <Link to="/app/me" aria-label="My profile" style={{ borderRadius: '50%' }}>
            <Avatar name={me} size={48} />
          </Link>
        </div>
      </header>

      <section className="app-card dark" aria-label="December earnings" style={{ padding: '26px 22px 22px' }}>
        <div className="row between t-caption muted">
          <span>Earned in December</span>
          <span>Payout 5 Jan</span>
        </div>
        <div className="earn-big num">{sample ? '₹18,900' : '₹0'}</div>
        <Ruler total={40} filled={sample ? 27 : 0} color="#fff" rest="rgba(255,255,255,.28)" height={18} heights={earnHeights} />
        <div className="t-caption muted" style={{ marginTop: 12 }}>{sample ? '9 seats filled · ₹9,000 seat bonus' : 'Fill your first seat to start earning · ₹1,000 bonus a seat'}</div>
      </section>

      <section className="app-card" aria-label="Republic Day Squad">
        <div className="row between top">
          <div className="grow">
            <h2 className="t-title">Republic Day Squad</h2>
            <div className="t-caption muted" style={{ marginTop: 2 }}>Shimla · {rd?.dates ?? '24 – 27 Jan'} · {rd?.host === me ? 'you’re hosting' : `hosted by ${rd?.host.split(' ')[0] ?? 'Meera'}`}</div>
          </div>
          <ArrowButton to="/s/meera-rd" label="Open squad page" />
        </div>
        <div style={{ margin: '16px 0 18px' }}>
          <Ruler total={26} filled={rd ? Math.round((rd.travellers / Math.max(rd.seats, 1)) * 26) : 24} height={18} />
        </div>
        <div className="row between">
          <span className="t-medium">{rd ? `${rd.travellers} of ${rd.seats} seats · ${rdLeft ? `${rdLeft} left` : 'full'}` : '9 of 10 seats · 1 left'}</span>
          <Chip variant="primary" icon="plus" to="/app/share">Share</Chip>
        </div>
      </section>

      <h2 className="app-section-title">Leads to call today</h2>
      {calls.length === 0 && (
        <div className="app-card t-caption muted" style={{ textAlign: 'center' }}>
          No calls due. <Link to="/app/leads" className="teal">Add a lead</Link> or share a squad to get enquiries.
        </div>
      )}
      {calls.map((c) => (
        <div key={c.id} className="app-row-card">
          <Avatar name={c.name} size={40} />
          <div className="grow">
            <div className="t-medium ellipsis">{c.name}</div>
            <div className="t-caption muted ellipsis">{c.sub}</div>
          </div>
          <a className="round-link" href={`tel:${c.phone ? c.phone.replace(/[^\d+]/g, '') : '+910000000000'}`} aria-label={`Call ${c.name}`} title={`Call ${c.name}`}>
            <Icon name="phone" size={20} />
          </a>
        </div>
      ))}
    </PhoneShell>
  )
}
