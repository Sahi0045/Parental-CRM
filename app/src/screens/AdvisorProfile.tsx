import { Link, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Avatar, CardHead, Chip, EmptyState, IconButton, Kpi, Thumb, Ticks, cx } from '../components/ui'
import { useOverlay, useToast } from '../components/overlay'
import { academyModules, inr } from '../data'
import { seatBonusOf, seatsFilledBy, useStore } from '../store'
import './AdvisorProfile.css'

/* Tiers come from seats filled: 0–4 Explorer, 5–9 Guide, 10 or more Pathfinder. */
const tierOf = (seats: number) => (seats >= 10 ? 'Pathfinder' : seats >= 5 ? 'Guide' : 'Explorer')
const tierNote = 'Tiers by seats filled: Explorer 0–4, Guide 5–9, Pathfinder 10 or more'
const monthYear = (iso: string) => {
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
}
const last10 = (s?: string) => (s ?? '').replace(/\D/g, '').slice(-10)

export default function AdvisorProfile() {
  const { id = '' } = useParams()
  const { open } = useOverlay()
  const toast = useToast()
  const { state } = useStore()
  const a = state.people.find((x) => x.id === id)

  if (!a) {
    if (!state.loaded) return <section className="card prof-missing" aria-busy="true"><p className="muted" style={{ margin: 0 }}>Loading advisor</p></section>
    return (
      <section className="card prof-missing">
        <span className="icon-btn soft" style={{ pointerEvents: 'none' }}><Icon name="user" /></span>
        <h1 className="t-heading">Advisor not found</h1>
        <p className="muted" style={{ margin: 0 }}>We couldn’t find this advisor. They may have left the programme.</p>
        <Chip variant="primary" icon="back" to="/advisors">Back to advisors</Chip>
      </section>
    )
  }

  const first = a.name.split(' ')[0]
  const seats = seatsFilledBy(state, a.id)
  const perSeat = seatBonusOf(state)
  const bonus = seats * perSeat
  const tier = tierOf(seats)
  const hosted = state.squads.filter((s) => s.hostId === a.id)
  const leads = state.leads.filter((l) => l.advisorId === a.id)
  const openLeads = leads.filter((l) => !l.lost && l.stage !== 'Deposit paid' && l.stage !== 'Travelled')
  const won = leads.filter((l) => !l.lost && (l.stage === 'Deposit paid' || l.stage === 'Travelled')).length
  const ltb = leads.length ? Math.round((won / leads.length) * 100) : null
  const phone = last10(a.phone)
  const since = monthYear(a.createdAt)

  return (
    <>
      {/* Top strip */}
      <header className="card prof-strip">
        <div className="row" style={{ gap: 14 }}>
          <Avatar name={a.name} size={56} />
          <div>
            <h1 className="t-title">{a.name}</h1>
            <div className="t-caption muted">{a.role === 'team' ? `On the team${a.teamRole ? ` · ${a.teamRole}` : ''}` : since ? `Advisor since ${since}` : 'Advisor'}</div>
          </div>
        </div>
        <dl className="prof-facts">
          <div title={tierNote}><dt className="t-caption muted">Tier</dt><dd className="t-title">{tier}</dd></div>
          <div><dt className="t-caption muted">City</dt><dd className="t-title">{a.city || 'Not set'}</dd></div>
          <div><dt className="t-caption muted">Niche</dt><dd className="t-title">{a.niche || 'Not set'}</dd></div>
        </dl>
        <div className="row prof-actions">
          <IconButton icon="phone" label={`Call ${a.name}`} variant="soft"
            onClick={() => (phone.length === 10 ? window.open(`tel:+91${phone}`, '_self') : toast(`No phone number saved for ${first}`))} />
          <IconButton icon="message" label={`Message ${a.name} on WhatsApp`} variant="soft"
            onClick={() => (phone.length === 10 ? window.open(`https://wa.me/91${phone}`, '_blank', 'noopener') : toast(`No WhatsApp number saved for ${first}`))} />
          <Chip variant="primary" icon="plus" onClick={() => open('new-lead', { advisor: a.id })}>Assign a lead</Chip>
        </div>
      </header>

      {/* KPIs */}
      <div className="prof-kpis">
        <Kpi big label="Seats filled" value={String(seats)} sub="on squads they host" to="/squads" />
        <Kpi big label="Seat bonus" value={inr(bonus)} sub={`${seats} × ${inr(perSeat)}`} to="/settings" />
        <Kpi big label="Leads" value={String(leads.length)} sub={`${openLeads.length} open`} to="/leads" />
        <Kpi big label="Lead to booking" value={ltb === null ? '–' : `${ltb}%`} sub={ltb === null ? 'no leads yet' : `${won} of ${leads.length} booked`} to="/leads" />
      </div>

      <div className="prof-grid">
        <div className="stack prof-main">
          {/* Squads */}
          <section className="card">
            <CardHead title="Squads" sub="Squads they host" to="/squads" />
            {hosted.length === 0 ? (
              <EmptyState compact icon="mountain" title="No squads yet" sub={`Squads ${first} hosts will show here with their seats.`} />
            ) : (
              <ul className="prof-squads">
                {hosted.map((s) => {
                  const hosting = s.status === 'Confirmed' || s.status === 'Travelling' || s.status === 'Travelled' || s.travellers >= s.seats
                  return (
                    <li key={s.id}>
                      <Link to={`/squads/${s.id}`} className="prof-squad">
                        <Thumb size={48} />
                        <span className="grow">
                          <span className="t-medium ellipsis" style={{ display: 'block' }}>{s.name}</span>
                          <span className="t-caption muted">{s.from} → {s.to} · {s.dates}</span>
                        </span>
                        <span className="prof-squad-ticks">
                          <Ticks total={s.seats} filled={s.travellers} height={14} gap={10} />
                          <span className="t-caption muted num">{s.travellers} / {s.seats} seats</span>
                        </span>
                        <span className={cx('chip', hosting ? 'primary' : 'soft')}>{hosting ? 'Hosting' : 'Filling'}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* Leads */}
          <section className="card grow">
            <CardHead title="Leads" sub="Leads assigned to them" to="/leads" />
            {leads.length === 0 ? (
              <EmptyState compact icon="user" title="No leads yet" sub={`Assign ${first} a lead to get started.`}
                action={<Chip size="sm" variant="primary" icon="plus" onClick={() => open('new-lead', { advisor: a.id })}>Assign a lead</Chip>} />
            ) : (
              <ul className="prof-squads">
                {leads.map((l) => (
                  <li key={l.id}>
                    <Link to={`/leads/${l.id}`} className="prof-squad">
                      <span className="icon-btn soft" style={{ pointerEvents: 'none' }}><Icon name="user" /></span>
                      <span className="grow">
                        <span className="t-medium ellipsis" style={{ display: 'block' }}>{l.name}</span>
                        <span className="t-caption muted">{[l.kind, `${l.seats} seats`, l.value ? inr(l.value) : ''].filter(Boolean).join(' · ')}</span>
                      </span>
                      <span className="chip ghost">{l.lost ? 'Lost' : l.stage}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="stack prof-side">
          {/* Seat bonus so far */}
          <section className="card dark prof-payout">
            <span className="muted">Seat bonus so far</span>
            <div className="t-display num" style={{ margin: '14px 0 10px' }}>{inr(bonus)}</div>
            <div className="t-caption">{seats} {seats === 1 ? 'seat' : 'seats'} × {inr(perSeat)}, paid after each trip ends</div>
          </section>

          {/* Academy */}
          <section className="card grow">
            <CardHead title="Academy" sub="Course outline" to="/become-an-advisor#how-it-works" />
            <ul className="prof-academy">
              {academyModules.map((m) => (
                <li key={m.name}>
                  <div className="prof-mod">
                    <span className="icon-btn sm soft" aria-hidden="true"><Icon name="academy" size={18} /></span>
                    <span className="grow">{m.name}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  )
}
