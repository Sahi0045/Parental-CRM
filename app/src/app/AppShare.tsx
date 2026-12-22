import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { IconButton } from '../components/ui'
import { useToast } from '../components/overlay'
import { PhoneShell, copyText } from './PhoneShell'

const linkLabel = 'jetsetterss.com/s/meera-rd'
const fullLink = 'https://' + linkLabel
const defaultMessage = 'Heading to Shimla for Republic Day with a small group of 10. One seat left. I’m hosting, ask me anything!'

export default function AppShare() {
  const toast = useToast()
  const [message, setMessage] = useState(defaultMessage)
  const shareText = `${message.trim()}\n${fullLink}`

  const copy = async () => {
    toast((await copyText(fullLink)) ? 'Link copied' : 'Couldn’t copy. Press and hold the link to copy it')
  }
  const whatsapp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer')
  }
  const more = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Republic Day Squad', text: message.trim(), url: fullLink })
      } catch { /* share sheet dismissed */ }
    } else {
      toast('Sharing isn’t available here. Copy the link instead')
    }
  }

  return (
    <PhoneShell>
      <header className="app-head" style={{ alignItems: 'center' }}>
        <h1 className="t-heading">Share a squad</h1>
        <IconButton icon="file" label="Itinerary PDF" onClick={() => toast('Itinerary PDF ready')} />
      </header>

      <section className="share-hero" aria-label="Republic Day Squad">
        <span className="tag">1 seat left</span>
        <h2>Republic Day Squad</h2>
        <div className="t-caption" style={{ opacity: .9 }}>Shimla · 24–27 Jan · 10 travellers, private tempo traveller, a host</div>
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
        <button type="button" className="share-target" onClick={() => toast('Story image saved for Instagram')}>
          <span className="disc dark"><Icon name="camera" size={24} /></span>Story
        </button>
        <button type="button" className="share-target" onClick={more}>
          <span className="disc"><Icon name="share" size={24} /></span>More
        </button>
      </div>

      <label className="app-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '18px 20px' }}>
        <span className="t-caption muted message-label">Message</span>
        <textarea className="message-box" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
      </label>

      <div className="row" style={{ justifyContent: 'center' }}>
        <Link to="/s/meera-rd" className="chip sm ghost">
          Preview page <Icon name="arrow-up-right" size={16} />
        </Link>
      </div>
    </PhoneShell>
  )
}
