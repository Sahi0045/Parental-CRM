import { useState, type FormEvent } from 'react'
import { Modal, useToast } from '../components/overlay'
import { ChoiceGroup, Chip, Field, Stepper } from '../components/ui'
import { advisors } from '../data'
import { useStore } from '../store'

const groupTypes = ['College', 'Friends', 'Office', 'Family', 'Pilgrimage'] as const
const destinations = ['Shimla', 'Manali', 'Kasauli', 'Haridwar', 'Not sure yet'] as const
const sources = ['Instagram', 'WhatsApp', 'Phone', 'Referral', 'Advisor'] as const

const digits = (s: string) => s.replace(/\D/g, '')

export default function NewLead({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const { actions } = useStore()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('+91 ')
  const [type, setType] = useState<(typeof groupTypes)[number]>('College')
  const [size, setSize] = useState(10)
  const [dates, setDates] = useState('')
  const [dest, setDest] = useState<(typeof destinations)[number]>('Shimla')
  const [source, setSource] = useState<(typeof sources)[number]>('Instagram')
  const [advisor, setAdvisor] = useState('meera-joshi')
  const [tried, setTried] = useState(false)

  const nameErr = !name.trim() ? 'Add the organiser’s name' : ''
  // +91 plus a 10-digit mobile number
  const phoneErr = digits(phone).length < 12 ? 'Add a 10-digit WhatsApp number' : ''

  const save = (hello: boolean) => {
    setTried(true)
    if (nameErr || phoneErr) return
    const first = name.trim().split(/\s+/)[0]
    const adv = advisors.find((a) => a.id === advisor)
    const newLead = actions.addLead({
      name: name.trim(),
      phone: phone.trim(),
      groupType: type,
      kind: type,
      seats: size,
      dates: dates.trim() || undefined,
      destination: dest,
      source,
      advisor: adv?.name,
      city: adv?.city,
      value: size * 12999,
      next: hello ? 'Wait for their reply' : 'Say hello on WhatsApp',
      stage: 'New enquiry',
    })
    if (hello) {
      const where = dest === 'Not sure yet' ? 'your group trip' : `your ${dest} trip`
      actions.sendMessage(newLead.id, `Hi ${first}! Thanks for reaching out to Jetsetterss. I’d love to help plan ${where} for your group of ${size}. When’s a good time for a quick call?`)
    }
    toast(hello ? `Lead saved · WhatsApp hello sent to ${first}` : `${name.trim()} added to New enquiry`)
    onClose()
  }
  const onSubmit = (e: FormEvent) => { e.preventDefault(); save(false) }

  return (
    <Modal
      title="New lead"
      sub="Add a group enquiry from a call, WhatsApp or DM"
      onClose={onClose}
      footer={<>
        <Chip variant="soft" onClick={onClose}>Cancel</Chip>
        <Chip variant="active" onClick={() => save(true)}>Save and send WhatsApp hello</Chip>
        <Chip variant="primary" icon="plus" onClick={() => save(false)}>Save lead</Chip>
      </>}
    >
      <form className="stack" style={{ gap: 22 }} onSubmit={onSubmit} noValidate>
        <div className="nl-grid-2">
          <div className="field">
            <label htmlFor="nl-name">Organiser name</label>
            <input id="nl-name" className="input" value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Kavya Iyer" autoComplete="off" aria-invalid={tried && !!nameErr} aria-describedby="nl-name-err" />
            {tried && nameErr && <span id="nl-name-err" className="t-caption ember">{nameErr}</span>}
          </div>
          <div className="field">
            <label htmlFor="nl-phone">WhatsApp number</label>
            <input id="nl-phone" className="input" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
              autoComplete="off" aria-invalid={tried && !!phoneErr} aria-describedby="nl-phone-err" />
            {tried && phoneErr && <span id="nl-phone-err" className="t-caption ember">{phoneErr}</span>}
          </div>
        </div>

        <Field label="Group type">
          <ChoiceGroup label="Group type" options={groupTypes} value={type} onChange={setType} />
        </Field>

        <div className="nl-grid-size">
          <Field label="Group size">
            <Stepper value={size} onChange={setSize} min={2} max={60} />
          </Field>
          <div className="field">
            <label htmlFor="nl-dates">Preferred dates</label>
            <input id="nl-dates" className="input" value={dates} onChange={(e) => setDates(e.target.value)} placeholder="Late January · 23–26 Jan" />
          </div>
        </div>

        <Field label="Destination">
          <ChoiceGroup label="Destination" options={destinations} value={dest} onChange={setDest} />
        </Field>

        <Field label="Where did they find us?">
          <ChoiceGroup label="Where did they find us?" options={sources} value={source} onChange={setSource} />
        </Field>

        <div className="field">
          <label htmlFor="nl-advisor">Assign to advisor</label>
          <select id="nl-advisor" className="input" value={advisor} onChange={(e) => setAdvisor(e.target.value)}>
            {advisors.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.city}</option>)}
            <option value="">No advisor (Jetsetterss desk)</option>
          </select>
        </div>
        <button type="submit" aria-hidden="true" tabIndex={-1} style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }} />
      </form>
      <style>{`
        .nl-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .nl-grid-size { display: grid; grid-template-columns: auto 1fr; gap: 16px; align-items: start; }
        @media (max-width: 640px) { .nl-grid-2, .nl-grid-size { grid-template-columns: 1fr; } }
      `}</style>
    </Modal>
  )
}
