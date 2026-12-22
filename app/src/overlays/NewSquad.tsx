import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Modal, useToast } from '../components/overlay'
import { Chip, ChoiceGroup, Field, Stepper } from '../components/ui'
import { advisors } from '../data'
import { useStore } from '../store'

const fromCities = ['Delhi', 'Chandigarh', 'Gurugram', 'Noida'] as const
const destinations = ['Shimla', 'Manali', 'Kasauli', 'Haridwar', 'Vaishno Devi'] as const
const transports = ['Tempo traveller', 'Volvo bus', 'Train', 'Self-drive'] as const

export default function NewSquad({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const navigate = useNavigate()
  const { actions } = useStore()
  const [name, setName] = useState('')
  const [from, setFrom] = useState<(typeof fromCities)[number]>('Delhi')
  const [to, setTo] = useState<(typeof destinations)[number]>('Shimla')
  const [dates, setDates] = useState('')
  const [seats, setSeats] = useState(10)
  const [transport, setTransport] = useState<(typeof transports)[number]>('Tempo traveller')
  const [host, setHost] = useState(advisors[0].id)
  const [price, setPrice] = useState('12,999')
  const [error, setError] = useState('')

  const save = () => {
    if (!name.trim()) { setError('Give the squad a name'); return }
    const hostName = advisors.find((a) => a.id === host)?.name ?? ''
    const perPerson = parseInt(price.replace(/\D/g, ''), 10) || 0
    const sq = actions.addSquad({
      name: name.trim(), from, to, dates: dates.trim() || 'Dates to be set', seats, transport,
      host: hostName || 'Meera Joshi', price: perPerson, value: seats * perPerson, status: 'Filling', travellers: 0,
    })
    toast(`${name.trim()} saved · ${from} → ${to}, ${seats} seats, host ${hostName.split(' ')[0]}`)
    // Navigating to the new squad's page also clears the ?modal param, which closes this overlay.
    navigate(`/squads/${sq.id}`)
  }

  return (
    <Modal
      title="New squad"
      sub="Set up a group trip with seats, a host and a price"
      onClose={onClose}
      footer={<>
        <Chip variant="soft" onClick={onClose}>Cancel</Chip>
        <Chip variant="primary" icon="plus" onClick={save}>Save squad</Chip>
      </>}
    >
      <form className="stack" style={{ gap: 22 }} onSubmit={(e) => { e.preventDefault(); save() }}>
        <Field label="Trip name" hint={error && <span className="ember">{error}</span>}>
          <input className="input" value={name} placeholder="Holi Squad · Shimla" aria-invalid={!!error}
            onChange={(e) => { setName(e.target.value); setError('') }} />
        </Field>

        <Field label="From">
          <ChoiceGroup label="From" options={fromCities} value={from} onChange={setFrom} />
        </Field>

        <Field label="Destination">
          <ChoiceGroup label="Destination" options={destinations} value={to} onChange={setTo} />
        </Field>

        <div className="row wrap top" style={{ gap: 20 }}>
          <Field label="Seats">
            <Stepper value={seats} onChange={setSeats} min={4} max={40} unit="seats" />
          </Field>
          <div className="grow" style={{ minWidth: 220 }}>
            <Field label="Dates">
              <input className="input" value={dates} placeholder="13 – 16 Mar" onChange={(e) => setDates(e.target.value)} />
            </Field>
          </div>
        </div>

        <Field label="Transport">
          <ChoiceGroup label="Transport" options={transports} value={transport} onChange={setTransport} />
        </Field>

        <div className="row wrap top" style={{ gap: 20 }}>
          <div className="grow" style={{ minWidth: 240 }}>
            <Field label="Host">
              <select className="input" value={host} onChange={(e) => setHost(e.target.value)}>
                {advisors.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.city}</option>)}
              </select>
            </Field>
          </div>
          <div style={{ width: 220, maxWidth: '100%' }}>
            <Field label="Price per person" hint="Draft until costed">
              <div style={{ position: 'relative' }}>
                <span aria-hidden="true" style={{ position: 'absolute', left: 20, top: '50%', transform: 'translateY(-50%)' }}>₹</span>
                <input className="input num" value={price} inputMode="numeric" aria-label="Price per person in rupees"
                  onChange={(e) => setPrice(e.target.value.replace(/[^\d,]/g, ''))}
                  style={{ paddingLeft: 36 }} />
              </div>
            </Field>
          </div>
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
