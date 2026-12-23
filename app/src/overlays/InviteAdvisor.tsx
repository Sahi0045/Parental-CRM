import { useState, type FormEvent } from 'react'
import { Modal, useToast } from '../components/overlay'
import { ChoiceGroup, Chip, Field, IconButton } from '../components/ui'
import { marginOf, seatBonusOf, useStore } from '../store'
import { inr } from '../data'

const niches = ['College groups', 'Office offsites', 'Family trips', 'Pilgrimage', 'Friends trips', 'Honeymoon'] as const
type Niche = (typeof niches)[number]

const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const digits = (s: string) => s.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')

export default function InviteAdvisor({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const { state, actions } = useStore()
  const m = marginOf(state)
  const share = m.min === m.max ? `${m.min}%` : `${m.min}–${m.max}%`
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('+91 ')
  const [city, setCity] = useState('')
  const [niche, setNiche] = useState<Niche>('College groups')
  const [tried, setTried] = useState(false)

  const first = name.trim().split(/\s+/)[0] || 'there'
  const link = `${window.location.origin}/become-an-advisor?ref=${slug(name) || 'your-name'}`
  const nameErr = name.trim().length < 2 ? 'Add their name' : ''
  const phoneErr = digits(phone).length !== 10 ? 'Enter a 10-digit WhatsApp number' : ''
  const message = `Hi ${first}, I’d love you to join Jetsetterss Advisors${city.trim() ? ` in ${city.trim()}` : ''}. You’d sell ${niche.toLowerCase()} trips, keep ${share} of the margin and get a ${inr(seatBonusOf(state))} seat bonus for every seat you fill. Free to join, you start as an Explorer. Sign up here: ${link}`

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    setTried(true)
    if (nameErr || phoneErr) return
    actions.addInvite({ source: 'invite', name: name.trim(), phone: phone.trim(), city: city.trim(), niche })
    window.open(`https://wa.me/91${digits(phone)}?text=${encodeURIComponent(message)}`, '_blank', 'noopener')
    toast(`Invite saved. WhatsApp opened with the message for ${first}`)
    onClose()
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(link) } catch { /* ignore */ }
    toast('Sign-up link copied')
  }

  return (
    <Modal title="Invite advisor" sub="Send someone their personal sign-up link on WhatsApp" onClose={onClose}
      footer={<>
        <Chip variant="soft" onClick={onClose}>Cancel</Chip>
        <Chip variant="primary" icon="send" onClick={() => submit()}>Send invite on WhatsApp</Chip>
      </>}>
      <form className="stack" style={{ gap: 18 }} onSubmit={submit} noValidate>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          <Field label="Name" hint={tried && nameErr ? <span className="ember">{nameErr}</span> : undefined}>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name"
              aria-label="Name" aria-invalid={tried && !!nameErr} autoComplete="name" />
          </Field>
          <Field label="WhatsApp number" hint={tried && phoneErr ? <span className="ember">{phoneErr}</span> : undefined}>
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel"
              aria-label="WhatsApp number" aria-invalid={tried && !!phoneErr} autoComplete="tel" />
          </Field>
          <Field label="City">
            <input className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Jaipur" aria-label="City" />
          </Field>
          <Field label="Starting tier">
            <input className="input" value="Explorer" readOnly aria-label="Starting tier" aria-readonly="true" style={{ color: 'var(--muted)' }} />
          </Field>
        </div>

        <div className="field">
          <label id="niche-label">Niche</label>
          <ChoiceGroup options={niches} value={niche} onChange={setNiche} label="Niche" />
        </div>

        <div className="field">
          <label>Message preview</label>
          <div className="inner" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <p style={{ margin: 0, flex: 1, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }} aria-live="polite">{message}</p>
            <IconButton icon="copy" label="Copy sign-up link" size="sm" onClick={copy} />
          </div>
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
