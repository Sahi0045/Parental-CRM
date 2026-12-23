import { useState, type FormEvent } from 'react'
import { Modal, useToast } from '../components/overlay'
import { ChoiceGroup, Chip, Field } from '../components/ui'
import { useStore } from '../store'

const roles = ['Organiser', 'Traveller'] as const
const sources = ['WhatsApp', 'Instagram', 'Phone', 'Referral', 'Advisor', 'Squad'] as const

export default function AddClient({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const { actions } = useStore()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('+91 ')
  const [email, setEmail] = useState('')
  const [city, setCity] = useState('')
  const [role, setRole] = useState<(typeof roles)[number]>('Organiser')
  const [source, setSource] = useState<(typeof sources)[number]>('WhatsApp')
  const [notes, setNotes] = useState('')
  const [tried, setTried] = useState(false)

  const nameErr = !name.trim() ? 'Add the client’s name' : ''
  const phoneErr = phone.replace(/\D/g, '').length < 12 ? 'Add a 10-digit WhatsApp number' : ''
  const emailErr = email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? 'That email doesn’t look right' : ''

  const save = (e?: FormEvent) => {
    e?.preventDefault()
    setTried(true)
    if (nameErr || phoneErr || emailErr) return
    actions.addClient({ name: name.trim(), phone: phone.trim(), email: email.trim() || undefined, city: city.trim(), role, source, notes: notes.trim() || undefined })
    toast(`${name.trim()} added to clients`)
    onClose()
  }

  return (
    <Modal
      title="Add client"
      sub="Save an organiser or traveller so their trips and notes stay in one place"
      onClose={onClose}
      footer={<>
        <Chip variant="soft" onClick={onClose}>Cancel</Chip>
        <Chip variant="primary" icon="plus" onClick={() => save()}>Add client</Chip>
      </>}
    >
      <form className="stack" style={{ gap: 22 }} onSubmit={save} noValidate>
        <div className="ac-grid">
          <div className="field">
            <label htmlFor="ac-name">Name</label>
            <input id="ac-name" className="input" value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Full name" autoComplete="off" aria-invalid={tried && !!nameErr} aria-describedby="ac-name-err" />
            {tried && nameErr && <span id="ac-name-err" className="t-caption ember">{nameErr}</span>}
          </div>
          <div className="field">
            <label htmlFor="ac-phone">WhatsApp number</label>
            <input id="ac-phone" className="input" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
              autoComplete="off" aria-invalid={tried && !!phoneErr} aria-describedby="ac-phone-err" />
            {tried && phoneErr && <span id="ac-phone-err" className="t-caption ember">{phoneErr}</span>}
          </div>
        </div>
        <div className="field">
          <label htmlFor="ac-email">Email <span className="muted">(optional, for broadcasts)</span></label>
          <input id="ac-email" className="input" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)}
            autoComplete="off" aria-invalid={tried && !!emailErr} />
          {tried && emailErr && <span className="t-caption ember">{emailErr}</span>}
        </div>
        <div className="field">
          <label htmlFor="ac-city">City</label>
          <input id="ac-city" className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Delhi" />
        </div>
        <Field label="Role">
          <ChoiceGroup label="Role" options={roles} value={role} onChange={setRole} />
        </Field>
        <Field label="Where did they find us?">
          <ChoiceGroup label="Source" options={sources} value={source} onChange={setSource} />
        </Field>
        <div className="field">
          <label htmlFor="ac-notes">Notes</label>
          <textarea id="ac-notes" className="input" value={notes} onChange={(e) => setNotes(e.target.value)}
            placeholder="Prefers WhatsApp after 6 pm. Vegetarian meals for 4 people." />
        </div>
        <button type="submit" aria-hidden="true" tabIndex={-1} style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }} />
      </form>
      <style>{`
        .ac-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        @media (max-width: 640px) { .ac-grid { grid-template-columns: 1fr; } }
      `}</style>
    </Modal>
  )
}
