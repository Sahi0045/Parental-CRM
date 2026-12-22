import { useState } from 'react'
import { Modal, useToast } from '../components/overlay'
import { Avatar, Chip, Field } from '../components/ui'
import { team } from '../data'

type Member = { name: string; email: string; role: 'Owner' | 'Can edit' | 'Can view'; pending?: boolean }

const initial: Member[] = [
  { name: 'Jetsetterss', email: 'you · hello@jetsetterss.com', role: 'Owner' },
  { name: team[0], email: 'meera@jetsetterss.com', role: 'Can edit' },
  { name: team[1], email: 'arjun@jetsetterss.com', role: 'Can view' },
  { name: team[2], email: 'priya@jetsetterss.com', role: 'Can view' },
]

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
  const [link] = useState(viewLink)
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [members, setMembers] = useState<Member[]>(initial)

  const copy = async () => toast((await copyText(link)) ? 'Link copied' : 'Could not copy, select the link instead')

  const invite = () => {
    const e = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return setError('Enter a valid email address.')
    if (members.some((m) => m.email.endsWith(e))) return setError('They already have access.')
    const name = e.split('@')[0].split(/[._-]/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join(' ')
    setMembers((m) => [...m, { name, email: e, role: 'Can view', pending: true }])
    setEmail('')
    toast(`Invite sent to ${e}`)
  }

  const setRole = (i: number, role: Member['role']) => setMembers((m) => m.map((x, j) => (j === i ? { ...x, role } : x)))

  return (
    <Modal title="Share this view" sub="Anyone on the team with the link can open it" onClose={onClose}>
      <div className="stack md">
        <Field label="Link">
          <div className="row" style={{ gap: 8 }}>
            <input className="input" readOnly value={link} aria-label="Link to this view" onFocus={(e) => e.currentTarget.select()} />
            <Chip variant="active" icon="copy" onClick={copy}>Copy</Chip>
          </div>
        </Field>

        <Field label="Invite a teammate">
          <form className="row" style={{ gap: 8 }} onSubmit={(e) => { e.preventDefault(); invite() }}>
            <input className="input" type="email" value={email} placeholder="name@jetsetterss.com" aria-invalid={!!error}
              onChange={(e) => { setEmail(e.target.value); setError('') }} />
            <Chip variant="primary" type="submit" icon="send">Invite</Chip>
          </form>
        </Field>
        {error && <div className="t-caption ember" role="alert" style={{ marginTop: -6 }}>{error}</div>}

        <div>
          <div className="t-caption muted" style={{ marginBottom: 10 }}>Who has access</div>
          <ul className="stack sm" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {members.map((m, i) => (
              <li key={m.email} className="row" style={{ gap: 12 }}>
                <Avatar name={m.role === 'Owner' ? 'j' : m.name} size={40} ink={m.role === 'Owner'} />
                <div className="grow">
                  <div className="t-medium ellipsis">{m.name}{m.pending && <span className="tag" style={{ marginLeft: 8 }}>Invited</span>}</div>
                  <div className="t-caption muted ellipsis">{m.email}</div>
                </div>
                {m.role === 'Owner'
                  ? <span className="t-caption muted" style={{ paddingRight: 12 }}>Owner</span>
                  : (
                    <select className="input" style={{ width: 132, height: 38, fontSize: 13, backgroundPosition: 'calc(100% - 22px) 16px, calc(100% - 16px) 16px', paddingLeft: 16 }}
                      value={m.role} aria-label={`Access for ${m.name}`} onChange={(e) => setRole(i, e.target.value as Member['role'])}>
                      <option>Can edit</option>
                      <option>Can view</option>
                    </select>
                  )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Modal>
  )
}
