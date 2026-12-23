import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { ArrowButton, Avatar, Chip, IconButton } from '../components/ui'
import { useToast } from '../components/overlay'
import { inr } from '../data'
import { useStore, seatBonusOf, seatsFilledBy, isOverdue } from '../store'
import { dueLabel } from '../screens/Tasks'
import '../screens/Tasks.css'
import { useAuth } from '../auth'
import { PhoneShell, Ruler, firstName, seatsLeft, squadsToShare } from './PhoneShell'

/* Earnings ruler rhythm from the Figma frame: uneven tall/short ticks. */
const earnHeights = [1, 0.62, 0.75, 1, 0.58, 0.82, 0.66, 1, 0.6, 0.78, 0.92, 0.64, 0.7, 1, 0.6]
const EARN_TICKS = 40

export default function AppHome() {
  const toast = useToast()
  const { state, actions } = useStore()
  const { user } = useAuth()
  const me = user?.name ?? ''
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })

  const seats = user ? seatsFilledBy(state, user.id) : 0
  const bonus = seatBonusOf(state)
  const earned = seats * bonus

  // The squad card: the first upcoming squad they host, else the first open squad to share.
  const { hosted, all } = squadsToShare(state, user?.id)
  const squad = hosted[0] ?? all[0]
  const left = squad ? seatsLeft(squad) : 0

  // Their open leads that still need a call: new, contacted, or waiting on a quote they sent.
  const calls = state.leads
    .filter((l) => l.advisorId === user?.id && !l.lost && (l.stage === 'New enquiry' || l.stage === 'Contacted' || (l.quote && l.stage === 'Quote sent')))
    .slice(0, 3)
    .map((l) => ({
      id: l.id, name: l.name, phone: l.phone,
      sub: `${l.kind} · ${l.seats} ${l.seats === 1 ? 'person' : 'people'} · ${l.next.replace(/^Call\s+/i, '')}`,
    }))

  // Tasks the team gave them: open ones first by due time, then the last few done.
  const mine = state.tasks.filter((t) => t.assigneeId === user?.id)
  const openTasks = mine.filter((t) => t.status !== 'done').sort((a, b) => (a.dueAt ?? '9999').localeCompare(b.dueAt ?? '9999'))
  const tick = (id: string, title: string, done: boolean) => { actions.updateTask(id, { status: done ? 'todo' : 'done' }); toast(done ? 'Task reopened' : `Done: ${title}`) }

  const unread = state.notifications.filter((n) => n.unread)
  const bell = () => {
    if (unread.length === 0) { toast('No new alerts'); return }
    toast(unread.length === 1 ? unread[0].title : `${unread.length} new alerts. Latest: ${unread[0].title}`)
    actions.markAllRead()
  }

  return (
    <PhoneShell>
      <header className="app-head">
        <div>
          <div className="t-caption muted">{today}</div>
          <h1 className="t-heading">Hi{me ? ` ${firstName(me)}` : ''}</h1>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <IconButton icon="bell" label={unread.length ? `${unread.length} new alerts` : 'Alerts'} dot={unread.length > 0} onClick={bell} />
          <Link to="/app/me" aria-label="My profile" style={{ borderRadius: '50%' }}>
            <Avatar name={me || '?'} size={48} />
          </Link>
        </div>
      </header>

      <section className="app-card dark" aria-label="Seat bonus" style={{ padding: '26px 22px 22px' }}>
        <div className="row between t-caption muted">
          <span>Seat bonus so far</span>
          <span>{inr(bonus)} a seat</span>
        </div>
        <div className="earn-big num">{state.loaded ? inr(earned) : '—'}</div>
        <Ruler total={EARN_TICKS} filled={Math.min(seats, EARN_TICKS)} color="#fff" rest="rgba(255,255,255,.28)" height={18} heights={earnHeights}
          label={`${seats} ${seats === 1 ? 'seat' : 'seats'} filled`} />
        <div className="t-caption muted" style={{ marginTop: 12 }}>
          {seats > 0
            ? `${seats} ${seats === 1 ? 'seat' : 'seats'} filled on squads you host`
            : `Fill your first seat to start earning · ${inr(bonus)} bonus a seat`}
        </div>
      </section>

      {squad ? (
        <section className="app-card" aria-label={squad.name}>
          <div className="row between top">
            <div className="grow" style={{ minWidth: 0 }}>
              <h2 className="t-title ellipsis">{squad.name}</h2>
              <div className="t-caption muted" style={{ marginTop: 2 }}>
                {squad.to} · {squad.dates} · {squad.hostId === user?.id ? 'you’re hosting' : squad.host ? `hosted by ${firstName(squad.host)}` : 'open to share'}
              </div>
            </div>
            <ArrowButton to={`/s/${squad.slug}`} label="Open squad page" />
          </div>
          <div style={{ margin: '16px 0 18px' }}>
            <Ruler total={26} filled={Math.round((squad.travellers / Math.max(squad.seats, 1)) * 26)} height={18}
              label={`${squad.travellers} of ${squad.seats} seats taken`} />
          </div>
          <div className="row between">
            <span className="t-medium">{squad.travellers} of {squad.seats} seats · {left ? `${left} left` : 'full'}</span>
            <Chip variant="primary" icon="plus" to="/app/share">Share</Chip>
          </div>
        </section>
      ) : (
        <section className="app-card" aria-label="Squads">
          <h2 className="t-title">No squad to share yet</h2>
          <div className="t-caption muted" style={{ marginTop: 4 }}>
            {state.loaded ? 'When you host a squad or the team opens one, it shows here with its seats.' : 'Loading your squads'}
          </div>
        </section>
      )}

      {openTasks.length > 0 && <>
        <h2 className="app-section-title">My tasks · {openTasks.length}</h2>
        {openTasks.slice(0, 5).map((t) => {
          const late = isOverdue(t)
          return (
            <div key={t.id} className="app-row-card">
              <button type="button" className="task-check" role="checkbox" aria-checked={false} aria-label={`Mark ${t.title} done`} onClick={() => tick(t.id, t.title, false)} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="t-medium ellipsis">{t.title}</div>
                <div className={`t-caption ellipsis ${late ? 'ember' : 'muted'}`}>
                  {late ? 'Overdue · ' : ''}{dueLabel(t.dueAt)}{t.priority === 'high' ? ' · Urgent' : ''}{t.notes ? ` · ${t.notes}` : ''}
                </div>
              </div>
            </div>
          )
        })}
      </>}

      <h2 className="app-section-title">Leads to call today</h2>
      {state.loaded && calls.length === 0 && (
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
          {c.phone ? (
            <a className="round-link" href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} aria-label={`Call ${c.name}`} title={`Call ${c.name}`}>
              <Icon name="phone" size={20} />
            </a>
          ) : (
            <Link className="round-link soft" to="/app/leads" aria-label={`Open ${c.name} in my leads`} title="No number saved yet">
              <Icon name="message" size={20} />
            </Link>
          )}
        </div>
      ))}
    </PhoneShell>
  )
}
