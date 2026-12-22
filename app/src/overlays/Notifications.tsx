import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Drawer } from '../components/overlay'
import { Icon } from '../components/Icon'
import { Chip, ChoiceGroup, cx } from '../components/ui'
import { notifications } from '../data'
import './Notifications.css'

const filters = ['All', 'Leads', 'Advisors', 'Payments'] as const
type Filter = (typeof filters)[number]

export default function Notifications({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const [filter, setFilter] = useState<Filter>('All')
  const [unread, setUnread] = useState<Set<number>>(() => new Set(notifications.flatMap((n, i) => (n.unread ? [i] : []))))

  const items = notifications.map((n, i) => ({ ...n, i })).filter((n) => filter === 'All' || n.kind === filter)
  const newCount = unread.size
  const groups = (['Today', 'Yesterday'] as const)
    .map((day) => ({ day, list: items.filter((n) => n.day === day) }))
    .filter((g) => g.list.length > 0)

  const go = (i: number, to: string) => {
    setUnread((s) => { const n = new Set(s); n.delete(i); return n })
    // Navigating to a new location drops ?modal, which closes the drawer.
    navigate(to)
  }

  return (
    <Drawer
      title="Notifications"
      sub={newCount > 0 ? `${newCount} new today` : 'All caught up'}
      onClose={onClose}
      footer={
        <Chip variant="soft" block onClick={() => setUnread(new Set())} disabled={newCount === 0}>Mark all as read</Chip>
      }
    >
      <ChoiceGroup options={filters} value={filter} onChange={setFilter} label="Filter notifications" />

      {groups.length === 0 && (
        <div className="notes-empty muted">Nothing here yet.</div>
      )}

      {groups.map((g) => (
        <section key={g.day} className="stack sm" aria-label={g.day}>
          <h3 className="t-caption muted notes-day">{g.day}</h3>
          <ul className="notes-list">
            {g.list.map((n) => {
              const isUnread = unread.has(n.i)
              return (
                <li key={n.i}>
                  <button type="button" className={cx('note', g.day === 'Today' && 'tile')} onClick={() => go(n.i, n.to)}>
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
