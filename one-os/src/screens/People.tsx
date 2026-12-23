import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Chip, Empty, Sheet } from '../components/ui'
import { WORKSPACES, ws, toneVars, type WsId } from '../data/workspaces'
import { useStore } from '../store'
import { supabase, errText } from '../lib/supabase'
import { useLive } from '../lib/live'
import { tap } from '../native'
import { Group, SRow } from './Account'

type Biz = Exclude<WsId, 'personal'>
type Mem = { user_id: string; name: string; email: string; workspace: Biz; role: string; is_founder: boolean; open_tasks: number; overdue_tasks: number; done_7d: number }
type Inv = { id: string; email: string; name: string; workspace: Biz; role: string; status: string; expires_at: string; created_at: string }
const BIZ = WORKSPACES.filter(w => w.id !== 'personal')
const ROLES: Record<string, string[]> = {
  hq: ['Chief of staff', 'Finance', 'Admin'], nivixpe: ['Admin', 'Finance', 'Engineering', 'Sales', 'Compliance'],
  jetsetterss: ['Admin', 'Marketing', 'Sales', 'Operations'], vimex: ['Admin', 'Dispatcher', 'Fleet manager', 'Billing'], dine: ['Admin', 'City lead', 'Support', 'Partnerships'],
}
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

/** Team: invite people, see who's in each business, track their work, assign tasks. Founder only. */
export function People() {
  const { live, isFounder, toast } = useStore()
  const nav = useNavigate()
  const team = useLive('team', () => supabase.rpc('team_tracker_oneos') as unknown as PromiseLike<{ data: Mem[] | null; error: unknown }>, { tables: ['members_oneos', 'tasks_oneos', 'invites_oneos', 'profiles_oneos'], enabled: live && isFounder, realtime: true })
  const inv = useLive('invites', () => supabase.from('invites_oneos').select('*').eq('status', 'pending').order('created_at', { ascending: false }), { tables: ['invites_oneos', 'members_oneos'], enabled: live && isFounder, realtime: true })
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<Mem | null>(null)
  if (!isFounder) return <Empty icon="lock" title="Founder only" body="Only the ONE OS founder can manage the team." />
  const rows = team.rows as Mem[], pending = inv.rows as Inv[]
  const people = new Set(rows.map(r => r.user_id)).size
  const open = rows.reduce((a, r) => a + Number(r.open_tasks), 0), overdue = rows.reduce((a, r) => a + Number(r.overdue_tasks), 0)

  return (
    <div className="pg-narrow">
      <div className="pg-head"><div><h1 className="t-heading">Team</h1><p className="muted">Invite people to a business, give them a role, and assign them work. They only see the businesses you add them to.</p></div></div>
      <div className="tm-stats">
        <div><b className="num">{people}</b><span>People</span></div>
        <div><b className="num">{pending.length}</b><span>Invited</span></div>
        <div><b className="num">{open}</b><span>Open tasks</span></div>
        <div className={overdue ? 'bad' : ''}><b className="num">{overdue}</b><span>Overdue</span></div>
      </div>
      <div className="tm-actions">
        <button className="btn" onClick={() => setAdding(true)}><Icon name="plus" size={18} />Invite a person</button>
        <button className="btn secondary" onClick={() => nav('/tasks')}><Icon name="target" size={18} />All tasks</button>
      </div>
      {(team.error || inv.error) && <p className="t-cap" style={{ color: 'var(--one-critical)' }}>{team.error ?? inv.error}</p>}

      {pending.length > 0 && (
        <Group title={`Invited · waiting to join · ${pending.length}`} foot="They’ll get access as soon as they accept and confirm their email.">
          {pending.map(i => (
            <SRow key={i.id} icon="msg" tone={i.workspace} label={i.name || i.email} sub={`${i.email} · ${ws(i.workspace).name} · ${i.role} · sent ${shortDate(i.created_at)}`}
              control={<span className="tm-btns">
                <button className="sg-btn" onClick={async () => { const { error } = await supabase.rpc('resend_invite_oneos', { p_id: i.id }); toast(error ? errText(error) : `Invitation resent to ${i.email}`); inv.reload() }}>Resend</button>
                <button className="sg-btn" onClick={async () => { const { error } = await supabase.rpc('revoke_invite_oneos', { p_id: i.id }); toast(error ? errText(error) : 'Invitation cancelled'); inv.reload() }}>Cancel</button>
              </span>} />
          ))}
        </Group>
      )}

      {BIZ.map(w => {
        const list = rows.filter(r => r.workspace === w.id)
        const others = list.filter(r => !r.is_founder)
        return (
          <Group key={w.id} title={`${w.name} · ${others.length} ${others.length === 1 ? 'person' : 'people'}`}>
            {list.map(r => (
              <SRow key={r.user_id + r.workspace} icon={r.is_founder ? 'key' : 'user'} tone={w.id}
                label={<>{r.name || r.email}{Number(r.overdue_tasks) > 0 && <span className="tk-high">{r.overdue_tasks} overdue</span>}</>}
                sub={`${r.is_founder ? (r.role && r.role !== 'Founder' ? `Founder · ${r.role}` : 'Founder') : r.role} · ${r.open_tasks} open · ${r.done_7d} done this week`}
                control={<span className="tm-btns">
                  <button className="sg-btn primary" onClick={() => nav(`/tasks?assign=${r.user_id}&ws=${w.id}`)}>Assign task</button>
                  {!r.is_founder && <button className="sg-btn" onClick={() => setRemoving(r)}>Remove</button>}
                </span>} />
            ))}
            {others.length === 0 && <SRow icon="plus" tone={w.id} label={`Invite someone to ${w.name}`} onClick={() => setAdding(true)} />}
          </Group>
        )
      })}

      {adding && <Invite onClose={() => setAdding(false)} onDone={() => { setAdding(false); team.reload(); inv.reload(); tap('success') }} />}
      {removing && (
        <Sheet onClose={() => setRemoving(null)} label="Remove access">
          <h2 className="t-title">Remove {removing.name || removing.email} from {ws(removing.workspace).name}?</h2>
          <p className="muted" style={{ margin: 0 }}>They keep their account and any other businesses they’re in. Their open tasks stay as they are — reassign them if needed.</p>
          <div style={{ display: 'flex', gap: 10, width: '100%' }}>
            <button className="btn secondary" style={{ flex: 1 }} onClick={() => setRemoving(null)}>Cancel</button>
            <button className="btn danger" style={{ flex: 1 }} onClick={async () => {
              const { error } = await supabase.rpc('remove_member_oneos', { p_user: removing.user_id, p_workspace: removing.workspace })
              toast(error ? errText(error) : 'Access removed'); setRemoving(null); team.reload()
            }}>Remove</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}

function Invite({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { toast } = useStore()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [w, setW] = useState<Biz>('vimex')
  const [role, setRole] = useState('Admin')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const save = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr('Enter their email address.'); return }
    setBusy(true); setErr('')
    const { data, error } = await supabase.rpc('invite_member_oneos', { p_email: email.trim(), p_name: name.trim(), p_workspace: w, p_role: role })
    setBusy(false)
    if (error) { setErr(errText(error)); return }
    toast((data as { result?: string })?.result === 'added' ? `${email.trim()} now has access to ${ws(w).name}` : `Invitation sent to ${email.trim()}`)
    onDone()
  }
  return (
    <Sheet onClose={onClose} label="Invite a person">
      <form className="cv-form" onSubmit={e => { e.preventDefault(); void save() }}>
        <h2 className="t-title">Invite a person</h2>
        <div className="input"><label htmlFor="iv-e">Email</label><input id="iv-e" type="email" autoFocus value={email} onChange={e => { setEmail(e.target.value); setErr('') }} placeholder="name@company.com" /></div>
        <div className="input"><label htmlFor="iv-n">Name</label><input id="iv-n" value={name} onChange={e => setName(e.target.value)} placeholder="Used in the invitation email" maxLength={80} /></div>
        <div className="input"><label>Business</label><div className="cv-wspick">{BIZ.map(x => <Chip key={x.id} active={w === x.id} kind={w === x.id ? undefined : 'soft'} onClick={() => { setW(x.id as Biz); setRole(ROLES[x.id][0]) }}><i className="cv-dot" style={toneVars(x.id)} />{x.name}</Chip>)}</div></div>
        <div className="input"><label>Role</label><div className="cv-wspick">{ROLES[w].map(r => <Chip key={r} active={role === r} kind={role === r ? undefined : 'soft'} onClick={() => setRole(r)}>{r}</Chip>)}</div>
          <span className="t-cap muted">Admins can approve requests and remove records in {ws(w).name}.</span></div>
        {err && <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)' }}>{err}</span>}
        <span className="t-cap muted">If they already have an account, they get access now. Otherwise they get a formal invitation email to set their own password.</span>
        <div className="cv-actions"><button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send invitation'}</button><button type="button" className="btn secondary" onClick={onClose}>Cancel</button></div>
      </form>
    </Sheet>
  )
}
