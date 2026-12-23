import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Avatar, CardHead, Chip, EmptyState, HatchBar, IconButton, PageHead, RefStrip, Ticks, cx } from '../components/ui'
import { useToast } from '../components/overlay'
import { useStore, type Traveller } from '../store'
import './TripReview.css'

type Status = 'reviewed' | 'asked' | 'not-asked'
type Review = { id: string; name: string; status: Status; stars?: number; quote?: string; when?: string }

const askedLabel = (iso: string) => {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return 'just now'
  if (Date.now() - d.getTime() < 60 * 60 * 1000) return 'just now'
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

/* A roster traveller's review, straight from the stored fields. */
function fromRoster(t: Traveller): Review {
  if (t.reviewStars) return { id: t.id, name: t.name, status: 'reviewed', stars: t.reviewStars, quote: t.reviewText }
  if (t.reviewAskedAt) return { id: t.id, name: t.name, status: 'asked', when: askedLabel(t.reviewAskedAt) }
  return { id: t.id, name: t.name, status: 'not-asked' }
}

/* Record what a traveller said: pick the stars, paste their words. */
function ReviewForm({ initial, onSave, onCancel }: { initial?: Review; onSave: (stars: number, text: string) => void; onCancel: () => void }) {
  const [stars, setStars] = useState(initial?.stars ?? 0)
  const [text, setText] = useState(initial?.quote ?? '')
  return (
    <form className="tr-form" onSubmit={(e) => { e.preventDefault(); if (stars) onSave(stars, text.trim()) }}>
      <div className="tr-stars tr-star-pick" role="radiogroup" aria-label="Stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
            onClick={() => setStars(n)}>
            <Icon name="star" size={20} className={n <= stars ? 'on' : ''} />
          </button>
        ))}
      </div>
      <textarea className="input" rows={3} placeholder="What they said about the trip (optional)" aria-label="Review text"
        value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row" style={{ gap: 8 }}>
        <Chip size="sm" type="submit" variant="primary" disabled={!stars}>Save review</Chip>
        <Chip size="sm" variant="soft" onClick={onCancel}>Cancel</Chip>
      </div>
    </form>
  )
}

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="tr-stars" role="img" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Icon key={i} name="star" size={size} className={i < Math.round(value) ? 'on' : ''} />
      ))}
    </span>
  )
}

export default function TripReview() {
  const { id = '' } = useParams()
  const toast = useToast()
  const { state, actions } = useStore()
  const squad = state.squads.find((s) => s.id === id)
  const [copied, setCopied] = useState(false)
  const [recording, setRecording] = useState<string | null>(null)

  if (!squad) {
    if (!state.loaded) return <section className="card tr-missing" aria-busy="true"><p className="muted">Loading reviews…</p></section>
    return (
      <section className="card tr-missing">
        <h1 className="t-heading">Squad not found</h1>
        <p className="muted">This squad may have been removed, or the link is wrong.</p>
        <Chip variant="primary" icon="back" to="/squads">Back to squads</Chip>
      </section>
    )
  }

  const reviews: Review[] = squad.roster.map(fromRoster)
  const done = reviews.filter((r) => r.status === 'reviewed')
  const asked = reviews.filter((r) => r.status === 'asked')
  const notAsked = reviews.filter((r) => r.status === 'not-asked')
  const avg = done.length ? done.reduce((a, r) => a + (r.stars ?? 0), 0) / done.length : 0
  const breakdown = [5, 4, 3, 2, 1].map((n) => ({ n, count: done.filter((r) => r.stars === n).length }))
  const best = [...done].filter((r) => r.quote)
    .sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0) || (b.quote?.length ?? 0) - (a.quote?.length ?? 0))[0]
  const reviewLink = `g.page/jetsetterss/review${squad.ref ? `?s=${squad.ref.toLowerCase()}` : ''}`
  const first = (n: string) => n.split(' ')[0]

  const ask = (ids: string[]) => {
    if (!ids.length) { toast(reviews.length ? 'Everyone has been asked already' : 'No travellers on this squad yet'); return }
    actions.askReviews(squad.id, ids)
    const one = reviews.find((r) => r.id === ids[0])
    toast(ids.length === 1 && one ? `Review request sent to ${first(one.name)} on WhatsApp` : `Review request sent to ${ids.length} travellers on WhatsApp`)
  }
  const nudge = (name: string) => toast(`Reminder sent to ${first(name)} on WhatsApp`)
  const save = (r: Review, stars: number, text: string) => {
    actions.saveReview(squad.id, r.id, stars, text)
    setRecording(null)
    toast(`Review from ${first(r.name)} saved`)
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText('https://' + reviewLink) } catch { /* clipboard blocked: still confirm */ }
    setCopied(true)
    toast('Review link copied')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <>
      <RefStrip
        items={[
          { label: 'Squad reference', value: squad.ref || '—' },
          { label: 'Trip', value: `${squad.from} → ${squad.to}` },
          { label: 'Trip dates', value: squad.dates },
        ]}
        person={squad.host ? { name: squad.host, sub: 'Squad host' } : undefined}
      />

      <div className="tr-back">
        <Chip size="sm" variant="ghost" icon="back" to={`/squads/${squad.id}`}>{squad.name}</Chip>
      </div>

      <PageHead
        title="Reviews"
        sub={reviews.length
          ? `${done.length} of ${reviews.length} travellers reviewed · ${asked.length} waiting on WhatsApp · ${notAsked.length} not asked yet`
          : 'Add travellers to the squad, then ask them for a review after the trip'}
        actions={<>
          {best && <Chip icon="camera" to="/content?modal=plan-post">Turn best review into a Reel</Chip>}
          <Chip variant="primary" icon="send" onClick={() => ask(notAsked.map((r) => r.id))}>Send review request on WhatsApp</Chip>
        </>}
      />

      <div className="tr-grid">
        {/* Left: rating */}
        <div className="stack">
          <section className="card">
            <CardHead title="Average rating" sub={done.length ? `From ${done.length} review${done.length > 1 ? 's' : ''}` : 'No reviews yet'} />
            {done.length > 0 ? <>
              <div className="row" style={{ alignItems: 'flex-end', gap: 14, margin: '22px 0 6px' }}>
                <span className="t-display num">{avg.toFixed(1)}</span>
                <span className="muted" style={{ marginBottom: 8 }}>/ 5</span>
              </div>
              <Stars value={avg} size={22} />
              <div className="stack md" style={{ marginTop: 26 }}>
                {breakdown.map((b) => (
                  <div key={b.n} className="tr-break">
                    <span className="num">{b.n}</span>
                    <Icon name="star" size={14} className="tr-star-dim" />
                    <HatchBar value={b.count / done.length} height={16} />
                    <span className="num muted" style={{ textAlign: 'right' }}>{b.count}</span>
                  </div>
                ))}
              </div>
            </> : (
              <p className="t-caption muted" style={{ margin: '14px 0 0' }}>The rating appears once you record the first review.</p>
            )}
          </section>

          <section className="card dark">
            <div className="muted">Review progress</div>
            <div className="t-display-sm num" style={{ margin: '16px 0 18px' }}>{done.length}/{reviews.length}</div>
            <Ticks total={45} filled={Math.round((done.length / Math.max(reviews.length, 1)) * 45)} color="#fff" rest="rgba(255,255,255,.3)" height={22} gap={4} />
            <p className="t-caption muted" style={{ margin: '12px 0 0' }}>Reviews asked within 3 days of getting home come back twice as often.</p>
          </section>
        </div>

        {/* Middle: travellers */}
        <section className="card">
          <CardHead title={`Travellers · ${reviews.length}`} sub="Review status for everyone on the trip" />
          {reviews.length === 0 && (
            <EmptyState icon="users" title="No travellers on this squad yet"
              sub="Everyone on the roster shows up here, with their review once they send it."
              action={<Chip variant="primary" icon="plus" to={`/squads/${squad.id}`}>Add travellers</Chip>} />
          )}
          <ul className="tr-list">
            {reviews.map((r) => (
              <li key={r.id} className="tr-item">
                <Avatar name={r.name} size={44} />
                <div className="grow">
                  <div className="row wrap" style={{ gap: 10 }}>
                    <span className="t-medium">{r.name}</span>
                    {r.status === 'reviewed' && <Stars value={r.stars ?? 0} size={14} />}
                  </div>
                  {r.status === 'reviewed' && r.quote && <p className="tr-quote">“{r.quote}”</p>}
                  {r.status === 'asked' && <div className="t-caption muted">Asked on WhatsApp · {r.when}</div>}
                  {r.status === 'not-asked' && <div className="t-caption muted">Not asked yet</div>}
                  {recording === r.id ? (
                    <ReviewForm initial={r} onSave={(st, tx) => save(r, st, tx)} onCancel={() => setRecording(null)} />
                  ) : (
                    <button type="button" className="t-caption tr-record" onClick={() => setRecording(r.id)}>
                      {r.status === 'reviewed' ? 'Edit review' : 'Record their review'}
                    </button>
                  )}
                </div>
                <div className="tr-action">
                  {r.status === 'reviewed' && <span className="tag teal">Reviewed</span>}
                  {r.status === 'asked' && (
                    <>
                      <span className="tag">Asked on WhatsApp</span>
                      <IconButton icon="bell" label={`Remind ${r.name}`} variant="soft" size="sm" onClick={() => nudge(r.name)} />
                    </>
                  )}
                  {r.status === 'not-asked' && (
                    <>
                      <span className="tag ember">Not asked yet</span>
                      <IconButton icon="send" label={`Ask ${r.name} for a review`} variant="primary" size="sm" onClick={() => ask([r.id])} />
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Right: link, best review */}
        <div className="stack">
          <section className="card">
            <CardHead title="Review link" sub="Google and Instagram, one tap each" />
            <div className="tr-link">
              <Icon name="link" size={18} />
              <span className="ellipsis grow">{reviewLink}</span>
              <button type="button" className={cx('chip sm', copied ? 'primary' : 'active')} onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
            </div>
            <div className="stack sm" style={{ marginTop: 14 }}>
              <a className="tr-platform" href="https://www.google.com/maps/search/jetsetterss" target="_blank" rel="noreferrer">
                <span className="icon-btn soft sm" style={{ pointerEvents: 'none' }}><Icon name="star" size={16} /></span>
                <span className="grow"><span className="t-medium" style={{ display: 'block' }}>Google reviews</span><span className="t-caption muted">Ask happy travellers to leave one</span></span>
                <Icon name="arrow-up-right" size={18} />
              </a>
              <a className="tr-platform" href="https://www.instagram.com/jetsetterss" target="_blank" rel="noreferrer">
                <span className="icon-btn soft sm" style={{ pointerEvents: 'none' }}><Icon name="camera" size={16} /></span>
                <span className="grow"><span className="t-medium" style={{ display: 'block' }}>Instagram</span><span className="t-caption muted">Ask for a story tag @jetsetterss</span></span>
                <Icon name="arrow-up-right" size={18} />
              </a>
            </div>
          </section>

          <section className="card">
            <div className="row between top">
              <span className="muted">Best review</span>
              {best && <Stars value={best.stars ?? 5} size={14} />}
            </div>
            {best ? <>
              <p className="tr-best">“{best.quote}”</p>
              <div className="t-caption muted" style={{ marginBottom: 16 }}>{best.name}</div>
              <Chip variant="soft" icon="camera" block to="/content?modal=plan-post">Turn into a Reel</Chip>
            </> : (
              <p className="t-caption muted" style={{ margin: '12px 0 0' }}>The best quote from your travellers shows here, ready to turn into a Reel.</p>
            )}
          </section>
        </div>
      </div>
    </>
  )
}
