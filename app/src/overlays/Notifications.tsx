import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Drawer, isOverlayStep } from '../components/overlay'
import { Icon } from '../components/Icon'
import { Chip, ChoiceGroup, EmptyState, cx } from '../components/ui'
import { useStore, unreadCount, type Note } from '../store'
import './Notifications.css'

const filters = ['All', 'Leads', 'Advisors', 'Payments'] as const
type Filter = (typeof filters)[number]

/** Today, Yesterday or Earlier, worked out now so a drawer left open past midnight stays right. */
const dayOf = (n: Note): Note['day'] => {
  const d = new Date(n.at)
  if (isNaN(d.getTime())) return n.day
  const now = new Date(), y = new Date(now); y.setDate(now.getDate() - 1)
  return d.toDateString() === now.toDateString() ? 'Today' : d.toDateString() === y.toDateString() ? 'Yesterday' : 'Earlier'
}

export default function Notifications({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const { state, actions } = useStore()
  const [filter, setFilter] = useState<Filter>('All')

  // Newest notifications are stored first, so new ones land at the top of Today.
  const items = state.notifications.filter((n) => filter === 'All' || n.kind === filter)
    .slice().sort((a, b) => b.at.localeCompare(a.at))
  const newCount = unreadCount(state)
  const groups = (['Today', 'Yesterday', 'Earlier'] as const)
    .map((day) => ({ day, list: items.filter((n) => dayOf(n) === day) }))
    .filter((g) => g.list.length > 0)

  const go = (id: string, to: string) => {
    actions.markRead(id)
    // Navigating to a new location drops ?modal, which closes the drawer.
    navigate(to, { replace: isOverlayStep() })
  }

  return (
    <Drawer
      title="Notifications"
      sub={newCount > 0 ? `${newCount} unread` : 'All caught up'}
      onClose={onClose}
      footer={
        <Chip variant="soft" block onClick={() => actions.markAllRead()} disabled={newCount === 0}>Mark all as read</Chip>
      }
    >
      <ChoiceGroup options={filters} value={filter} onChange={setFilter} label="Filter notifications" />

      {groups.length === 0 && (
        <EmptyState icon="bell" title={filter === 'All' ? 'No notifications yet' : `No ${filter.toLowerCase()} notifications`}
          sub="New leads, advisor sign-ups and payments will show here as they happen." />
      )}

      {groups.map((g) => (
        <section key={g.day} className="stack sm" aria-label={g.day}>
          <h3 className="t-caption muted notes-day">{g.day}</h3>
          <ul className="notes-list">
            {g.list.map((n) => {
              const isUnread = n.unread
              return (
                <li key={n.id}>
                  <button type="button" className={cx('note', g.day === 'Today' && 'tile')} onClick={() => go(n.id, n.to)}>
                    <span className={cx('note-icon', n.tone)}><Icon name={n.icon} /></span>
                    <span className="grow">
                      <span className="t-medium note-title">{n.title}</span>
                      <span className="t-caption muted note-sub">{n.sub}</span>
                    </span>
                    {(n.time || isUnread) && (
                      <span className="note-meta">
                        {n.time && <span className="t-caption muted num">{n.time}</span>}
                        {isUnread && <span className="note-dot" aria-label="Unread" />}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </Drawer>
  )
}
