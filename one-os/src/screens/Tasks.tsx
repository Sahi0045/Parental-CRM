import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Badge, Chip, Empty, Hero, Sheet, Skeleton } from '../components/ui'
import { BUSINESSES, WORKSPACES, ws, toneVars, type WsId } from '../data/workspaces'
import { useStore } from '../store'
import { supabase, errText } from '../lib/supabase'
import { useLive, invalidate } from '../lib/live'
import { tap } from '../native'

type Biz = Exclude<WsId, 'personal'>
interface Task { id: string; workspace: Biz; title: string; detail: string; assignee_id: string | null; created_by: string | null; due_at: string | null; priority: 'Low' | 'Normal' | 'High'; status: 'open' | 'done'; done_at: string | null; created_at: string }
type Person = { user_id: string; name: string; role: string }

const DEMO: Task[] = [
  { id: 't1', workspace: 'nivixpe', title: 'Send Aurora the signed redlines', detail: '', assignee_id: 'me', created_by: 'me', due_at: new Date(Date.now() + 5 * 3600e3).toISOString(), priority: 'High', status: 'open', done_at: null, created_at: '' },
  { id: 't2', workspace: 'vimex', title: 'Book service for TS09 EA 4412', detail: '', assignee_id: 'imran', created_by: 'me', due_at: new Date(Date.now() + 26 * 3600e3).toISOString(), priority: 'Normal', status: 'open', done_at: null, created_at: '' },
  { id: 't3', workspace: 'dine', title: 'Confirm NYE waitlist copy', detail: '', assignee_id: 'me', created_by: 'kavya', due_at: new Date(Date.now() - 2 * 3600e3).toISOString(), priority: 'Normal', status: 'open', done_at: null, created_at: '' },
  { id: 't4', workspace: 'jetsetterss', title: 'Approve Monsoon Escapes creatives', detail: '', assignee_id: 'me', created_by: 'me', due_at: null, priority: 'Low', status: 'done', done_at: new Date().toISOString(), created_at: '' },
]
const DEMO_PEOPLE: Record<string, string> = { me: 'You', imran: 'Imran H.', kavya: 'Kavya R.' }

const ist = (iso: string) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const dueText = (t: Task) => {
  if (!t.due_at) return 'No due date'
  const ms = new Date(t.due_at).getTime() - Date.now()
  if (t.status === 'open' && ms < 0) return `Overdue · ${ist(t.due_at)}`
  if (ms < 24 * 3600e3) return `Due ${new Date(t.due_at).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })} ${new Date(t.due_at).toDateString() === new Date().toDateString() ? 'today' : 'tomorrow'}`
  return `Due ${ist(t.due_at)}`
}

export function Tasks() {
  const { live, session, canSee, toast } = useStore()
  const me = live ? session?.userId ?? '' : 'me'
  const [demo, setDemo] = useState(DEMO)
  const q = useLive('tasks', () => supabase.from('tasks_oneos').select('*').order('status').order('due_at', { ascending: true, nullsFirst: false }).limit(300), { tables: ['tasks_oneos'], enabled: live, realtime: true })
  const spaces = WORKSPACES.filter(w => w.id !== 'personal' && canSee(w.id)).map(w => w.id as Biz)
  const peopleQ = useLive('task-people', async () => {
    const all = await Promise.all(spaces.map(w => supabase.rpc('workspace_people_oneos', { ws: w })))
    return { data: all.flatMap((r, i) => ((r.data ?? []) as Person[]).map(p => ({ ...p, ws: spaces[i] }))), error: all.find(r => r.error)?.error ?? null }
  }, { tables: ['members_oneos'], enabled: live })
  const names = useMemo(() => { const m: Record<string, string> = { ...DEMO_PEOPLE }; (peopleQ.rows as Person[]).forEach(p => { m[p.user_id] = p.user_id === me ? 'You' : p.name }); return m }, [peopleQ.rows, me])
  const tasks: Task[] = live ? (q.rows as Task[]) : demo
  const [tab, setTab] = useState<'mine' | 'created' | 'all'>('mine')
  const [params, setParams] = useSearchParams()
  const pre = params.get('assign') ? { assignee: params.get('assign')!, workspace: (params.get('ws') ?? '') as Biz } : null
  const [adding, setAdding] = useState(!!pre)
  const [open, setOpen] = useState<Task | null>(null)
  const closeAdd = () => { setAdding(false); if (pre) setParams({}, { replace: true }) }
  const list = tasks.filter(t => tab === 'mine' ? t.assignee_id === me : tab === 'created' ? t.created_by === me : true)
  const openList = list.filter(t => t.status === 'open'), doneList = list.filter(t => t.status === 'done').slice(0, 20)
  const mineOpen = tasks.filter(t => t.assignee_id === me && t.status === 'open').length

  const toggle = async (t: Task) => {
    tap(t.status === 'open' ? 'success' : 'light')
    const status = t.status === 'open' ? 'done' : 'open'
    if (!live) { setDemo(d => d.map(x => x.id === t.id ? { ...x, status, done_at: status === 'done' ? new Date().toISOString() : null } : x)); return }
    const { error } = await supabase.from('tasks_oneos').update({ status }).eq('id', t.id)
    if (error) toast(errText(error)); else { invalidate('tasks_oneos'); if (status === 'done') toast('Marked done') }
  }

  return (
    <>
      <Hero title="Tasks" sub={`${mineOpen} open task${mineOpen === 1 ? '' : 's'} assigned to you`}>
        <Chip active={tab === 'mine'} onClick={() => setTab('mine')}>Assigned to me</Chip>
        <Chip active={tab === 'created'} onClick={() => setTab('created')}>I created</Chip>
        <Chip active={tab === 'all'} onClick={() => setTab('all')}>All open</Chip>
        <Chip kind="primary" onClick={() => setAdding(true)}><Icon name="plus" size={18} />New task</Chip>
      </Hero>
      {q.error && <p className="t-cap" style={{ color: 'var(--one-critical)', margin: 0 }}>{q.error}</p>}
      {live && !q.loaded ? <Skeleton /> : openList.length === 0 && doneList.length === 0 ? (
        <Empty tone="good" icon="checksq" title={tab === 'mine' ? 'Nothing assigned to you' : tab === 'created' ? 'You haven’t created tasks yet' : 'No tasks yet'}
          body="Create a task, assign it to someone in a business, and set a due time. They get an email, and a reminder a day before it’s due." cta={<button className="btn" onClick={() => setAdding(true)}><Icon name="plus" size={18} />New task</button>} />
      ) : (
        <div className="tk-wrap">
          {openList.length > 0 && <section className="sg"><h2 className="sg-title">Open · {openList.length}</h2><div className="sg-list">{openList.map(t => <TaskRow key={t.id} t={t} names={names} onToggle={toggle} onOpen={setOpen} />)}</div></section>}
          {doneList.length > 0 && <section className="sg"><h2 className="sg-title">Done</h2><div className="sg-list">{doneList.map(t => <TaskRow key={t.id} t={t} names={names} onToggle={toggle} onOpen={setOpen} />)}</div></section>}
        </div>
      )}
      {adding && <NewTask spaces={spaces} people={peopleQ.rows as (Person & { ws: Biz })[]} me={me} pre={pre} onClose={closeAdd}
        onAdd={async t => {
          if (!live) { setDemo(d => [{ ...t, id: 'n' + Date.now(), created_by: 'me', status: 'open', done_at: null, created_at: new Date().toISOString(), detail: t.detail ?? '' } as Task, ...d]); setAdding(false); toast('Task added (demo)'); return }
          const { error } = await supabase.from('tasks_oneos').insert(t)
          if (error) { toast(errText(error)); return }
          invalidate('tasks_oneos'); closeAdd(); tap('success')
          toast(t.assignee_id && t.assignee_id !== me ? `Assigned to ${names[t.assignee_id] ?? 'them'} — they’ve been emailed` : 'Task added')
        }} />}
      {open && <TaskSheet t={open} names={names} me={me} onClose={() => setOpen(null)} onToggle={async t => { await toggle(t); setOpen(null) }}
        onDelete={async t => {
          if (!live) { setDemo(d => d.filter(x => x.id !== t.id)); setOpen(null); return }
          const { error } = await supabase.from('tasks_oneos').delete().eq('id', t.id)
          if (error) toast(errText(error)); else { invalidate('tasks_oneos'); toast('Task deleted') }
          setOpen(null)
        }} />}
    </>
  )
}

function TaskRow({ t, names, onToggle, onOpen }: { t: Task; names: Record<string, string>; onToggle: (t: Task) => void; onOpen: (t: Task) => void }) {
  const overdue = t.status === 'open' && t.due_at && new Date(t.due_at).getTime() < Date.now()
  return (
    <div className={`tk-row ${t.status === 'done' ? 'done' : ''}`} style={toneVars(t.workspace)}>
      <button className="tk-check" role="checkbox" aria-checked={t.status === 'done'} aria-label={t.status === 'done' ? `Reopen ${t.title}` : `Mark ${t.title} done`} onClick={() => onToggle(t)}>{t.status === 'done' && <Icon name="check" size={16} weight="bold" />}</button>
      <button className="tk-main" onClick={() => onOpen(t)}>
        <span className="tk-title">{t.title}{t.priority === 'High' && t.status === 'open' && <span className="tk-high">High</span>}</span>
        <span className={`t-cap ${overdue ? 'tk-overdue' : 'muted'}`}>{ws(t.workspace).name} · {t.assignee_id ? names[t.assignee_id] ?? 'Someone' : 'Unassigned'} · {t.status === 'done' ? 'Done' : dueText(t)}</span>
      </button>
    </div>
  )
}

function TaskSheet({ t, names, me, onClose, onToggle, onDelete }: { t: Task; names: Record<string, string>; me: string; onClose: () => void; onToggle: (t: Task) => void; onDelete: (t: Task) => void }) {
  const { canSee, members, isFounder } = useStore()
  const canDelete = t.created_by === me || isFounder || members.some(m => m.workspace === t.workspace && ['Founder', 'Owner', 'Admin'].includes(m.role))
  return (
    <Sheet onClose={onClose} label={t.title}>
      <div className="cv-sheet">
        <Badge tone={t.workspace}>{ws(t.workspace).name} · {t.priority} priority</Badge>
        <h2 className="t-heading">{t.title}</h2>
        <div className="cv-facts">
          <span><Icon name="user" size={20} duo />{t.assignee_id ? `Assigned to ${names[t.assignee_id] ?? 'someone'}` : 'Unassigned'}{t.created_by ? ` · by ${names[t.created_by] ?? 'someone'}` : ''}</span>
          <span><Icon name="clock" size={20} duo />{t.status === 'done' && t.done_at ? `Done ${ist(t.done_at)}` : dueText(t)}</span>
        </div>
        {t.detail && <div className="textbox" style={{ whiteSpace: 'pre-wrap' }}>{t.detail}</div>}
        <div className="cv-actions">
          {canSee(t.workspace) || t.assignee_id === me ? <button className="btn" onClick={() => onToggle(t)}><Icon name={t.status === 'open' ? 'check' : 'history'} size={18} />{t.status === 'open' ? 'Mark done' : 'Reopen'}</button> : null}
          {canDelete && <button className="btn secondary" onClick={() => onDelete(t)}><Icon name="trash" size={18} />Delete</button>}
        </div>
      </div>
    </Sheet>
  )
}

function NewTask({ spaces, people, me, pre, onClose, onAdd }: { spaces: Biz[]; people: (Person & { ws: Biz })[]; me: string; pre?: { assignee: string; workspace: Biz } | null; onClose: () => void; onAdd: (t: Partial<Task>) => void }) {
  const { live } = useStore()
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const [f, setF] = useState({ title: '', workspace: (pre?.workspace && spaces.includes(pre.workspace) ? pre.workspace : spaces[0] ?? 'hq') as Biz, assignee: pre?.assignee ?? me, date: today, time: '18:00', hasDue: true, priority: 'Normal' as Task['priority'], detail: '' })
  const [err, setErr] = useState('')
  const options = live ? people.filter(p => p.ws === f.workspace) : [{ user_id: 'me', name: 'You', role: '' }, { user_id: 'imran', name: 'Imran H.', role: 'Fleet' }, { user_id: 'kavya', name: 'Kavya R.', role: 'Admin' }]
  useEffect(() => { if (live && !options.some(p => p.user_id === f.assignee)) setF(x => ({ ...x, assignee: options.find(p => p.user_id === me)?.user_id ?? options[0]?.user_id ?? '' })) }, [f.workspace, people.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const submit = () => {
    if (f.title.trim().length < 2) { setErr('Give the task a title.'); return }
    const due = f.hasDue ? new Date(`${f.date}T${f.time}:00+05:30`).toISOString() : null
    onAdd({ title: f.title.trim(), workspace: f.workspace, assignee_id: f.assignee || null, due_at: due, priority: f.priority, detail: f.detail.trim() })
  }
  return (
    <Sheet onClose={onClose} label="New task">
      <form className="cv-form" onSubmit={e => { e.preventDefault(); submit() }}>
        <h2 className="t-title">New task</h2>
        <div className="input"><label htmlFor="tk-t">Task</label><input id="tk-t" autoFocus value={f.title} onChange={e => { setF({ ...f, title: e.target.value }); setErr('') }} placeholder="e.g. Send the Zentech rollout plan" maxLength={160} /></div>
        <div className="input"><label>Business</label><div className="cv-wspick">{(live ? spaces : BUSINESSES.map(b => b.id as Biz)).map(w => <Chip key={w} active={f.workspace === w} kind={f.workspace === w ? undefined : 'soft'} onClick={() => setF({ ...f, workspace: w })}><i className="cv-dot" style={toneVars(w)} />{ws(w).name}</Chip>)}</div></div>
        <div className="input"><label>Assign to</label><div className="cv-wspick">
          {options.length === 0 && <span className="t-cap muted">Nobody else in {ws(f.workspace).name} yet — add people in Settings → People and access.</span>}
          {options.map(p => <Chip key={p.user_id} active={f.assignee === p.user_id} kind={f.assignee === p.user_id ? undefined : 'soft'} onClick={() => setF({ ...f, assignee: p.user_id })}>{p.user_id === me ? 'Me' : p.name}</Chip>)}
        </div></div>
        <div className="input"><label>Due</label>
          <div className="cv-wspick"><Chip active={f.hasDue} kind={f.hasDue ? undefined : 'soft'} onClick={() => setF({ ...f, hasDue: true })}>Set a time</Chip><Chip active={!f.hasDue} kind={!f.hasDue ? undefined : 'soft'} onClick={() => setF({ ...f, hasDue: false })}>No due date</Chip></div>
          {f.hasDue && <div className="cv-row3" style={{ marginTop: 8 }}><input type="date" aria-label="Due date" value={f.date} min={today} onChange={e => setF({ ...f, date: e.target.value })} /><input type="time" aria-label="Due time" value={f.time} onChange={e => setF({ ...f, time: e.target.value })} /></div>}
        </div>
        <div className="input"><label>Priority</label><div className="cv-wspick">{(['Low', 'Normal', 'High'] as const).map(pr => <Chip key={pr} active={f.priority === pr} kind={f.priority === pr ? undefined : 'soft'} onClick={() => setF({ ...f, priority: pr })}>{pr}</Chip>)}</div></div>
        <div className="input"><label htmlFor="tk-d">Notes (optional)</label><textarea id="tk-d" rows={3} value={f.detail} onChange={e => setF({ ...f, detail: e.target.value })} maxLength={2000} /></div>
        {err && <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)' }}>{err}</span>}
        <span className="t-cap muted">{f.assignee && f.assignee !== me ? 'They’ll get an email now, and a reminder a day before it’s due.' : 'You’ll get a reminder a day before it’s due.'}</span>
        <div className="cv-actions"><button className="btn">Create task</button><button type="button" className="btn secondary" onClick={onClose}>Cancel</button></div>
      </form>
    </Sheet>
  )
}
