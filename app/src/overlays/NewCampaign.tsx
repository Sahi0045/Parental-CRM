import { useState } from 'react'
import { Modal, isOverlayStep, useToast } from '../components/overlay'
import { Icon, type IconName } from '../components/Icon'
import { Chip, Field, cx } from '../components/ui'
import { useNavigate } from 'react-router-dom'
import { inr } from '../data'
import { useStore } from '../store'

const channels: { name: string; icon: IconName }[] = [
  { name: 'Phone', icon: 'phone' },
  { name: 'WhatsApp', icon: 'message' },
  { name: 'Email', icon: 'mail' },
  { name: 'Instagram', icon: 'camera' },
]

/* Local yyyy-mm-dd. */
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const grid2 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 } as const

export default function NewCampaign({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const navigate = useNavigate()
  const { state, actions } = useStore()
  const squads = state.squads
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [from, setFrom] = useState(() => ymd(new Date()))
  const [to, setTo] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 29); return ymd(d) })
  const [picked, setPicked] = useState<string[]>(['Phone', 'WhatsApp'])
  const [offer, setOffer] = useState('')
  const [calls, setCalls] = useState(0)
  const [messages, setMessages] = useState(0)
  const [error, setError] = useState('')

  const toggle = (c: string) => setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]))
  const days = from && to ? Math.round((new Date(to + 'T00:00:00').getTime() - new Date(from + 'T00:00:00').getTime()) / 86400000) + 1 : 0
  const squad = squads.find((s) => s.id === offer)

  const create = () => {
    if (!name.trim()) return setError('Name the campaign.')
    if (!from || !to || days < 1) return setError('The end date must be after the start date.')
    if (picked.length === 0) return setError('Pick at least one channel.')
    const c = actions.addCampaign({
      name: name.trim(), goal: goal.trim(), from, to, channels: picked,
      offer: offer || undefined, callsPerWeek: calls || undefined, messagesPerWeek: messages || undefined,
    })
    toast(`Campaign “${name.trim()}” created · ${days} days`)
    // Navigating replaces the URL (dropping ?modal=), which closes this overlay and selects the campaign.
    navigate(`/campaigns?c=${encodeURIComponent(c.id)}`, { replace: isOverlayStep() })
  }

  return (
    <Modal
      title="New campaign"
      sub="A short push with one goal, a few channels and weekly targets"
      onClose={onClose}
      footer={<>
        <Chip variant="ghost" onClick={onClose}>Cancel</Chip>
        <Chip variant="primary" icon="plus" onClick={create}>Create campaign</Chip>
      </>}
    >
      <div className="stack md">
        <div style={grid2}>
          <Field label="Name">
            <input className="input" value={name} placeholder="e.g. Valentine’s weekend push" onChange={(e) => { setName(e.target.value); setError('') }} />
          </Field>
          <Field label="Goal">
            <input className="input" value={goal} placeholder="3 groups booked" onChange={(e) => setGoal(e.target.value)} />
          </Field>
        </div>

        <div style={grid2}>
          <Field label="From">
            <input className="input" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setError('') }} />
          </Field>
          <Field label="To" hint={days > 0 ? `${days}-day plan` : undefined}>
            <input className="input" type="date" value={to} min={from} onChange={(e) => { setTo(e.target.value); setError('') }} />
          </Field>
        </div>

        <Field label="Channels">
          <div className="row wrap" style={{ gap: 8 }} role="group" aria-label="Channels">
            {channels.map((c) => {
              const on = picked.includes(c.name)
              return (
                <button key={c.name} type="button" aria-pressed={on} className={cx('chip', on ? 'active' : 'soft')}
                  onClick={() => { toggle(c.name); setError('') }}>
                  <Icon name={on ? 'check' : c.icon} size={18} />{c.name}
                </button>
              )
            })}
          </div>
        </Field>

        <Field label="The offer" hint={squad ? [`${squad.from} → ${squad.to}`, squad.dates, squad.price ? `${inr(squad.price)} per person` : ''].filter(Boolean).join(' · ')
          : squads.length ? undefined : 'Create a squad first to link it as the offer'}>
          <select className="input" value={offer} onChange={(e) => setOffer(e.target.value)}>
            <option value="">No squad</option>
            {squads.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.to}</option>)}
          </select>
        </Field>

        <div style={grid2}>
          <Field label="Calls per week" hint="0 means no target">
            <input className="input num" type="number" min={0} value={calls} onChange={(e) => setCalls(Math.max(0, Number(e.target.value)))} />
          </Field>
          <Field label="Messages per week" hint="0 means no target">
            <input className="input num" type="number" min={0} value={messages} onChange={(e) => setMessages(Math.max(0, Number(e.target.value)))} />
          </Field>
        </div>

        {error && <div className="t-caption ember" role="alert">{error}</div>}
      </div>
    </Modal>
  )
}
