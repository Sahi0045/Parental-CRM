import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Modal, useToast } from '../components/overlay'
import { Chip, Field, cx } from '../components/ui'
import { useStore, type TaskPriority, type TaskStatus } from '../store'
import { useAuth } from '../auth'

const localInput = (d: Date) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16) }
const at = (days: number, h: number) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, 0, 0, 0); return d }
const nextMonday = () => { const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); d.setHours(10, 0, 0, 0); return d }
// "Today 18:00" turns into "In 2 hours" once it's too late in the day, so a quick pick is never already overdue.
const inHours = (h: number) => { const d = new Date(); d.setHours(d.getHours() + h, 0, 0, 0); return d }
const quickPicks = (): [string, () => Date][] => [
  new Date().getHours() < 17 ? ['Today 18:00', () => at(0, 18)] : ['In 2 hours', () => inHours(2)],
  ['Tomorrow 10:00', () => at(1, 10)], ['In 3 days', () => at(3, 10)], ['Next Monday', nextMonday],
]

/* New task or edit one. ?modal=task (&t=<id> to edit, &lead= / &squad= / &assignee= to prefill). */
export default function TaskEditor({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const { user } = useAuth()
  const { state, actions } = useStore()
  const [params] = useSearchParams()
  const existing = state.tasks.find((t) => t.id === params.get('t'))
  const [title, setTitle] = useState(existing?.title ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [assignee, setAssignee] = useState(existing?.assigneeId ?? params.get('assignee') ?? user?.id ?? '')
  const [due, setDue] = useState(existing?.dueAt ? localInput(new Date(existing.dueAt)) : '')
  const [priority, setPriority] = useState<TaskPriority>(existing?.priority ?? 'normal')
  const [status, setStatus] = useState<TaskStatus>(existing?.status ?? 'todo')
  const [leadId, setLeadId] = useState(existing?.leadId ?? params.get('lead') ?? '')
  const [squadId, setSquadId] = useState(existing?.squadId ?? params.get('squad') ?? '')
  const [tried, setTried] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const team = state.people.filter((p) => p.role === 'team')
  const advisors = state.people.filter((p) => p.role === 'advisor')
  const canAssignOthers = user?.role === 'team'
  const assigneeName = state.people.find((p) => p.id === assignee)?.name
  const save = (e?: FormEvent) => {
    e?.preventDefault(); setTried(true)
    if (!title.trim()) return
    const dueAt = due ? new Date(due).toISOString() : undefined
    const fields = { title: title.trim(), notes: notes.trim() || undefined, assigneeId: assignee || undefined, dueAt, priority, leadId: leadId || undefined, squadId: squadId || undefined }
    if (existing) { actions.updateTask(existing.id, { ...fields, status }); toast('Task saved') }
    else {
      actions.addTask(fields)
      toast(assignee && assignee !== user?.id ? `Task given to ${assigneeName}. They’ll get an email` : 'Task added')
    }
    onClose()
  }

  return (
    <Modal title={existing ? 'Edit task' : 'New task'} sub={existing ? `Created ${new Date(existing.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : 'The person you assign gets an email now and a reminder when it’s due'}
      onClose={onClose}
      footer={<>
        {existing && (confirmDelete
          ? <Chip onClick={() => { actions.deleteTask(existing.id); toast('Task deleted'); onClose() }}>Yes, delete</Chip>
          : <Chip onClick={() => setConfirmDelete(true)}>Delete</Chip>)}
        <Chip onClick={onClose}>Cancel</Chip>
        <Chip variant="primary" icon="check" onClick={() => save()}>{existing ? 'Save task' : 'Add task'}</Chip>
      </>}>
      <form className="stack" style={{ gap: 18 }} onSubmit={save} noValidate>
        <Field label="What needs doing" hint={tried && !title.trim() ? <span className="ember">Add a short title</span> : undefined}>
          <input className="input" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Call the group organiser about dates" autoFocus={!existing} />
        </Field>
        <Field label="Assign to">
          <select className="input" value={assignee} onChange={(e) => setAssignee(e.target.value)} disabled={!canAssignOthers}>
            <option value="">Nobody yet</option>
            {team.length > 0 && <optgroup label="Team">{team.map((p) => <option key={p.id} value={p.id}>{p.name}{p.id === user?.id ? ' (me)' : ''}</option>)}</optgroup>}
            {advisors.length > 0 && <optgroup label="Advisors">{advisors.map((p) => <option key={p.id} value={p.id}>{p.name}{p.id === user?.id ? ' (me)' : ''}</option>)}</optgroup>}
          </select>
        </Field>
        <Field label="Due" hint="They get a reminder email at this time">
          <div className="stack" style={{ gap: 8 }}>
            <div className="row wrap" style={{ gap: 8 }}>
              {quickPicks().map(([label, d]) => <button key={label} type="button" className="chip sm soft" onClick={() => setDue(localInput(d()))}>{label}</button>)}
              {due && <button type="button" className="chip sm soft" onClick={() => setDue('')}>No due date</button>}
            </div>
            <input className="input" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date and time" />
          </div>
        </Field>
        <Field label="Priority">
          <div className="row wrap" style={{ gap: 8 }} role="radiogroup" aria-label="Priority">
            {(['low', 'normal', 'high'] as const).map((p) => (
              <button key={p} type="button" role="radio" aria-checked={priority === p} className={cx('chip sm', priority === p ? 'active' : 'soft')} onClick={() => setPriority(p)}>
                {p[0].toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
        </Field>
        {existing && (
          <Field label="Status">
            <div className="row wrap" style={{ gap: 8 }} role="radiogroup" aria-label="Status">
              {(['todo', 'doing', 'done'] as const).map((s) => (
                <button key={s} type="button" role="radio" aria-checked={status === s} className={cx('chip sm', status === s ? 'active' : 'soft')} onClick={() => setStatus(s)}>
                  {s === 'todo' ? 'To do' : s === 'doing' ? 'Doing' : 'Done'}
                </button>
              ))}
            </div>
          </Field>
        )}
        <Field label="Notes">
          <textarea className="input" rows={3} value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} placeholder="Anything they need to know" style={{ resize: 'vertical', paddingTop: 14, font: 'inherit', lineHeight: 1.5 }} />
        </Field>
        <div className="row wrap" style={{ gap: 12 }}>
          <div style={{ flex: '1 1 200px' }}>
            <Field label="Lead (optional)">
              <select className="input" value={leadId} onChange={(e) => setLeadId(e.target.value)}>
                <option value="">None</option>
                {state.leads.filter((l) => !l.lost || l.id === leadId).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </Field>
          </div>
          <div style={{ flex: '1 1 200px' }}>
            <Field label="Squad (optional)">
              <select className="input" value={squadId} onChange={(e) => setSquadId(e.target.value)}>
                <option value="">None</option>
                {state.squads.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
              </select>
            </Field>
          </div>
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
