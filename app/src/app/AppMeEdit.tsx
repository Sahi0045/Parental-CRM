import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar, Chip, IconButton, cx } from '../components/ui'
import { useToast } from '../components/overlay'
import { useAuth, formatPhone, onlyDigits } from '../auth'
import { PhoneShell } from './PhoneShell'

const niches = ['College groups', 'Office offsites', 'Family trips', 'Pilgrimage', 'Friends and couples'] as const
const upiOk = (u: string) => !u || /^[\w.-]{2,}@[a-z]{2,}$/i.test(u)

/* Advisor app: edit my profile (shown on my booking page and payout statements). */
export default function AppMeEdit() {
  const navigate = useNavigate()
  const toast = useToast()
  const { user, updateProfile, deleteAccount } = useAuth()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [name, setName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState(user?.phone ? formatPhone(user.phone) : '+91 ')
  const [city, setCity] = useState(user?.city ?? '')
  const [niche, setNiche] = useState(user?.niche ?? niches[0])
  const [instagram, setInstagram] = useState(user?.instagram ?? '')
  const [upi, setUpi] = useState(user?.upi ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [tried, setTried] = useState(false)
  if (!user) return null

  const errs = {
    name: name.trim().length < 2 ? 'Add your full name' : '',
    phone: onlyDigits(phone).length === 10 || onlyDigits(phone).length === 0 ? '' : 'Enter a 10-digit WhatsApp number',
    upi: upiOk(upi.trim()) ? '' : 'UPI IDs look like name@bank',
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (Object.values(errs).some(Boolean)) return
    const ig = instagram.trim()
    const saveErr = await updateProfile({
      name: name.trim(), phone: onlyDigits(phone), city: city.trim(), bio: bio.trim(), upi: upi.trim(),
      instagram: ig && !ig.startsWith('@') ? '@' + ig : ig,
      ...(user.role === 'advisor' ? { niche } : {}),
    })
    if (saveErr) { toast(saveErr); return }
    toast('Profile saved')
    navigate('/app/me')
  }
  const err = (k: keyof typeof errs) => (tried && errs[k] ? <span className="t-caption ember">{errs[k]}</span> : null)

  return (
    <PhoneShell>
      <header className="row" style={{ gap: 10, paddingTop: 4 }}>
        <IconButton icon="back" label="Back to Me" variant="soft" size="sm" to="/app/me" />
        <h1 className="t-title grow">Edit profile</h1>
      </header>

      <form className="stack md" onSubmit={submit} noValidate>
        <section className="app-card stack md">
          <div className="row" style={{ gap: 14 }}>
            <Avatar name={name.trim() || user.name} size={56} />
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="t-medium ellipsis">{name.trim() || user.name}</div>
              <div className="t-caption muted ellipsis">{user.email} · signs in with this email</div>
            </div>
          </div>
          <div className="field">
            <label htmlFor="me-name">Full name</label>
            <input id="me-name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!(tried && errs.name)} />
            {err('name')}
          </div>
          <div className="field">
            <label htmlFor="me-city">City</label>
            <input id="me-city" className="input" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" />
          </div>
          <div className="field">
            <label htmlFor="me-bio">About you</label>
            <textarea id="me-bio" className="input" rows={3} maxLength={160} value={bio} onChange={(e) => setBio(e.target.value)}
              placeholder="Shown on your booking page" style={{ resize: 'none', paddingTop: 14, lineHeight: 1.45, font: 'inherit', minHeight: 92 }} />
          </div>
        </section>

        {user.role === 'advisor' && (
          <section className="app-card stack md" aria-labelledby="me-niche">
            <span className="t-medium" id="me-niche">Who you mostly take</span>
            <div className="row wrap" style={{ gap: 8 }} role="radiogroup" aria-labelledby="me-niche">
              {niches.map((n) => (
                <button key={n} type="button" role="radio" aria-checked={n === niche} className={cx('chip sm', n === niche ? 'active' : 'soft')} onClick={() => setNiche(n)}>{n}</button>
              ))}
            </div>
          </section>
        )}

        <section className="app-card stack md">
          <span className="t-medium">Contact and payouts</span>
          <div className="field">
            <label htmlFor="me-phone">WhatsApp number</label>
            <input id="me-phone" className="input" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel"
              aria-invalid={!!(tried && errs.phone)} />
            {err('phone')}
          </div>
          <div className="field">
            <label htmlFor="me-ig">Instagram</label>
            <input id="me-ig" className="input" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@yourhandle" autoComplete="off" />
          </div>
          <div className="field">
            <label htmlFor="me-upi">UPI ID for payouts</label>
            <input id="me-upi" className="input" value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="name@bank" autoComplete="off" aria-invalid={!!(tried && errs.upi)} />
            {err('upi') ?? <span className="t-caption muted">Payouts go out on the 5th of each month</span>}
          </div>
        </section>

        <Chip type="submit" variant="primary" icon="check" block>Save profile</Chip>
      </form>

      <section className="app-card stack md" aria-label="Delete account">
        {confirmDelete ? (
          <>
            <span className="t-medium">Delete your account?</span>
            <span className="t-caption muted">Your profile is removed and you’re signed out. Leads you added stay with the Jetsetterss team.</span>
            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="chip sm" style={{ background: 'var(--ember)', color: '#fff' }}
                onClick={async () => { const e = await deleteAccount(); if (e) { toast(e); return } toast('Your account was deleted'); navigate('/sign-in', { replace: true }) }}>Delete my account</button>
              <button type="button" className="chip sm soft" onClick={() => setConfirmDelete(false)}>Keep it</button>
            </div>
          </>
        ) : (
          <button type="button" className="t-caption" style={{ color: 'var(--ember)', textAlign: 'left' }} onClick={() => setConfirmDelete(true)}>Delete account</button>
        )}
      </section>
    </PhoneShell>
  )
}
