import { useState } from 'react'
import { Icon } from '../components/Icon'
import { Chip, Empty, Sheet } from '../components/ui'
import { WORKSPACES, ws, type WsId } from '../data/workspaces'
import { useStore } from '../store'
import { supabase, errText } from '../lib/supabase'
import { useLive } from '../lib/live'
import { tap } from '../native'
import { Group, SRow } from './Account'

type Mem = { user_id: string; email: string; name: string; workspace: Exclude<WsId, 'personal'>; role: string; is_founder: boolean }
const BIZ = WORKSPACES.filter(w => w.id !== 'personal')
const ROLES: Record<string, string[]> = {
  hq: ['Chief of staff', 'Finance', 'Admin'], nivixpe: ['Admin', 'Finance', 'Engineering', 'Sales', 'Compliance'],
  jetsetterss: ['Admin', 'Marketing', 'Sales', 'Operations'], vimex: ['Admin', 'Dispatcher', 'Fleet manager', 'Billing'], dine: ['Admin', 'City lead', 'Support', 'Partnerships'],
}

/** Founder only: who can open which workspace. */
export function People() {
  const { live, isFounder, toast } = useStore()
  const q = useLive('people', () => supabase.rpc('list_members_oneos') as unknown as PromiseLike<{ data: Mem[] | null; error: unknown }>, { tables: ['members_oneos'], enabled: live && isFounder })
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<Mem | null>(null)
  if (!isFounder) return <Empty icon="lock" title="Founder only" body="Only the ONE OS founder can manage who has access." />
  if (!live) return <Empty icon="users" title="People and access" body="Sign in with your real account to add people. The demo doesn’t have accounts." />
  const rows = q.rows as Mem[]
  const byUser = new Map<string, Mem[]>()
  rows.forEach(r => byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r]))

  return (
    <div className="pg-narrow">
      <div className="pg-head"><div><h1 className="t-heading">People and access</h1><p className="muted">Give an existing account access to a business. They’ll see only the workspaces you add them to.</p></div></div>
      <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => setAdding(true)}><Icon name="plus" size={18} />Add a person</button>
      {q.error && <p className="t-cap" style={{ color: 'var(--one-critical)' }}>{q.error}</p>}
      {BIZ.map(w => {
        const list = rows.filter(r => r.workspace === w.id)
        return (
          <Group key={w.id} title={`${w.name} · ${list.length}`}>
            {list.length === 0 && <SRow icon="users" tone={w.id} label="Nobody yet" sub="Add someone to give them this workspace" />}
            {list.map(r => (
              <SRow key={r.user_id + r.workspace} icon={r.is_founder ? 'key' : 'user'} tone={w.id} label={r.name || r.email} sub={`${r.email}${(byUser.get(r.user_id)?.length ?? 0) > 1 ? ` · ${byUser.get(r.user_id)!.length} workspaces` : ''}`}
                value={r.is_founder ? 'Founder' : r.role}
                control={r.is_founder || rows.some(x => x.user_id === r.user_id && x.is_founder) ? undefined : <button className="sg-btn" onClick={() => setRemoving(r)}>Remove</button>} />
            ))}
          </Group>
        )
      })}
      {adding && <AddPerson onClose={() => setAdding(false)} onDone={() => { setAdding(false); q.reload(); tap('success') }} />}
      {removing && (
        <Sheet onClose={() => setRemoving(null)} label="Remove access">
          <h2 className="t-title">Remove {removing.name || removing.email} from {ws(removing.workspace).name}?</h2>
          <p className="muted" style={{ margin: 0 }}>They keep their account and any other workspaces. You can add them back any time.</p>
          <div style={{ display: 'flex', gap: 10, width: '100%' }}>
            <button className="btn secondary" style={{ flex: 1 }} onClick={() => setRemoving(null)}>Cancel</button>
            <button className="btn danger" style={{ flex: 1 }} onClick={async () => {
              const { error } = await supabase.rpc('remove_member_oneos', { p_user: removing.user_id, p_workspace: removing.workspace })
              if (error) toast(errText(error)); else { toast('Access removed'); q.reload() }
              setRemoving(null)
            }}>Remove</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}

function AddPerson({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { toast } = useStore()
  const [email, setEmail] = useState('')
  const [w, setW] = useState<Exclude<WsId, 'personal'>>('vimex')
  const [role, setRole] = useState('Admin')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const save = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr('Enter their email address.'); return }
    setBusy(true); setErr('')
    const { error } = await supabase.rpc('add_member_oneos', { p_email: email.trim(), p_workspace: w, p_role: role })
    setBusy(false)
    if (error) { setErr(errText(error)); return }
    toast(`Added to ${ws(w).name}`); onDone()
  }
  return (
    <Sheet onClose={onClose} label="Add a person">
      <form className="cv-form" onSubmit={e => { e.preventDefault(); void save() }}>
        <h2 className="t-title">Add a person</h2>
        <div className="input"><label htmlFor="pp-e">Their email</label><input id="pp-e" type="email" autoFocus value={email} onChange={e => { setEmail(e.target.value); setErr('') }} placeholder="name@company.com" />
          <span className="t-cap muted">They need an account first — the same one they use for the Jetsetterss studio.</span></div>
        <div className="input"><label>Workspace</label><div className="cv-wspick">{BIZ.map(x => <Chip key={x.id} active={w === x.id} kind={w === x.id ? undefined : 'soft'} onClick={() => { setW(x.id as typeof w); setRole(ROLES[x.id][0]) }}>{x.name}</Chip>)}</div></div>
        <div className="input"><label>Role</label><div className="cv-wspick">{ROLES[w].map(r => <Chip key={r} active={role === r} kind={role === r ? undefined : 'soft'} onClick={() => setRole(r)}>{r}</Chip>)}</div>
          <span className="t-cap muted">Admins can approve requests and remove records in this workspace.</span></div>
        {err && <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)' }}>{err}</span>}
        <div className="cv-actions"><button className="btn" disabled={busy}>{busy ? 'Adding…' : 'Add'}</button><button type="button" className="btn secondary" onClick={onClose}>Cancel</button></div>
      </form>
    </Sheet>
  )
}
