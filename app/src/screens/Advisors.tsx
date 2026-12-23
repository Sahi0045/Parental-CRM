import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Icon } from '../components/Icon'
import { ArrowButton, Avatar, CardHead, Chip, EmptyState, HatchBar, IconButton, PageHead, cx } from '../components/ui'
import { useOverlay, useToast } from '../components/overlay'
import { academyModules, inr } from '../data'
import { advisorsOf, marginOf, seatBonusOf, seatsFilledBy, useStore, type Invite, type Person } from '../store'
import './Advisors.css'

/* "now", "12 min", "3 h", "2 d", then a date. */
function ago(iso: string) {
  const ms = Date.now() - new Date(iso).getTime()
  if (isNaN(ms)) return ''
  const m = Math.floor(ms / 60000)
  if (m < 1) return 'now'
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} h`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d} d`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

const statuses = ['new', 'contacted', 'joined', 'declined'] as const
type Status = (typeof statuses)[number]
const statusLabel: Record<Status, string> = { new: 'New', contacted: 'Contacted', joined: 'Joined', declined: 'Declined' }

function InvitesCard({ invites, onInvite }: { invites: Invite[]; onInvite: () => void }) {
  const { actions } = useStore()
  const list = [...invites].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const [all, setAll] = useState(false)
  const shown = all ? list : list.slice(0, 6)
  return (
    <section className="card" aria-labelledby="invites-h">
      <h2 className="t-title" id="invites-h">Invites & applications</h2>
      <div className="t-caption muted" style={{ marginTop: 4 }}>{list.length ? `${list.length} so far, newest first` : 'People you invite and people who apply'}</div>
      {list.length === 0 ? (
        <EmptyState compact icon="send" title="No invites or applications yet"
          sub="Invite someone, or share the sign-up link so people can apply."
          action={<Chip size="sm" variant="primary" icon="plus" onClick={onInvite}>Invite advisor</Chip>} />
      ) : (
        <ul className="stack" style={{ gap: 12, marginTop: 18, padding: 0, listStyle: 'none' }}>
          {shown.map((v) => (
            <li key={v.id} className="row" style={{ gap: 12 }}>
              <Avatar name={v.name} size={32} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="t-medium ellipsis" style={{ display: 'block' }}>{v.name}</span>
                <span className="t-caption muted ellipsis" style={{ display: 'block' }}>
                  {[v.city, v.source === 'application' ? 'Application' : 'Invite', ago(v.createdAt)].filter(Boolean).join(' · ')}
                </span>
              </span>
              <select className="inv-status" aria-label={`Status for ${v.name}`}
                value={(statuses as readonly string[]).includes(v.status) ? v.status : 'new'}
                onChange={(e) => actions.setApplicationStatus(v.id, e.target.value as Status)}>
                {statuses.map((st) => <option key={st} value={st}>{statusLabel[st]}</option>)}
              </select>
            </li>
          ))}
        </ul>
      )}
      {list.length > 6 && (
        <button type="button" className="chip ghost sm" style={{ marginTop: 12 }} onClick={() => setAll((x) => !x)}>
          {all ? 'Show fewer' : `Show all ${list.length}`}
        </button>
      )}
    </section>
  )
}

/* Tiers come from seats filled: 0–4 Explorer, 5–9 Guide, 10 or more Pathfinder. */
type Tier = 'Explorer' | 'Guide' | 'Pathfinder'
const tierOf = (seats: number): Tier => (seats >= 10 ? 'Pathfinder' : seats >= 5 ? 'Guide' : 'Explorer')
const tierNote = 'Tiers by seats filled: Explorer 0–4, Guide 5–9, Pathfinder 10 or more'

const tiers = ['All tiers', 'Pathfinder', 'Guide', 'Explorer'] as const
type TierTab = (typeof tiers)[number]

/* Copy text to the clipboard; falls back to a hidden textarea, and fails silently. */
async function copyText(text: string) {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return }
  } catch { /* fall through */ }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  } catch { /* ignore */ }
}

function MiniKpi({ label, value, sub, onArrow, to, arrowLabel }: {
  label: string; value: string; sub: string; onArrow?: () => void; to?: string; arrowLabel: string
}) {
  return (
    <div className="card adv-kpi">
      <div className="row between top">
        <span className="t-caption muted">{label}</span>
        <span className="adv-kpi-arrow"><ArrowButton to={to} onClick={onArrow} label={arrowLabel} /></span>
      </div>
      <div className="t-heading num adv-kpi-value">{value}</div>
      <div className="t-caption muted">{sub}</div>
    </div>
  )
}

type Row = { p: Person; seats: number; earned: number; leads: number; tier: Tier }

function AdvisorRow({ a, i }: { a: Row; i: number }) {
  const sub = [a.p.city, a.p.niche, `${a.leads} ${a.leads === 1 ? 'lead' : 'leads'}`].filter(Boolean).join(' · ')
  return (
    <li>
      <Link to={`/advisors/${a.p.id}`} className="adv-row" title={`${a.tier}. ${tierNote}`}>
        <span className="muted num">{String(i + 1).padStart(2, '0')}</span>
        <Avatar name={a.p.name} size={40} />
        <span className="adv-row-name">
          <span className="t-medium ellipsis" style={{ display: 'block' }}>{a.p.name}</span>
          <span className="t-caption muted ellipsis" style={{ display: 'block' }}>{a.tier} · {sub}</span>
        </span>
        <span className="adv-row-bar"><HatchBar value={Math.min(1, a.seats / 10)} width={88} /></span>
        <span className="num adv-row-seats">{a.seats} {a.seats === 1 ? 'seat' : 'seats'}</span>
        <span className="num adv-row-earned" title="Seat bonus">{inr(a.earned)}</span>
      </Link>
    </li>
  )
}

export default function Advisors() {
  const { open } = useOverlay()
  const toast = useToast()
  const { state } = useStore()
  const [tier, setTier] = useState<TierTab>('All tiers')
  const listRef = useRef<HTMLElement>(null)
  const bonus = seatBonusOf(state)
  const margin = marginOf(state)
  const share = margin.min === margin.max ? `${margin.min}%` : `${margin.min}–${margin.max}%`

  const rows = useMemo<Row[]>(() => advisorsOf(state).map((p) => {
    const seats = seatsFilledBy(state, p.id)
    return { p, seats, earned: seats * bonus, leads: state.leads.filter((l) => l.advisorId === p.id).length, tier: tierOf(seats) }
  }), [state, bonus])
  const shown = useMemo(
    () => rows.filter((a) => tier === 'All tiers' || a.tier === tier).sort((a, b) => b.seats - a.seats || a.p.name.localeCompare(b.p.name)),
    [rows, tier],
  )

  const now = new Date()
  const joinedThisMonth = rows.filter((r) => { const d = new Date(r.p.createdAt); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() }).length
  const cities = new Set(rows.map((r) => r.p.city.trim()).filter(Boolean)).size
  const totalSeats = rows.reduce((a, r) => a + r.seats, 0)
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

  // Recruiting funnel: real counts from invites and applications.
  const inv = state.invites
  const funnel = [
    { label: 'Invited or applied', n: inv.length },
    { label: 'Contacted', n: inv.filter((v) => v.status === 'contacted' || v.status === 'joined').length },
    { label: 'Joined', n: inv.filter((v) => v.status === 'joined').length },
  ]
  const maxFunnel = Math.max(1, funnel[0].n)
  const joinRate = inv.length ? Math.round((funnel[2].n / inv.length) * 100) : null
  const dash = !state.loaded ? '–' : null

  const shareLink = async () => {
    await copyText(`${window.location.origin}/become-an-advisor`)
    toast('Sign-up link copied')
  }
  const cycleTier = () => setTier((t) => tiers[(tiers.indexOf(t) + 1) % tiers.length])
  const showList = () => {
    setTier('All tiers')
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <TopNav />
      <PageHead
        title="Jetsetterss Advisors"
        sub={`Free to join · ${share} of the margin · ${inr(bonus)} seat bonus for every seat filled`}
        actions={<>
          <IconButton icon="search" label="Search" onClick={() => open('search')} />
          <IconButton icon="sliders" label={`Filter by tier (now: ${tier})`} onClick={cycleTier} />
          <Chip onClick={shareLink}>Share sign-up link</Chip>
          <Chip variant="primary" icon="plus" onClick={() => open('invite-advisor')}>Invite advisor</Chip>
        </>}
      />

      <div className="adv-grid">
        {/* Left column */}
        <div className="stack adv-left">
          <section className="card">
            <CardHead title="Recruiting funnel" sub="All invites and applications" to="/become-an-advisor" />
            {state.loaded && inv.length === 0 ? (
              <EmptyState compact icon="users" title="No one in the funnel yet"
                sub="Invites and applications will show here as they move from contacted to joined."
                action={<Chip size="sm" onClick={shareLink}>Share sign-up link</Chip>} />
            ) : (
              <ol className="funnel funnel-3" aria-label="Recruiting funnel">
                {funnel.map((f, i) => (
                  <li key={f.label} className="funnel-col">
                    <span className="t-heading num funnel-n">{dash ?? f.n}</span>
                    <span className="funnel-track" aria-hidden="true">
                      <span className={cx('funnel-fill', i === 0 && 'ink')} style={{ height: `${(f.n / maxFunnel) * 100}%` }} />
                    </span>
                    <span className="t-caption muted" style={{ textAlign: 'center' }}>{f.label}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="card grow adv-share">
            <span className="muted">Advisor share</span>
            <div className="adv-share-big ember num">{share}</div>
            <p className="muted" style={{ margin: 0 }}>of the margin on every trip they sell, paid after the trip ends.</p>
            <ul className="adv-checks">
              {['Free to join, no fees', `${inr(bonus)} seat bonus for every seat filled`, 'Academy training and brand kit'].map((t) => (
                <li key={t}><Icon name="check" size={18} className="teal" />{t}</li>
              ))}
            </ul>
          </section>
        </div>

        {/* Middle column */}
        <div className="stack adv-mid">
          <div className="adv-kpis">
            <MiniKpi label="Active advisors" value={dash ?? String(rows.length)}
              sub={rows.length ? (cities ? `in ${cities} ${cities === 1 ? 'city' : 'cities'}` : 'no city added yet') : 'none yet'} onArrow={showList} arrowLabel="Show advisors" />
            <MiniKpi label="Joined this month" value={dash ?? String(joinedThisMonth)} sub={`since ${monthStart}`}
              onArrow={() => open('invite-advisor')} arrowLabel="Invite advisor" />
            <MiniKpi label="Bonus owed" value={dash ?? inr(totalSeats * bonus)}
              sub={`${totalSeats} ${totalSeats === 1 ? 'seat' : 'seats'} × ${inr(bonus)} seat bonus`} to="/settings" arrowLabel="Advisor programme settings" />
          </div>

          <section className="card grow adv-top" ref={listRef} aria-labelledby="top-advisors-h">
            <div className="row between wrap" style={{ gap: 16 }}>
              <div>
                <h2 className="t-title" id="top-advisors-h">Top advisors</h2>
                <div className="t-caption muted" style={{ marginTop: 4 }} title={tierNote}>Seats filled on squads they host · {tierNote}</div>
              </div>
              <div className="row wrap" role="tablist" aria-label="Filter by tier" style={{ gap: 4 }}>
                {tiers.map((t) => (
                  <button key={t} type="button" role="tab" aria-selected={tier === t}
                    className={cx('chip', tier === t ? 'active' : 'ghost')} onClick={() => setTier(t)}>{t}</button>
                ))}
              </div>
            </div>
            {shown.length ? (
              <ul className="adv-list" role="tabpanel" aria-label={tier}>
                {shown.map((a, i) => <AdvisorRow key={a.p.id} a={a} i={i} />)}
              </ul>
            ) : !state.loaded ? null : rows.length === 0 ? (
              <EmptyState icon="users" title="No advisors yet"
                sub="People who sign up as advisors will show here with the seats they fill and their seat bonus."
                action={<Chip variant="primary" icon="plus" onClick={() => open('invite-advisor')}>Invite advisor</Chip>} />
            ) : (
              <p className="muted" style={{ marginTop: 24 }}>No advisors in this tier yet.</p>
            )}
          </section>
        </div>

        {/* Right column */}
        <div className="stack adv-right">
          <section className="card">
            <CardHead title="Advisor Academy" sub="Course outline for new advisors" to="/become-an-advisor#how-it-works" />
            <ol className="academy academy-outline">
              {academyModules.map((m, i) => (
                <li key={m.name} className="row" style={{ gap: 12 }}>
                  <span className="t-caption muted num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="t-medium">{m.name}</span>
                </li>
              ))}
            </ol>
          </section>

          <InvitesCard invites={state.invites} onInvite={() => open('invite-advisor')} />

          {joinRate !== null && (
            <section className="card grow adv-insight">
              <div className="adv-share-big ember num">{joinRate}%</div>
              <p className="muted" style={{ margin: 0 }}>of the people you invited or who applied have joined so far.</p>
            </section>
          )}
        </div>
      </div>
    </>
  )
}
