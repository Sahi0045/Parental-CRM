import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Icon } from '../components/Icon'
import { ArrowButton, Avatar, CardHead, Chip, HatchBar, IconButton, PageHead, Ticks, cx } from '../components/ui'
import { useOverlay, useToast } from '../components/overlay'
import { academyModules, advisors, inr, type Advisor } from '../data'
import { useStore, type Invite } from '../store'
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

function InvitesCard({ invites }: { invites: Invite[] }) {
  const list = [...invites].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return (
    <section className="card" aria-labelledby="invites-h">
      <h2 className="t-title" id="invites-h">Invites & applications</h2>
      <div className="t-caption muted" style={{ marginTop: 4 }}>{list.length} so far, newest first</div>
      <ul className="stack" style={{ gap: 12, marginTop: 18, padding: 0, listStyle: 'none' }}>
        {list.slice(0, 6).map((v) => (
          <li key={v.id} className="row" style={{ gap: 12 }}>
            <Avatar name={v.name} size={32} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="t-medium ellipsis" style={{ display: 'block' }}>{v.name}</span>
              <span className="t-caption muted ellipsis" style={{ display: 'block' }}>
                {[v.city, v.source === 'application' ? 'Application' : 'Invite'].filter(Boolean).join(' · ')}
              </span>
            </span>
            <span className="t-caption muted num">{ago(v.createdAt)}</span>
          </li>
        ))}
      </ul>
      {list.length > 6 && <div className="t-caption muted" style={{ marginTop: 12 }}>and {list.length - 6} more</div>}
    </section>
  )
}

const funnel = [
  { label: 'Applied', n: 120 },
  { label: 'Intro call', n: 64 },
  { label: 'Academy', n: 38 },
  { label: 'First booking', n: 21 },
]

const tiers = ['All tiers', 'Pathfinder', 'Guide'] as const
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

function AdvisorRow({ a, i }: { a: Advisor; i: number }) {
  return (
    <li>
      <Link to={`/advisors/${a.id}`} className="adv-row">
        <span className="muted num">{String(i + 1).padStart(2, '0')}</span>
        <Avatar name={a.name} size={40} />
        <span className="adv-row-name">
          <span className="t-medium ellipsis" style={{ display: 'block' }}>{a.name}</span>
          <span className="t-caption muted ellipsis" style={{ display: 'block' }}>{a.city} · {a.niche}</span>
        </span>
        <span className="adv-row-bar"><HatchBar value={a.seats / 10} width={88} /></span>
        <span className="num adv-row-seats">{a.seats} seats</span>
        <span className="num adv-row-earned">{inr(a.earned)}</span>
      </Link>
    </li>
  )
}

export default function Advisors() {
  const { open } = useOverlay()
  const toast = useToast()
  const { state } = useStore()
  const applications = state.invites.filter((v) => v.source === 'application').length
  const [tier, setTier] = useState<TierTab>('All tiers')
  const listRef = useRef<HTMLElement>(null)

  const shown = useMemo(
    () => advisors.filter((a) => tier === 'All tiers' || a.tier === tier).sort((a, b) => b.seats - a.seats),
    [tier],
  )
  const maxFunnel = funnel[0].n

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
        sub="Free to join · 70–80% of the margin · ₹1,000 for every Shimla seat filled"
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
            <CardHead title="Recruiting funnel" sub="Last 30 days" to="/become-an-advisor" />
            <ol className="funnel" aria-label="Recruiting funnel, last 30 days">
              {funnel.map((f, i) => (
                <li key={f.label} className="funnel-col">
                  <span className="t-heading num funnel-n">{f.n}</span>
                  <span className="funnel-track" aria-hidden="true">
                    <span className={cx('funnel-fill', i === 0 && 'ink')} style={{ height: `${(f.n / maxFunnel) * 100}%` }} />
                  </span>
                  <span className="t-caption muted">{f.label}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="card grow adv-share">
            <span className="muted">Advisor share</span>
            <div className="adv-share-big ember num">70–80%</div>
            <p className="muted" style={{ margin: 0 }}>of the margin on every trip they sell, paid after the trip ends.</p>
            <ul className="adv-checks">
              {['Free to join, no fees', '₹1,000 bonus per Shimla seat', 'Academy training + brand kit'].map((t) => (
                <li key={t}><Icon name="check" size={18} className="teal" />{t}</li>
              ))}
            </ul>
          </section>
        </div>

        {/* Middle column */}
        <div className="stack adv-mid">
          <div className="adv-kpis">
            <MiniKpi label="Active advisors" value="42" sub="in 9 cities" onArrow={showList} arrowLabel="Show advisors" />
            <MiniKpi label="Joined this month" value={String(17 + applications)} sub="goal 25 by 31 Jan" onArrow={() => open('invite-advisor')} arrowLabel="Invite advisor" />
            <MiniKpi label="Bonus owed" value="₹31K" sub="31 Shimla seats" to="/settings" arrowLabel="Advisor programme settings" />
          </div>

          <section className="card grow adv-top" ref={listRef} aria-labelledby="top-advisors-h">
            <div className="row between wrap" style={{ gap: 16 }}>
              <div>
                <h2 className="t-title" id="top-advisors-h">Top advisors</h2>
                <div className="t-caption muted" style={{ marginTop: 4 }}>Seats filled this season</div>
              </div>
              <div className="row" role="tablist" aria-label="Filter by tier" style={{ gap: 4 }}>
                {tiers.map((t) => (
                  <button key={t} type="button" role="tab" aria-selected={tier === t}
                    className={cx('chip', tier === t ? 'active' : 'ghost')} onClick={() => setTier(t)}>{t}</button>
                ))}
              </div>
            </div>
            {shown.length ? (
              <ul className="adv-list" role="tabpanel" aria-label={tier}>
                {shown.map((a, i) => <AdvisorRow key={a.id} a={a} i={i} />)}
              </ul>
            ) : (
              <p className="muted" style={{ marginTop: 24 }}>No advisors in this tier yet.</p>
            )}
          </section>
        </div>

        {/* Right column */}
        <div className="stack adv-right">
          <section className="card">
            <CardHead title="Advisor Academy" sub="Share of new advisors who finished" to="/become-an-advisor#how-it-works" />
            <ul className="academy">
              {academyModules.map((m) => (
                <li key={m.name}>
                  <Ticks total={46} filled={Math.round((m.pct / 100) * 46)} height={10} gap={3.4} major={1} rest="#dcdcdc" />
                  <div className="row between" style={{ marginTop: 6 }}>
                    <span className="t-caption muted">{m.name}</span>
                    <span className="t-caption t-medium num">{m.pct}%</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {state.invites.length > 0 && <InvitesCard invites={state.invites} />}

          <section className="card grow adv-insight">
            <div className="adv-share-big ember num">32%</div>
            <p className="muted" style={{ margin: 0 }}>of applicants finish the Academy. Advisors who finish fill 3× more seats in their first month.</p>
          </section>
        </div>
      </div>
    </>
  )
}
