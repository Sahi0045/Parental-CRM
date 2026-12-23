import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Chip, EmptyState } from '../components/ui'
import { useToast } from '../components/overlay'
import { inr } from '../data'
import { useStore, type StoredSquad } from '../store'
import { useAuth } from '../auth'
import { PhoneShell, copyText, seatsLeft, squadLink, squadsToShare } from './PhoneShell'

/* A first message built from the squad's own details; the advisor can edit it before sharing. */
function messageFor(q: StoredSquad, hosting: boolean) {
  const left = seatsLeft(q)
  const parts = [
    `Heading to ${q.to} (${q.dates}) with a small group of ${q.seats}.`,
    q.price ? `${inr(q.price)} a person.` : '',
    left ? `${left} ${left === 1 ? 'seat' : 'seats'} left.` : 'All seats are taken, you can join the waitlist.',
    hosting ? 'I’m hosting, ask me anything.' : 'Ask me anything.',
  ]
  return parts.filter(Boolean).join(' ')
}

export default function AppShare() {
  const toast = useToast()
  const { state } = useStore()
  const { user } = useAuth()
  const { all } = squadsToShare(state, user?.id)
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [edits, setEdits] = useState<Record<string, string>>({})

  if (all.length === 0) {
    return (
      <PhoneShell>
        <header className="app-head" style={{ alignItems: 'center' }}>
          <h1 className="t-heading">Share a squad</h1>
        </header>
        {state.loaded && (
          <div className="app-card">
            <EmptyState icon="mountain" title="No squads to share yet"
              sub="When you host a squad or the team opens one with seats, it shows here with a link you can send."
              action={user?.role === 'team' ? <Chip variant="primary" icon="plus" to="/squads">Go to squads</Chip> : undefined} />
          </div>
        )}
      </PhoneShell>
    )
  }

  const squad = all.find((q) => q.id === pickedId) ?? all[0]
  const hosting = squad.hostId === user?.id
  const left = seatsLeft(squad)
  const fullLink = squadLink(squad)
  const linkLabel = fullLink.replace(/^https?:\/\//, '')
  const message = edits[squad.id] ?? messageFor(squad, hosting)
  const shareText = `${message.trim()}\n${fullLink}`
  const details = [`${squad.from} → ${squad.to}`, squad.dates, `${squad.seats} travellers`, squad.transport, squad.stay].filter(Boolean).join(' · ')

  const copy = async () => {
    toast((await copyText(fullLink)) ? 'Link copied' : 'Couldn’t copy. Press and hold the link to copy it')
  }
  const whatsapp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer')
  }
  const story = async () => {
    toast((await copyText(shareText)) ? 'Message and link copied. Paste them into your story' : 'Couldn’t copy. Press and hold the link to copy it')
  }
  const more = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: squad.name, text: message.trim(), url: fullLink })
      } catch { /* share sheet dismissed */ }
    } else {
      toast('Sharing isn’t available here. Copy the link instead')
    }
  }

  return (
    <PhoneShell>
      <header className="app-head" style={{ alignItems: 'center' }}>
        <h1 className="t-heading">Share a squad</h1>
      </header>

      {all.length > 1 && (
        <div className="squad-pick" role="tablist" aria-label="Pick a squad">
          {all.map((q) => (
            <button key={q.id} type="button" role="tab" aria-selected={q.id === squad.id}
              className={'chip sm' + (q.id === squad.id ? ' active' : '')} onClick={() => setPickedId(q.id)}>
              {q.name}
            </button>
          ))}
        </div>
      )}

      <section className="share-hero" aria-label={squad.name}>
        <span className="tag">{left ? `${left} ${left === 1 ? 'seat' : 'seats'} left` : 'Full · waitlist open'}</span>
        <h2>{squad.name}</h2>
        <div className="t-caption" style={{ opacity: .9 }}>{details}{hosting ? ' · you’re hosting' : ''}</div>
      </section>

      <div className="link-field">
        <span className="grow ellipsis">{linkLabel}</span>
        <button type="button" className="chip active" onClick={copy} aria-label="Copy link">Copy</button>
      </div>

      <div className="t-caption muted" style={{ marginBottom: -4 }}>Share to</div>
      <div className="share-targets">
        <button type="button" className="share-target" onClick={whatsapp}>
          <span className="disc teal"><Icon name="message" size={24} /></span>WhatsApp
        </button>
        <button type="button" className="share-target" onClick={story}>
          <span className="disc dark"><Icon name="camera" size={24} /></span>Story
        </button>
        <button type="button" className="share-target" onClick={more}>
          <span className="disc"><Icon name="share" size={24} /></span>More
        </button>
      </div>

      <label className="app-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '18px 20px' }}>
        <span className="t-caption muted message-label">Message</span>
        <textarea className="message-box" rows={3} value={message} onChange={(e) => setEdits((m) => ({ ...m, [squad.id]: e.target.value }))} />
      </label>

      <div className="row" style={{ justifyContent: 'center' }}>
        <Link to={`/s/${squad.slug}`} className="chip sm ghost">
          Preview page <Icon name="arrow-up-right" size={16} />
        </Link>
      </div>
    </PhoneShell>
  )
}
