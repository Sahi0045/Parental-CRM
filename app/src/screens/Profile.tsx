import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Icon } from '../components/Icon'
import { Avatar, Chip, PageHead, Tag } from '../components/ui'
import { useToast } from '../components/overlay'
import { useAuth, formatPhone, memberSince, onlyDigits } from '../auth'
import { Section, TextField, Toggle } from './Settings'
import { PasswordField } from './SignIn'
import './Settings.css'
import './Profile.css'

const when = (iso?: string) => {
  const d = iso ? new Date(iso) : null
  return d && !isNaN(d.getTime()) ? d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'
}

/* The signed-in team member's own profile: details, notifications, sign-in and account. */
export default function Profile() {
  const navigate = useNavigate()
  const toast = useToast()
  const { user, session, updateProfile, changePhone, changePassword, signOut, deleteAccount } = useAuth()
  const [params] = useSearchParams()
  const [pwOpen, setPwOpen] = useState(params.get('password') === '1')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [pwErr, setPwErr] = useState('')
  const [deleteErr, setDeleteErr] = useState('')
  const [name, setName] = useState(user?.name ?? '')
  const [city, setCity] = useState(user?.city ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [phone, setPhone] = useState(user ? formatPhone(user.phone) : '')
  const [editingPhone, setEditingPhone] = useState(false)
  const [phoneErr, setPhoneErr] = useState('')
  const [tried, setTried] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteText, setDeleteText] = useState('')
  if (!user) return null

  const dirty = name !== user.name || city !== user.city || bio !== (user.bio ?? '')
  const errs = { name: name.trim().length < 2 ? 'Add your full name' : '' }

  const save = async () => {
    setTried(true)
    if (errs.name) { toast('Check the highlighted fields'); return }
    const err = await updateProfile({ name: name.trim(), city: city.trim(), bio: bio.trim() })
    if (err) { toast(err); return }
    setTried(false)
    toast('Profile saved')
  }
  const discard = () => { setName(user.name); setCity(user.city); setBio(user.bio ?? ''); setTried(false) }
  const savePassword = async () => {
    if (pw.length < 8) { setPwErr('Use at least 8 characters'); return }
    if (pw !== pw2) { setPwErr('The two passwords don’t match'); return }
    const err = await changePassword(pw)
    if (err) { setPwErr(err); return }
    setPw(''); setPw2(''); setPwErr(''); setPwOpen(false)
    toast('Password changed')
  }
  const savePhone = async () => {
    if (onlyDigits(phone) === user.phone) { setEditingPhone(false); return }
    const err = await changePhone(phone)
    if (err) { setPhoneErr(err); return }
    setPhoneErr(''); setEditingPhone(false)
    setPhone(formatPhone(onlyDigits(phone)))
    toast('Sign-in number updated')
  }
  const out = async () => { await signOut(); toast('Signed out'); navigate('/sign-in', { replace: true }) }
  const remove = async () => {
    const err = await deleteAccount()
    if (err) { setDeleteErr(err); return }
    toast('Your account was deleted'); navigate('/sign-in', { replace: true })
  }

  return (
    <>
      <TopNav />
      <PageHead
        title="My profile"
        sub="Your details, notifications and sign-in"
        actions={<>
          {dirty && <span className="t-caption muted" role="status">Unsaved changes</span>}
          {dirty && <Chip onClick={discard}>Discard</Chip>}
          {!dirty && user.role === 'team' && <Chip icon="settings" to="/settings">Settings</Chip>}
          <Chip variant="primary" icon="check" onClick={save} disabled={!dirty}>Save profile</Chip>
        </>}
      />

      <section className="card pf-hero" aria-label="Profile summary">
        <Avatar name={name.trim() || user.name} size={88} ink />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row wrap" style={{ gap: 8 }}>
            <h2 className="t-heading ellipsis" style={{ margin: 0 }}>{name.trim() || user.name}</h2>
            <Tag tone="teal">{user.role === 'team' ? user.teamRole ?? 'Team' : 'Advisor'}</Tag>
          </div>
          <div className="t-caption muted" style={{ marginTop: 6 }}>
            {[formatPhone(user.phone), user.email, user.city].filter(Boolean).join(' · ')}
          </div>
        </div>
        <div className="pf-stats">
          <div><div className="t-caption muted">Member since</div><div className="t-medium">{memberSince(user.createdAt)}</div></div>
          <div><div className="t-caption muted">Last sign-in</div><div className="t-medium">{when(user.lastSignInAt)}</div></div>
        </div>
      </section>

      <div className="set-grid">
        <Section title="Your details" sub="Shown to teammates and on quotes you send">
          <div className="set-fields">
            <TextField id="pf-name" label="Full name" value={name} onChange={setName} hint={tried ? errs.name : undefined} />
            <div className="field">
              <label>Email</label>
              <div className="pf-readonly">{user.email} · used to sign in</div>
            </div>
            <TextField id="pf-city" label="City" value={city} onChange={setCity} />
            <div className="field">
              <label>Role</label>
              <div className="pf-readonly">{user.role === 'team' ? `${user.teamRole ?? 'Team'} · roles are managed in Settings → Team` : 'Advisor'}</div>
            </div>
          </div>
          <div className="field" style={{ marginTop: 16 }}>
            <label htmlFor="pf-bio">About you</label>
            <textarea id="pf-bio" className="input pf-bio" rows={3} value={bio} maxLength={240} onChange={(e) => setBio(e.target.value)}
              placeholder="A line about what you look after" />
            <div className="t-caption muted">{bio.length}/240</div>
          </div>
        </Section>

        <Section title="Sign-in" sub={`You sign in with ${user.email} and your password`}>
          {editingPhone ? (
            <div className="stack" style={{ gap: 10 }}>
              <TextField id="pf-phone" label="New WhatsApp number" value={phone} onChange={(v) => { setPhone(v); setPhoneErr('') }} inputMode="tel" hint={phoneErr || 'Leads and the team reach you on this number'} />
              <div className="row" style={{ gap: 8 }}>
                <Chip size="sm" variant="primary" onClick={savePhone}>Save number</Chip>
                <Chip size="sm" onClick={() => { setEditingPhone(false); setPhone(formatPhone(user.phone)); setPhoneErr('') }}>Cancel</Chip>
              </div>
            </div>
          ) : (
            <div className="set-row">
              <span className="icon-btn soft sm" aria-hidden="true"><Icon name="phone" size={18} /></span>
              <div className="grow"><div className="t-medium num">{formatPhone(user.phone)}</div><div className="t-caption muted">WhatsApp number</div></div>
              <Chip size="sm" variant="soft" onClick={() => setEditingPhone(true)}>{user.phone ? 'Change' : 'Add'}</Chip>
            </div>
          )}
          <hr className="divider" />
          {pwOpen ? (
            <div className="stack" style={{ gap: 10, padding: '10px 0' }}>
              <PasswordField id="pf-pw" label="New password" value={pw} onChange={(v) => { setPw(v); setPwErr('') }} autoComplete="new-password" autoFocus />
              <PasswordField id="pf-pw2" label="Type it again" value={pw2} onChange={(v) => { setPw2(v); setPwErr('') }} autoComplete="new-password" error={pwErr} />
              <div className="row" style={{ gap: 8 }}>
                <Chip size="sm" variant="primary" onClick={savePassword}>Save password</Chip>
                <Chip size="sm" onClick={() => { setPwOpen(false); setPw(''); setPw2(''); setPwErr('') }}>Cancel</Chip>
              </div>
            </div>
          ) : (
            <div className="set-row">
              <span className="icon-btn soft sm" aria-hidden="true"><Icon name="settings" size={18} /></span>
              <div className="grow"><div className="t-medium">Password</div><div className="t-caption muted">At least 8 characters</div></div>
              <Chip size="sm" variant="soft" onClick={() => setPwOpen(true)}>Change</Chip>
            </div>
          )}
          <hr className="divider" />
          <div className="set-row">
            <span className="icon-btn soft sm" aria-hidden="true"><Icon name="user" size={18} /></span>
            <div className="grow">
              <div className="t-medium">This browser</div>
              <div className="t-caption muted">Signed in {when(session?.at)} · {session?.remember ? 'stays signed in' : 'signs out when the browser closes'}</div>
            </div>
            <Chip size="sm" icon="logout" onClick={out}>Sign out</Chip>
          </div>
        </Section>

        <Section title="Notifications" sub="Where we tell you about new leads, deposits and payouts">
          <ul className="set-list">
            <li className="set-row">
              <div className="grow"><div className="t-medium">WhatsApp</div><div className="t-caption muted">New leads and deposits as they happen</div></div>
              <Toggle checked={user.notifyWhatsApp} label="WhatsApp notifications" onChange={(v) => { updateProfile({ notifyWhatsApp: v }).then((e) => toast(e ? `Couldn’t save: ${e}` : v ? 'WhatsApp alerts on' : 'WhatsApp alerts off')) }} />
            </li>
            <li className="set-row">
              <div className="grow"><div className="t-medium">Email</div><div className="t-caption muted">Daily summary at 9:00 and instant alerts for seat holds and applications, to {user.email}</div></div>
              <Toggle checked={user.notifyEmail} label="Email notifications" onChange={(v) => {
                updateProfile({ notifyEmail: v }).then((e) => toast(e ? `Couldn’t save: ${e}` : v ? 'Email on: daily summary and alerts' : 'Email off'))
              }} />
            </li>
          </ul>
        </Section>

        <Section title="Account" sub="Delete your profile from this browser">
          {confirmDelete ? (
            <div className="pf-danger stack" style={{ gap: 12 }}>
              <p style={{ margin: 0 }}>This removes your profile and signs you out. Leads and squads you worked on stay with the team. Type <b>DELETE</b> to confirm.</p>
              <input className="input" value={deleteText} onChange={(e) => setDeleteText(e.target.value)} aria-label="Type DELETE to confirm" autoFocus />
              <div className="row" style={{ gap: 8 }}>
                <Chip size="sm" className="pf-danger-btn" disabled={deleteText !== 'DELETE'} onClick={remove}>Delete my account</Chip>
                {deleteErr && <span className="t-caption ember" role="alert">{deleteErr}</span>}
                <Chip size="sm" onClick={() => { setConfirmDelete(false); setDeleteText('') }}>Keep my account</Chip>
              </div>
            </div>
          ) : (
            <div className="row between wrap" style={{ gap: 12 }}>
              <span className="t-caption muted">You can sign up again later with the same number.</span>
              <Chip size="sm" variant="soft" onClick={() => setConfirmDelete(true)}>Delete account</Chip>
            </div>
          )}
        </Section>
      </div>
    </>
  )
}
