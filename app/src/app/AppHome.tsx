import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { ArrowButton, Avatar, Chip, IconButton } from '../components/ui'
import { useToast } from '../components/overlay'
import { useStore } from '../store'
import { PhoneShell, Ruler } from './PhoneShell'

/* Earnings ruler rhythm from the Figma frame: uneven tall/short ticks. */
const earnHeights = [1, 0.62, 0.75, 1, 0.58, 0.82, 0.66, 1, 0.6, 0.78, 0.92, 0.64, 0.7, 1, 0.6]

export default function AppHome() {
  const toast = useToast()
  const { state } = useStore()
  // Meera's open leads that still need a call: new, contacted, or waiting on a quote she sent.
  const calls = state.leads
    .filter((l) => l.advisor === 'Meera Joshi' && !l.lost && (l.stage === 'New enquiry' || l.stage === 'Contacted' || (l.quote && l.stage === 'Quote sent')))
    .slice(0, 3)
    .map((l) => ({
      id: l.id, name: l.name, phone: l.phone,
      sub: `${l.kind} · ${l.seats} ${l.seats === 1 ? 'person' : 'people'} · ${l.next.replace(/^Call\s+/i, '')}`,
    }))
  return (
    <PhoneShell>
      <header className="app-head">
        <div>
          <div className="t-caption muted">Sunday, 20 Dec</div>
          <h1 className="t-heading">Hi Meera</h1>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <IconButton icon="bell" label="Alerts" onClick={() => toast('No new alerts')} />
          <Link to="/app/me" aria-label="My profile" style={{ borderRadius: '50%' }}>
            <Avatar name="MJ" size={48} />
          </Link>
        </div>
      </header>

      <section className="app-card dark" aria-label="December earnings" style={{ padding: '26px 22px 22px' }}>
        <div className="row between t-caption muted">
          <span>Earned in December</span>
          <span>Payout 5 Jan</span>
        </div>
        <div className="earn-big num">₹18,900</div>
        <Ruler total={40} filled={27} color="#fff" rest="rgba(255,255,255,.28)" height={18} heights={earnHeights} />
        <div className="t-caption muted" style={{ marginTop: 12 }}>9 seats filled · ₹9,000 seat bonus</div>
      </section>

      <section className="app-card" aria-label="Republic Day Squad">
        <div className="row between top">
          <div className="grow">
            <h2 className="t-title">Republic Day Squad</h2>
            <div className="t-caption muted" style={{ marginTop: 2 }}>Shimla · 24–27 Jan · you’re hosting</div>
          </div>
          <ArrowButton to="/s/meera-rd" label="Open squad page" />
        </div>
        <div style={{ margin: '16px 0 18px' }}>
          <Ruler total={26} filled={24} height={18} />
        </div>
        <div className="row between">
          <span className="t-medium">9 of 10 seats · 1 left</span>
          <Chip variant="primary" icon="plus" to="/app/share">Share</Chip>
        </div>
      </section>

      <h2 className="app-section-title">Leads to call today</h2>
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
