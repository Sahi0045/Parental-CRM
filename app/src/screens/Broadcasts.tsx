import { useOverlay } from '../components/overlay'
import { Chip, EmptyState, Tag } from '../components/ui'
import { useStore, audienceCount, type Broadcast } from '../store'
import './Broadcasts.css'

export const audienceLabel: Record<Broadcast['audience'], string> = { advisors: 'All advisors', clients: 'Clients with an email', team: 'The team' }
const statusTone: Record<Broadcast['status'], 'teal' | 'ember' | undefined> = { draft: undefined, sending: 'teal', scheduled: 'teal', sent: 'teal', failed: 'ember' }
const when = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '')

/* Campaigns → Email broadcasts: one email to a whole audience, sent as a Resend Broadcast. */
export function BroadcastsCard() {
  const { state } = useStore()
  const { open } = useOverlay()
  const list = state.broadcasts
  const reach = (['advisors', 'clients', 'team'] as const).map((a) => `${audienceCount(state, a)} ${a}`).join(' · ')

  return (
    <section className="card bc-card" aria-labelledby="bc-h">
      <div className="row between top wrap" style={{ gap: 12 }}>
        <div>
          <h2 className="t-title" id="bc-h">Email broadcasts</h2>
          <div className="t-caption muted" style={{ marginTop: 4 }}>One email to all advisors, clients or the team · reach now: {reach}</div>
        </div>
        <Chip variant="primary" icon="mail" onClick={() => open('new-broadcast')}>New broadcast</Chip>
      </div>

      {state.loaded && list.length === 0 && (
        <EmptyState compact icon="mail" title="No broadcasts yet"
          sub="Announce a new squad to advisors, or send clients your next trips. Unsubscribe links are added for you." />
      )}
      {list.length > 0 && (
        <ul className="bc-list">
          {list.map((b) => (
            <li key={b.id}>
              <button type="button" className="bc-row" onClick={() => open('new-broadcast', { b: b.id })}>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="t-medium ellipsis" style={{ display: 'block' }}>{b.subject}</span>
                  <span className="t-caption muted ellipsis" style={{ display: 'block' }}>
                    {audienceLabel[b.audience]}
                    {b.status === 'sent' && ` · sent to ${b.recipients} · ${when(b.sentAt)}`}
                    {b.status === 'scheduled' && ` · ${b.recipients} people · ${when(b.scheduledAt)}`}
                    {b.status === 'draft' && ` · saved ${when(b.createdAt)}`}
                    {b.status === 'failed' && b.error && ` · ${b.error}`}
                  </span>
                </span>
                <Tag tone={statusTone[b.status]}>{b.status[0].toUpperCase() + b.status.slice(1)}</Tag>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
