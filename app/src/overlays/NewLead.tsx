import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Modal, useToast } from '../components/overlay'
import { ChoiceGroup, Chip, Field, Stepper } from '../components/ui'
import { useStore, advisorsOf, teamOf } from '../store'
import { useAuth } from '../auth'

const groupTypes = ['College', 'Friends', 'Office', 'Family', 'Pilgrimage'] as const
const destinations = ['Shimla', 'Manali', 'Kasauli', 'Haridwar', 'Not sure yet'] as const
const sources = ['Instagram', 'WhatsApp', 'Phone', 'Referral', 'Advisor'] as const

const digits = (s: string) => s.replace(/\D/g, '')

export default function NewLead({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const { state, actions } = useStore()
  const { user } = useAuth()
  const advisors = advisorsOf(state)
  const team = teamOf(state)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('+91 ')
  const [type, setType] = useState<(typeof groupTypes)[number]>('College')
  const [size, setSize] = useState(10)
  const [dates, setDates] = useState('')
  const [dest, setDest] = useState<(typeof destinations)[number]>('Shimla')
  const [source, setSource] = useState<(typeof sources)[number]>('Instagram')
  const [city, setCity] = useState('')
  // An advisor adding a lead owns it; the team starts with no one assigned
  const [params] = useSearchParams()
  // From an advisor's profile ("Assign a lead") that advisor is preselected
  const [advisor, setAdvisor] = useState(params.get('advisor') ?? (user?.role === 'advisor' ? user.id : ''))
  const [tried, setTried] = useState(false)

  const nameErr = !name.trim() ? 'Add the organiser’s name' : ''
  // +91 plus a 10-digit mobile number
  const phoneErr = digits(phone).length < 12 ? 'Add a 10-digit WhatsApp number' : ''

  const save = (hello: boolean) => {
    setTried(true)
    if (nameErr || phoneErr) return
    const first = name.trim().split(/\s+/)[0]
    const adv = state.people.find((p) => p.id === advisor)
    // Value starts at the group size times the price of an open squad to that destination, when there is one
    const squad = state.squads.find((q) => q.to === dest && q.status !== 'Travelled' && q.price)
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
      advisorId: adv?.id,
      city: city.trim() || undefined,
      value: squad?.price ? size * squad.price : 0,
      next: hello ? 'Wait for their reply' : 'Say hello on WhatsApp',
      stage: 'New enquiry',
    })
    if (hello) {
      const where = dest === 'Not sure yet' ? 'your group trip' : `your ${dest} trip`
      actions.sendMessage(newLead.id, `Hi ${first}, thanks for reaching out to Jetsetterss. I’d love to help plan ${where} for your group of ${size}. When is a good time for a quick call?`)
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
              placeholder="Organiser’s full name" autoComplete="off" aria-invalid={tried && !!nameErr} aria-describedby="nl-name-err" />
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

        <div className="field">
          <label htmlFor="nl-city">Starting from</label>
          <input id="nl-city" className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="City the group travels from" autoComplete="off" />
        </div>

        <Field label="Where did they find us?">
          <ChoiceGroup label="Where did they find us?" options={sources} value={source} onChange={setSource} />
        </Field>

        <div className="field">
          <label htmlFor="nl-advisor">Assign to advisor</label>
          <select id="nl-advisor" className="input" value={advisor} onChange={(e) => setAdvisor(e.target.value)}>
            <option value="">No one yet (Jetsetterss desk)</option>
            {advisors.length > 0 && (
              <optgroup label="Advisors">
                {advisors.map((a) => <option key={a.id} value={a.id}>{a.name}{a.city ? ` · ${a.city}` : ''}</option>)}
              </optgroup>
            )}
            {team.length > 0 && (
              <optgroup label="Team">
                {team.map((a) => <option key={a.id} value={a.id}>{a.name}{a.teamRole ? ` · ${a.teamRole}` : ''}</option>)}
              </optgroup>
            )}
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
