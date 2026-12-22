import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Avatar, CardHead, Chip, IconButton, Kpi, Thumb, Ticks, cx } from '../components/ui'
import { useOverlay, useToast } from '../components/overlay'
import { academyModules, advisors, inr } from '../data'
import { useStore } from '../store'
import './AdvisorProfile.css'

const k = (n: number) => '₹' + (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K'

/* Meera's monthly earnings from the Figma file; other advisors are scaled to their total. */
const meeraMonths = [
  { m: 'Aug', v: 800 }, { m: 'Sep', v: 2400 }, { m: 'Oct', v: 5100 }, { m: 'Nov', v: 11200 }, { m: 'Dec', v: 18900 },
]
const MEERA_TOTAL = 38400

/* Academy progress per module (%), by advisor. */
const academyProgress: Record<string, number[]> = {
  'meera-joshi': [100, 100, 100, 60],
  'arjun-khanna': [100, 100, 80, 20],
  'priya-menon': [100, 100, 40, 0],
  'imran-qureshi': [100, 70, 0, 0],
  'tanvi-desai': [100, 30, 0, 0],
  'karan-bedi': [20, 0, 0, 0],
}
const leadToBooking: Record<string, number> = {
  'meera-joshi': 34, 'arjun-khanna': 29, 'priya-menon': 24, 'imran-qureshi': 19, 'tanvi-desai': 15, 'karan-bedi': 0,
}

// Figma copy for Meera; other advisors get a neutral title rather than a guessed pronoun.
const squadsTitle = (id: string) => (id === 'meera-joshi' ? 'Her squads' : 'Squads')

/* Leads an advisor is working that aren't squads yet. */
const extraTrips: Record<string, { name: string; sub: string; status: string; to: string }[]> = {
  'meera-joshi': [{ name: 'Kavya Iyer’s college trip', sub: 'Lead · late January', status: 'Quote due', to: '/leads/kavya-iyer' }],
  'arjun-khanna': [{ name: 'Neha Kapoor’s squad', sub: 'Lead · February', status: 'Deposit link', to: '/leads/neha-kapoor' }],
}

export default function AdvisorProfile() {
  const { id = 'meera-joshi' } = useParams()
  const a = advisors.find((x) => x.id === id)
  const { open } = useOverlay()
  const toast = useToast()
  const { state } = useStore()
  const [sel, setSel] = useState(meeraMonths.length - 1)
  const [nudged, setNudged] = useState<string[]>([])

  if (!a) {
    return (
      <section className="card prof-missing">
        <span className="icon-btn soft" style={{ pointerEvents: 'none' }}><Icon name="user" /></span>
        <h1 className="t-heading">Advisor not found</h1>
        <p className="muted" style={{ margin: 0 }}>We couldn’t find an advisor with the id “{id}”. They may have left the programme.</p>
        <Chip variant="primary" icon="back" to="/advisors">Back to advisors</Chip>
      </section>
    )
  }

  const first = a.name.split(' ')[0]
  const scale = a.earned / MEERA_TOTAL
  const months = meeraMonths.map((x) => ({ ...x, v: Math.round((x.v * scale) / 100) * 100 }))
  const peak = Math.max(...months.map((x) => x.v), 1)
  const bonus = a.seats * 1000
  const payout = a.id === 'meera-joshi' ? 14250 : Math.round((a.earned * 0.371) / 50) * 50
  const paid = a.earned - payout
  const progress = academyProgress[a.id] ?? [0, 0, 0, 0]
  const done = progress.filter((p) => p >= 100).length
  const hosted = state.squads.filter((s) => s.host === a.name)
  const extras = extraTrips[a.id] ?? []
  const ltb = leadToBooking[a.id] ?? 0

  const nudge = (module: string) => {
    if (!nudged.includes(module)) setNudged((n) => [...n, module])
    toast(`Reminder sent to ${first}: finish “${module}”`)
  }

  return (
    <>
      {/* Top strip */}
      <header className="card prof-strip">
        <div className="row" style={{ gap: 14 }}>
          <Avatar name={a.name} size={56} />
          <div>
            <h1 className="t-title">{a.name}</h1>
            <div className="t-caption muted">Advisor since {a.since}</div>
          </div>
        </div>
        <dl className="prof-facts">
          <div><dt className="t-caption muted">Tier</dt><dd className="t-title">{a.tier}</dd></div>
          <div><dt className="t-caption muted">City</dt><dd className="t-title">{a.city}</dd></div>
          <div><dt className="t-caption muted">Niche</dt><dd className="t-title">{a.niche}</dd></div>
        </dl>
        <div className="row prof-actions">
          <IconButton icon="phone" label={`Call ${a.name}`} variant="soft" onClick={() => toast(`Calling ${a.name}…`)} />
          <IconButton icon="message" label={`Message ${a.name} on WhatsApp`} variant="soft" onClick={() => toast(`WhatsApp chat with ${first} opened`)} />
          <Chip variant="primary" icon="plus" onClick={() => open('new-lead', { advisor: a.id })}>Assign a lead</Chip>
        </div>
      </header>

      {/* KPIs */}
      <div className="prof-kpis">
        <Kpi big label="Seats filled" value={String(a.seats)} sub="this season" to="/squads" />
        <Kpi big label="Earned" value={inr(a.earned)} sub="margin share and bonus" to="/settings" />
        <Kpi big label="Seat bonus" value={inr(bonus)} sub={`${a.seats} × ₹1,000`} to="/settings" />
        <Kpi big label="Lead to booking" value={`${ltb}%`} sub="team average 21%" to="/leads" />
      </div>

      <div className="prof-grid">
        <div className="stack prof-main">
          {/* Earnings by month */}
          <section className="card">
            <CardHead title="Earnings by month" sub="Margin share plus seat bonus" to="/settings" />
            <div className="earn-bars" role="group" aria-label="Earnings by month">
              {months.map((x, i) => {
                const on = i === sel
                return (
                  <button key={x.m} type="button" className="earn-col" onClick={() => setSel(i)} aria-pressed={on}
                    aria-label={`${x.m}: ${inr(x.v)}`}>
                    <span className="earn-area">
                      {on ? <span className="tag teal earn-tag num">{k(x.v)}</span> : <span className="t-caption muted num earn-val">{k(x.v)}</span>}
                      <span className={cx('earn-bar', on && 'hatch on')} style={{ height: `${Math.max((x.v / peak) * 100, 8)}%` }} />
                    </span>
                    <span className={on ? '' : 'muted'}>{x.m}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Her squads */}
          <section className="card grow">
            <CardHead title={squadsTitle(a.id)} sub="Hosting and filling" to="/squads" />
            {hosted.length + extras.length === 0 ? (
              <p className="muted" style={{ marginTop: 20 }}>No squads yet. Assign {first} a lead to get started.</p>
            ) : (
              <ul className="prof-squads">
                {hosted.map((s) => {
                  const hosting = s.status === 'Confirmed' || s.status === 'Travelling' || s.travellers >= s.seats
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
                {extras.map((e) => (
                  <li key={e.name}>
                    <Link to={e.to} className="prof-squad">
                      <span className="icon-btn soft" style={{ pointerEvents: 'none' }}><Icon name="mountain" /></span>
                      <span className="grow">
                        <span className="t-medium ellipsis" style={{ display: 'block' }}>{e.name}</span>
                        <span className="t-caption muted">{e.sub}</span>
                      </span>
                      <span className="chip ghost">{e.status}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="stack prof-side">
          {/* Next payout */}
          <section className="card dark prof-payout">
            <span className="muted">Next payout</span>
            <div className="t-display num" style={{ margin: '14px 0 10px' }}>{inr(payout)}</div>
            <div className="t-caption">on 5 Jan, after the New Year trips end</div>
            <div className="prof-payout-ticks"><Ticks total={32} filled={16} color="#fff" rest="rgba(255,255,255,.3)" height={20} gap={7} /></div>
            <div className="row between t-caption">
              <span>16 days to go</span>
              <span className="muted">Paid out so far {inr(paid)}</span>
            </div>
          </section>

          {/* Academy */}
          <section className="card grow">
            <CardHead title="Academy" sub={`${done} of ${academyModules.length} modules done`} to="/become-an-advisor#how-it-works" />
            <ul className="prof-academy">
              {academyModules.map((m, i) => {
                const p = progress[i]
                const ok = p >= 100
                return (
                  <li key={m.name}>
                    {ok ? (
                      <div className="prof-mod">
                        <span className="icon-btn sm primary" aria-hidden="true"><Icon name="check" size={18} /></span>
                        <span className="grow">{m.name}</span>
                        <span className="t-caption muted">Done</span>
                      </div>
                    ) : (
                      <button type="button" className="prof-mod" onClick={() => nudge(m.name)} title={`Remind ${first} to finish this module`}>
                        <span className="icon-btn sm soft" aria-hidden="true"><Icon name="academy" size={18} /></span>
                        <span className="grow muted">{m.name}</span>
                        <span className="t-caption teal num">{nudged.includes(m.name) ? 'Reminded' : `${p}%`}</span>
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </div>
    </>
  )
}
