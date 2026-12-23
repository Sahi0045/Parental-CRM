import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Modal, useToast } from '../components/overlay'
import { Avatar, Chip, Field } from '../components/ui'
import { useStore, teamOf } from '../store'
import { useAuth, type TeamRole } from '../auth'

type InviteRole = Exclude<TeamRole, 'Owner'>
const inviteRoles: InviteRole[] = ['Sales', 'Operations', 'Admin']

// The link to this view, without the ?modal=share that opened this dialog.
function viewLink() {
  const u = new URL(window.location.href)
  u.searchParams.delete('modal')
  return u.toString()
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}

export default function Share({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const { state, actions } = useStore()
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [link] = useState(viewLink)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<InviteRole>('Sales')
  const [error, setError] = useState('')

  // On a squad's page, also offer its public page (the one travellers open), by its real slug.
  const squadId = /^\/squads\/([^/]+)/.exec(pathname)?.[1]
  const squad = state.squads.find((q) => q.id === squadId)
  const publicLink = squad?.isPublic ? `${window.location.origin}/s/${squad.slug}` : ''

  const members = [
    ...teamOf(state).map((p) => ({ key: p.id, name: p.name || p.email, email: p.id === user?.id ? `you · ${p.email}` : p.email, role: p.teamRole ?? 'Team', pending: false })),
    ...state.teamInvites.map((t) => ({ key: t.email, name: t.name || t.email, email: t.email, role: t.teamRole as string, pending: true })),
  ]

  const copy = async (text: string) => toast((await copyText(text)) ? 'Link copied' : 'Could not copy, select the link instead')

  const invite = async () => {
    const e = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return setError('Enter a valid email address.')
    if (state.people.some((p) => p.email.toLowerCase() === e && p.role === 'team') || state.teamInvites.some((t) => t.email === e)) return setError('They already have access.')
    const name = e.split('@')[0].split(/[._-]/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join(' ')
    setEmail('')
    if (await actions.inviteTeammate(e, name, role)) toast(`Invite saved for ${e}`)
  }

  return (
    <Modal title="Share this view" sub="Anyone on the team with the link can open it" onClose={onClose}>
      <div className="stack md">
        <Field label="Link">
          <div className="row" style={{ gap: 8 }}>
            <input className="input" readOnly value={link} aria-label="Link to this view" onFocus={(e) => e.currentTarget.select()} />
            <Chip variant="active" icon="copy" onClick={() => copy(link)}>Copy</Chip>
          </div>
        </Field>

        {publicLink && (
          <Field label="Public squad page" hint="Travellers can open this without signing in and hold a seat">
            <div className="row" style={{ gap: 8 }}>
              <input className="input" readOnly value={publicLink} aria-label="Public squad page link" onFocus={(e) => e.currentTarget.select()} />
              <Chip variant="active" icon="copy" onClick={() => copy(publicLink)}>Copy</Chip>
            </div>
          </Field>
        )}

        <Field label="Invite a teammate">
          <form className="row wrap" style={{ gap: 8 }} onSubmit={(e) => { e.preventDefault(); invite() }}>
            <input className="input grow" type="email" value={email} placeholder="name@jetsetterss.com" aria-invalid={!!error}
              style={{ minWidth: 0, flex: '1 1 200px' }} onChange={(e) => { setEmail(e.target.value); setError('') }} />
            <select className="input" style={{ width: 140 }} value={role} aria-label="Role for the new teammate"
              onChange={(e) => setRole(e.target.value as InviteRole)}>
              {inviteRoles.map((r) => <option key={r}>{r}</option>)}
            </select>
            <Chip variant="primary" type="submit" icon="send">Invite</Chip>
          </form>
        </Field>
        {error && <div className="t-caption ember" role="alert" style={{ marginTop: -6 }}>{error}</div>}

        <div>
          <div className="t-caption muted" style={{ marginBottom: 10 }}>Who has access</div>
          {members.length === 0 && <p className="t-caption muted" style={{ margin: 0 }}>{state.loaded ? 'Only you so far. Invite a teammate above.' : 'Loading the team…'}</p>}
          <ul className="stack sm" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {members.map((m) => (
              <li key={m.key} className="row" style={{ gap: 12 }}>
                <Avatar name={m.name} size={40} ink={m.role === 'Owner'} />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="t-medium ellipsis">{m.name}{m.pending && <span className="tag" style={{ marginLeft: 8 }}>Invited</span>}</div>
                  <div className="t-caption muted ellipsis">{m.email}</div>
                </div>
                <span className="t-caption muted" style={{ paddingRight: 12 }}>{m.role}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Modal>
  )
}
