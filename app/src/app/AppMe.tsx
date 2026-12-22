import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Avatar, HatchBar, Tag } from '../components/ui'
import { useToast } from '../components/overlay'
import { academyModules, inr } from '../data'
import { PhoneShell, copyText } from './PhoneShell'
import { useAuth, memberSince } from '../auth'

/* Aug–Nov are paid out (sum ₹24,150); December is still accruing, so it is hatched. */
const sampleMonths = [
  { m: 'Aug', v: 2400 },
  { m: 'Sep', v: 4650 },
  { m: 'Oct', v: 7200 },
  { m: 'Nov', v: 9900 },
  { m: 'Dec', v: 18900, pending: true },
]

export default function AppMe() {
  const toast = useToast()
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const name = user?.name ?? 'Meera Joshi'
  const sample = user?.id === 'acc-meera' || user?.role === 'team' // sample earnings; a new advisor starts at zero
  const months = sample ? sampleMonths : sampleMonths.map((m) => ({ ...m, v: 0 }))
  const modulesDone = sample ? 3 : 0
  const bookingLabel = `jetsetterss.com/a/${name.split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '')}`
  const out = () => { signOut(); toast('Signed out'); navigate('/sign-in', { replace: true }) }
  const peak = Math.max(1, ...months.map((m) => m.v))
  const copy = async () => toast((await copyText('https://' + bookingLabel)) ? 'Booking link copied' : 'Couldn’t copy. Press and hold the link to copy it')

  return (
    <PhoneShell>
      <header className="row" style={{ gap: 14, paddingTop: 4 }}>
        <Avatar name={name} size={64} />
        <div className="grow" style={{ minWidth: 0 }}>
          <h1 className="t-title ellipsis">{name}</h1>
          <div className="t-caption muted ellipsis">{user?.role === 'team' ? `Team · ${user.teamRole ?? ''}` : sample ? 'Pathfinder' : 'Explorer'} · {user?.city || 'Chandigarh'}</div>
        </div>
        <Link to="/app/me/edit" className="chip soft sm" aria-label="Edit profile">Edit</Link>
      </header>

      <section className="app-card dark" aria-label="Earnings">
        <div className="row between t-caption muted">
          <span>This month</span>
          <span>Advisor since {user ? memberSince(user.createdAt) : 'Aug 2026'}</span>
        </div>
        <div className="num" style={{ fontSize: 48, letterSpacing: -2, lineHeight: 1, margin: '12px 0 18px' }}>{inr(sample ? 18900 : 0)}</div>
        <div className="row" style={{ gap: 10 }}>
          <div className="grow" style={{ background: 'rgba(255,255,255,.08)', borderRadius: 18, padding: '10px 14px' }}>
            <div className="t-caption muted">Paid so far</div>
            <div className="t-medium num">{inr(sample ? 24150 : 0)}</div>
          </div>
          <div className="grow" style={{ background: 'rgba(255,255,255,.08)', borderRadius: 18, padding: '10px 14px' }}>
            <div className="t-caption muted">Next payout · 5 Jan</div>
            <div className="t-medium num">{inr(sample ? 14250 : 0)}</div>
          </div>
        </div>
      </section>

      <section className="app-card" aria-label="Earnings by month">
        <div className="row between" style={{ marginBottom: 14 }}>
          <span className="t-medium">By month</span>
          <span className="t-caption muted">{sample ? 'Dec still adding up' : 'Your first payout shows here'}</span>
        </div>
        {!sample ? (
          <p className="t-caption muted" style={{ margin: 0 }}>No earnings yet. You earn commission plus a ₹1,000 bonus for every seat you fill, paid on the 5th.</p>
        ) : <div className="month-bars" role="img" aria-label={months.map((m) => `${m.m} ${inr(m.v)}`).join(', ')}>
          {months.map((m) => (
            <div key={m.m} className="col">
              <span className="t-tiny muted num">{(m.v / 1000).toFixed(1)}k</span>
              <span className={'bar' + (m.pending ? ' hatch' : '')} style={{ height: `${(m.v / peak) * 64}px` }} />
              <span className="t-tiny muted">{m.m}</span>
            </div>
          ))}
        </div>}
      </section>

      <section className="app-card stack md" aria-label="My booking link">
        <span className="t-medium">My booking link</span>
        <div className="link-field" style={{ background: 'var(--chip)' }}>
          <span className="grow ellipsis">{bookingLabel}</span>
          <button type="button" className="chip active sm" onClick={copy} aria-label="Copy booking link">
            <Icon name="copy" size={16} />Copy
          </button>
        </div>
      </section>

      <section className="app-card stack md" aria-label="Academy">
        <div className="row between">
          <span className="t-medium">Academy</span>
          <span className="t-caption muted">{modulesDone} of {academyModules.length} modules</span>
        </div>
        <HatchBar value={modulesDone / academyModules.length} height={14} />
        <div className="stack sm">
          {academyModules.map((m, i) => (
            <div key={m.name} className="check-row">
              <span className={'check-dot' + (i < modulesDone ? ' done' : '')}>
                {i < modulesDone ? <Icon name="check" size={14} strokeWidth={2} /> : <span className="t-tiny">{i + 1}</span>}
              </span>
              <span className={'grow' + (i < modulesDone ? '' : ' t-medium')}>{m.name}</span>
              {i >= modulesDone && <span className="t-caption teal">Up next</span>}
            </div>
          ))}
        </div>
      </section>

      <section className="app-card stack md" aria-label="Payouts and help">
        <div className="list-row">
          <span className="icon-btn soft sm" aria-hidden="true"><Icon name="rupee" size={18} /></span>
          <div className="grow">
            <div className="t-medium">Payout details</div>
            <div className="t-caption muted">{user?.upi ? `UPI · ${user.upi}` : 'Add a UPI ID to get paid'}</div>
          </div>
          {user?.upi ? <Tag>Linked</Tag> : <Link to="/app/me/edit" className="chip sm active">Add</Link>}
        </div>
        <hr className="divider" />
        <a className="list-row" href={`https://wa.me/?text=${encodeURIComponent('Hi Jetsetterss team, I need help with my advisor account.')}`} target="_blank" rel="noopener noreferrer">
          <span className="icon-btn soft sm" aria-hidden="true"><Icon name="message" size={18} /></span>
          <div className="grow">
            <div className="t-medium">Help</div>
            <div className="t-caption muted">WhatsApp the Jetsetterss team</div>
          </div>
          <Icon name="chevron" size={18} />
        </a>
      </section>

      <div className="row" style={{ justifyContent: 'center' }}>
        <button type="button" className="chip" style={{ color: 'var(--ember)' }} onClick={out}>
          <Icon name="logout" size={18} />Sign out
        </button>
      </div>
    </PhoneShell>
  )
}
