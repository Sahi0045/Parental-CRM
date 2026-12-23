import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Icon } from '../components/Icon'
import { Avatar, Chip, EmptyState, PageHead, Tag, cx } from '../components/ui'
import { useOverlay, useToast } from '../components/overlay'
import { useStore, isOverdue, type Task, type TaskStatus } from '../store'
import { useAuth } from '../auth'
import './Tasks.css'

type View = 'mine' | 'open' | 'overdue' | 'done'
const views: { key: View; label: string }[] = [
  { key: 'mine', label: 'My tasks' }, { key: 'open', label: 'All open' }, { key: 'overdue', label: 'Overdue' }, { key: 'done', label: 'Done' },
]
const DAY = 86400000
const startOfDay = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }
export const dueLabel = (iso?: string) => {
  if (!iso) return 'No due date'
  const d = new Date(iso), today = startOfDay(), day = startOfDay(d)
  const t = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  const diff = Math.round((day.getTime() - today.getTime()) / DAY)
  if (diff === 0) return `Today ${t}`
  if (diff === 1) return `Tomorrow ${t}`
  if (diff === -1) return `Yesterday ${t}`
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + ` ${t}`
}
const nextStatus: Record<TaskStatus, TaskStatus> = { todo: 'doing', doing: 'done', done: 'todo' }
const statusLabel: Record<TaskStatus, string> = { todo: 'To do', doing: 'Doing', done: 'Done' }

/* One task row: tick to finish, tap to edit, chip to move it along. Shared with the lead and squad pages. */
export function TaskRow({ t, showWho = true }: { t: Task; showWho?: boolean }) {
  const { state, actions } = useStore()
  const { open } = useOverlay()
  const toast = useToast()
  const who = state.people.find((p) => p.id === t.assigneeId)
  const lead = t.leadId ? state.leads.find((l) => l.id === t.leadId) : undefined
  const squad = t.squadId ? state.squads.find((q) => q.id === t.squadId) : undefined
  const late = isOverdue(t)
  const done = t.status === 'done'
  const toggle = () => { actions.updateTask(t.id, { status: done ? 'todo' : 'done' }); toast(done ? 'Task reopened' : 'Task done') }
  return (
    <li className={cx('task-row', done && 'done', late && 'late')}>
      <button type="button" className={cx('task-check', done && 'on')} role="checkbox" aria-checked={done} aria-label={done ? `Reopen ${t.title}` : `Mark ${t.title} done`} onClick={toggle}>
        {done && <Icon name="check" size={14} strokeWidth={2.4} />}
      </button>
      <button type="button" className="task-main" onClick={() => open('task', { t: t.id })}>
        <span className="task-title">{t.title}{t.priority === 'high' && !done && <span className="tag ember task-pri">High</span>}</span>
        <span className="task-meta t-caption">
          <span className={cx(late && 'ember')}>{done && t.doneAt ? `Done ${dueLabel(t.doneAt)}` : dueLabel(t.dueAt)}{late ? ' · overdue' : ''}</span>
          {showWho && <span className="muted"> · {who ? who.name : 'Unassigned'}</span>}
          {lead && <span className="muted"> · {lead.name}</span>}
          {squad && <span className="muted"> · {squad.name}</span>}
        </span>
      </button>
      {!done && (
        <button type="button" className={cx('chip sm task-status', t.status === 'doing' ? 'active' : 'soft')} title="Move to the next step"
          onClick={() => { actions.updateTask(t.id, { status: nextStatus[t.status] }); toast(`${t.title}: ${statusLabel[nextStatus[t.status]]}`) }}>
          {statusLabel[t.status]}
        </button>
      )}
    </li>
  )
}

/* Tasks linked to a lead or a squad, with "Add task" prefilled. Used on their pages. */
export function LinkedTasks({ leadId, squadId, assigneeId }: { leadId?: string; squadId?: string; assigneeId?: string }) {
  const { state } = useStore()
  const { open } = useOverlay()
  const list = state.tasks.filter((t) => (leadId ? t.leadId === leadId : t.squadId === squadId))
    .sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || (a.dueAt ?? '9999').localeCompare(b.dueAt ?? '9999'))
  const openCount = list.filter((t) => t.status !== 'done').length
  const prefill: Record<string, string> = leadId ? { lead: leadId } : { squad: squadId! }
  if (assigneeId) prefill.assignee = assigneeId
  return (
    <section className="card" aria-labelledby={`lt-${leadId ?? squadId}`}>
      <div className="row between top" style={{ gap: 12 }}>
        <div>
          <h2 className="t-title" id={`lt-${leadId ?? squadId}`}>Tasks</h2>
          <div className="t-caption muted" style={{ marginTop: 4 }}>{list.length ? `${openCount} open · ${list.length - openCount} done` : 'Give someone a job to do here'}</div>
        </div>
        <Chip size="sm" variant="primary" icon="plus" onClick={() => open('task', prefill)}>Add task</Chip>
      </div>
      {list.length > 0 && <ul className="task-list task-inline" style={{ marginTop: 10 }}>{list.map((t) => <TaskRow key={t.id} t={t} />)}</ul>}
    </section>
  )
}

export default function Tasks() {
  const { state } = useStore()
  const { user } = useAuth()
  const { open } = useOverlay()
  const [params, setParams] = useSearchParams()
  const view = (params.get('view') as View) || 'mine'
  const person = params.get('who') // tracker filter
  const [query, setQuery] = useState('')
  const set = (k: string, v: string | null) => setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); return n })

  const all = state.tasks
  const openAll = all.filter((t) => t.status !== 'done')
  const overdue = openAll.filter(isOverdue)
  const endToday = startOfDay().getTime() + DAY
  const dueToday = openAll.filter((t) => t.dueAt && !isOverdue(t) && new Date(t.dueAt).getTime() < endToday)

  const list = useMemo(() => {
    let l = view === 'done' ? all.filter((t) => t.status === 'done') : view === 'overdue' ? overdue : openAll
    if (view === 'mine') l = l.filter((t) => t.assigneeId === user?.id)
    if (person) l = l.filter((t) => (person === 'none' ? !t.assigneeId : t.assigneeId === person))
    const q = query.trim().toLowerCase()
    if (q) l = l.filter((t) => (t.title + ' ' + (t.notes ?? '')).toLowerCase().includes(q))
    const byDue = (a: Task, b: Task) => (a.dueAt ?? '9999').localeCompare(b.dueAt ?? '9999') || (a.priority === 'high' ? -1 : 0)
    return view === 'done' ? [...l].sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? '')) : [...l].sort(byDue)
  }, [all, openAll, overdue, view, person, query, user?.id])

  const groups = view === 'done' ? [{ name: 'Done', items: list }] : [
    { name: 'Overdue', items: list.filter(isOverdue) },
    { name: 'Today', items: list.filter((t) => !isOverdue(t) && t.dueAt && new Date(t.dueAt).getTime() < endToday) },
    { name: 'Coming up', items: list.filter((t) => t.dueAt && new Date(t.dueAt).getTime() >= endToday) },
    { name: 'No due date', items: list.filter((t) => !t.dueAt) },
  ].filter((g) => g.items.length)

  // Team tracker: everyone who can be given work
  const weekAgo = Date.now() - 7 * DAY
  const tracker = state.people.map((p) => {
    const mine = all.filter((t) => t.assigneeId === p.id)
    return {
      p, open: mine.filter((t) => t.status !== 'done').length, late: mine.filter(isOverdue).length,
      doneWeek: mine.filter((t) => t.status === 'done' && t.doneAt && new Date(t.doneAt).getTime() > weekAgo).length,
      leads: state.leads.filter((l) => l.advisorId === p.id && !l.lost && l.stage !== 'Travelled').length,
    }
  }).sort((a, b) => b.late - a.late || b.open - a.open || a.p.name.localeCompare(b.p.name))
  const unassigned = openAll.filter((t) => !t.assigneeId).length
  const personName = person === 'none' ? 'Unassigned' : state.people.find((p) => p.id === person)?.name

  return (
    <>
      <TopNav />
      <PageHead
        title="Tasks"
        sub={!state.loaded ? 'Loading tasks' : `${openAll.length} open · ${overdue.length} overdue · ${dueToday.length} due today`}
        actions={<>
          {views.map((v) => (
            <button key={v.key} type="button" className={cx('chip', view === v.key && 'active')} aria-pressed={view === v.key} onClick={() => set('view', v.key === 'mine' ? null : v.key)}>
              {v.label}{v.key === 'overdue' && overdue.length ? ` · ${overdue.length}` : ''}
            </button>
          ))}
          <Chip variant="primary" icon="plus" onClick={() => open('task', person && person !== 'none' ? { assignee: person } : undefined)}>New task</Chip>
        </>}
      />

      <div className="tasks-grid">
        <section className="card tasks-card" aria-label="Tasks">
          <div className="row between wrap" style={{ gap: 10 }}>
            <input className="input tasks-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tasks" aria-label="Search tasks" />
            {person && <Chip size="sm" variant="soft" icon="close" onClick={() => set('who', null)}>{personName}</Chip>}
          </div>
          {state.loaded && list.length === 0 && (
            <EmptyState icon="check" title={view === 'done' ? 'Nothing finished yet' : view === 'overdue' ? 'Nothing overdue' : view === 'mine' ? 'No tasks for you' : 'No open tasks'}
              sub={view === 'done' || view === 'overdue' ? 'Nice.' : 'Give someone a task with a due time: they get an email now and a reminder when it’s due.'}
              action={view === 'done' || view === 'overdue' ? undefined : <Chip variant="primary" icon="plus" onClick={() => open('task')}>New task</Chip>} />
          )}
          {groups.map((g) => (
            <div key={g.name} className="task-group">
              <div className={cx('task-group-h t-caption', g.name === 'Overdue' && 'ember')}>{g.name} · {g.items.length}</div>
              <ul className="task-list">{g.items.map((t) => <TaskRow key={t.id} t={t} showWho={view !== 'mine'} />)}</ul>
            </div>
          ))}
        </section>

        <aside className="card tracker-card" aria-labelledby="tracker-h">
          <h2 className="t-title" id="tracker-h">Team tracker</h2>
          <div className="t-caption muted" style={{ marginTop: 4 }}>Open work by person · tap someone to see their tasks</div>
          {state.people.length <= 1 && (
            <p className="t-caption muted" style={{ margin: '14px 0 0' }}>
              Just you so far. <Link to="/settings" className="teal">Invite your team</Link> from Settings → Team; advisors who sign up appear here too.
            </p>
          )}
          <ul className="tracker-list">
            {tracker.map(({ p, open: o, late, doneWeek, leads }) => (
              <li key={p.id}>
                <button type="button" className={cx('tracker-row', person === p.id && 'on')} onClick={() => { set('who', person === p.id ? null : p.id); set('view', 'open') }}>
                  <Avatar name={p.name} size={36} />
                  <span className="grow" style={{ minWidth: 0 }}>
                    <span className="t-medium ellipsis" style={{ display: 'block' }}>{p.name}{p.id === user?.id ? ' (you)' : ''}</span>
                    <span className="t-caption muted ellipsis" style={{ display: 'block' }}>{p.role === 'team' ? p.teamRole ?? 'Team' : 'Advisor'} · {leads} open {leads === 1 ? 'lead' : 'leads'} · {doneWeek} done this week</span>
                  </span>
                  <span className="tracker-counts">
                    <span className="num" title="Open tasks">{o}</span>
                    {late > 0 && <Tag tone="ember">{late} late</Tag>}
                  </span>
                </button>
              </li>
            ))}
            {unassigned > 0 && (
              <li>
                <button type="button" className={cx('tracker-row', person === 'none' && 'on')} onClick={() => { set('who', person === 'none' ? null : 'none'); set('view', 'open') }}>
                  <span className="icon-btn soft sm" aria-hidden="true"><Icon name="user" size={16} /></span>
                  <span className="grow t-medium">Unassigned</span>
                  <span className="tracker-counts"><span className="num">{unassigned}</span></span>
                </button>
              </li>
            )}
          </ul>
        </aside>
      </div>
    </>
  )
}
