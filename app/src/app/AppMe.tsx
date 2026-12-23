import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Avatar, Tag } from '../components/ui'
import { useToast } from '../components/overlay'
import { academyModules, inr } from '../data'
import { useStore, seatBonusOf, seatsFilledBy } from '../store'
import { PhoneShell, copyText, firstName } from './PhoneShell'
import { useAuth, memberSince } from '../auth'

export default function AppMe() {
  const toast = useToast()
  const navigate = useNavigate()
  const { state } = useStore()
  const { user, signOut } = useAuth()
  const name = user?.name ?? ''
  const seats = user ? seatsFilledBy(state, user.id) : 0
  const bonus = seatBonusOf(state)
  const since = user ? memberSince(user.createdAt) : ''
  const bookingLabel = `jetsetterss.com/a/${firstName(name).toLowerCase().replace(/[^a-z0-9]/g, '')}`
  const out = () => { signOut(); toast('Signed out'); navigate('/sign-in', { replace: true }) }
  const copy = async () => toast((await copyText('https://' + bookingLabel)) ? 'Booking link copied' : 'Couldn’t copy. Press and hold the link to copy it')
  const roleLine = [user?.role === 'team' ? `Team${user.teamRole ? ` · ${user.teamRole}` : ''}` : 'Advisor', user?.city].filter(Boolean).join(' · ')

  return (
    <PhoneShell>
      <header className="row" style={{ gap: 14, paddingTop: 4 }}>
        <Avatar name={name || '?'} size={64} />
        <div className="grow" style={{ minWidth: 0 }}>
          <h1 className="t-title ellipsis">{name}</h1>
          <div className="t-caption muted ellipsis">{roleLine}</div>
        </div>
        <Link to="/app/me/edit" className="chip soft sm" aria-label="Edit profile">Edit</Link>
      </header>

      <section className="app-card dark" aria-label="Earnings">
        <div className="row between t-caption muted">
          <span>Seat bonus so far</span>
          {since && <span>Advisor since {since}</span>}
        </div>
        <div className="num" style={{ fontSize: 48, letterSpacing: -2, lineHeight: 1, margin: '12px 0 18px' }}>{state.loaded ? inr(seats * bonus) : '—'}</div>
        <div className="row" style={{ gap: 10 }}>
          <div className="grow" style={{ background: 'rgba(255,255,255,.08)', borderRadius: 18, padding: '10px 14px' }}>
            <div className="t-caption muted">Seats filled</div>
            <div className="t-medium num">{state.loaded ? seats : '—'}</div>
          </div>
          <div className="grow" style={{ background: 'rgba(255,255,255,.08)', borderRadius: 18, padding: '10px 14px' }}>
            <div className="t-caption muted">Bonus a seat</div>
            <div className="t-medium num">{inr(bonus)}</div>
          </div>
        </div>
      </section>

      <section className="app-card" aria-label="Payouts">
        <div className="row between" style={{ marginBottom: 10 }}>
          <span className="t-medium">Payouts</span>
        </div>
        <p className="t-caption muted" style={{ margin: 0 }}>
          Payouts show here after your first trip. You earn commission plus a {inr(bonus)} bonus for every seat you fill.
        </p>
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
          <span className="t-caption muted">{academyModules.length} modules</span>
        </div>
        <div className="stack sm">
          {academyModules.map((m, i) => (
            <div key={m.name} className="check-row">
              <span className="check-dot"><span className="t-tiny">{i + 1}</span></span>
              <span className="grow t-medium">{m.name}</span>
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
