import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Avatar, CardHead, Chip, HatchBar, IconButton, PageHead, RefStrip, Ticks, cx } from '../components/ui'
import { useToast } from '../components/overlay'
import { useStore, type Traveller } from '../store'
import './TripReview.css'

type Status = 'reviewed' | 'asked' | 'not-asked'
type Review = { name: string; status: Status; stars?: number; quote?: string; again?: boolean; when?: string }

/* Sample reviews for the Republic Day Squad. */
const rdReviews: Record<string, Omit<Review, 'name'>> = {
  'Ananya Sharma': { status: 'reviewed', stars: 5, again: true, when: '29 Jan', quote: 'Meera made it feel like a trip with old friends. The tempo was spotless and the 3 am chai stop in Chandigarh was perfect.' },
  'Kunal Mehta': { status: 'reviewed', stars: 5, again: true, when: '29 Jan', quote: 'Snow on Mall Road on the first morning. Zero planning on our side.' },
  'Riya Sood': { status: 'reviewed', stars: 4, again: true, when: '30 Jan', quote: 'Lovely hotel, rooms were warm. Would have liked one more free afternoon.' },
  'Dev Verma': { status: 'reviewed', stars: 5, again: true, when: '30 Jan', quote: 'Pinjore Gardens on the way back was a great surprise.' },
  'Nisha Pant': { status: 'reviewed', stars: 5, again: true, when: '31 Jan', quote: 'Felt safe the whole time, Meera knew everyone in Shimla.' },
  'Sahil Kohli': { status: 'reviewed', stars: 4, again: true, when: '1 Feb', quote: 'Great value for ₹12,999. The overnight drive was long but comfy.' },
  'Tara Joshi': { status: 'asked', when: 'Asked 30 Jan' },
  'Yash Bansal': { status: 'asked', when: 'Asked 30 Jan' },
  'Mehak Gupta': { status: 'not-asked' },
}
const pool = ['Aarav Singh', 'Ishita Rao', 'Kabir Malhotra', 'Pooja Nair', 'Rahul Bhatia', 'Sneha Kulkarni', 'Vivek Chauhan', 'Zoya Khan', 'Manav Arora', 'Diya Sethi', 'Arnav Gupta', 'Kritika Jain', 'Rohan Das', 'Tanya Bose']

const askedLabel = (iso: string) => {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return 'Asked just now'
  if (Date.now() - d.getTime() < 60 * 60 * 1000) return 'Asked just now'
  return `Asked ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
}

/* A roster traveller's review: sample stars/quotes stay local; "asked" comes from the store. */
function fromRoster(t: Traveller, isRD: boolean): Review {
  const sample = isRD ? rdReviews[t.name] : undefined
  if (sample?.status === 'reviewed') return { name: t.name, ...sample }
  if (t.reviewAskedAt) return { name: t.name, status: 'asked', when: askedLabel(t.reviewAskedAt) }
  if (sample) return { name: t.name, ...sample }
  return { name: t.name, status: 'not-asked' }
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
  const { id = 'republic-day-squad' } = useParams()
  const toast = useToast()
  const { state, actions } = useStore()
  const squad = state.squads.find((s) => s.id === id)
  const isRD = id === 'republic-day-squad'
  const roster = squad?.roster

  // Squads without a stored roster keep sample travellers, held locally.
  const [sampleReviews, setSampleReviews] = useState<Review[]>(() =>
    pool.slice(0, squad?.travellers ?? 0).map((name, i) => (i < 3
      ? { name, status: 'reviewed' as const, stars: i === 1 ? 4 : 5, again: true, when: 'Last week', quote: 'Smooth trip, great host, would book again.' }
      : { name, status: 'not-asked' as const })))
  const reviews: Review[] = roster ? roster.map((t) => fromRoster(t, isRD)) : sampleReviews
  const [copied, setCopied] = useState(false)

  if (!squad) {
    return (
      <section className="card tr-missing">
        <h1 className="t-heading">Squad not found</h1>
        <p className="muted">We couldn't find reviews for “{id}”.</p>
        <Chip variant="primary" icon="back" to="/squads">Back to squads</Chip>
      </section>
    )
  }

  const done = reviews.filter((r) => r.status === 'reviewed')
  const asked = reviews.filter((r) => r.status === 'asked')
  const notAsked = reviews.filter((r) => r.status === 'not-asked')
  const avg = done.length ? done.reduce((a, r) => a + (r.stars ?? 0), 0) / done.length : 0
  const again = done.filter((r) => r.again).length
  const breakdown = [5, 4, 3, 2, 1].map((n) => ({ n, count: done.filter((r) => r.stars === n).length }))
  const best = [...done].sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0) || (b.quote?.length ?? 0) - (a.quote?.length ?? 0))[0]
  const reviewLink = `g.page/jetsetterss/review?s=${squad.ref.toLowerCase()}`
  const first = (n: string) => n.split(' ')[0]

  const ask = (names: string[]) => {
    if (!names.length) { toast(reviews.length ? 'Everyone has been asked already' : 'No travellers on this squad yet'); return }
    if (roster) actions.askReviews(squad.id, names)
    else setSampleReviews((rs) => rs.map((r) => (names.includes(r.name) && r.status === 'not-asked' ? { ...r, status: 'asked', when: 'Asked just now' } : r)))
    toast(names.length === 1 ? `Review request sent to ${first(names[0])} on WhatsApp` : `Review request sent to ${names.length} travellers on WhatsApp`)
  }
  const nudge = (name: string) => toast(`Reminder sent to ${first(name)} on WhatsApp`)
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
          { label: 'Squad reference', value: squad.ref },
          { label: 'Trip', value: `${squad.from} → ${squad.to}` },
          { label: 'Trip dates', value: squad.dates },
        ]}
        person={{ name: squad.host, sub: 'Squad host' }}
      />

      <div className="tr-back">
        <Chip size="sm" variant="ghost" icon="back" to={`/squads/${squad.id}`}>{squad.name}</Chip>
      </div>

      <PageHead
        title="Reviews"
        sub={`${done.length} of ${reviews.length} travellers reviewed · ${asked.length} waiting on WhatsApp · ${notAsked.length} not asked yet`}
        actions={<>
          <Chip icon="camera" to="/content?modal=plan-post">Turn best review into a Reel</Chip>
          <Chip variant="primary" icon="send" onClick={() => ask(notAsked.map((r) => r.name))}>Send review request on WhatsApp</Chip>
        </>}
      />

      <div className="tr-grid">
        {/* Left: rating */}
        <div className="stack">
          <section className="card">
            <CardHead title="Average rating" sub={`From ${done.length} reviews`} />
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
                  <HatchBar value={done.length ? b.count / done.length : 0} height={16} />
                  <span className="num muted" style={{ textAlign: 'right' }}>{b.count}</span>
                </div>
              ))}
            </div>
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
          <ul className="tr-list">
            {reviews.map((r) => (
              <li key={r.name} className="tr-item">
                <Avatar name={r.name} size={44} />
                <div className="grow">
                  <div className="row wrap" style={{ gap: 10 }}>
                    <span className="t-medium">{r.name}</span>
                    {r.status === 'reviewed' && <Stars value={r.stars ?? 0} size={14} />}
                    {r.status === 'reviewed' && <span className="t-caption muted">{r.when}</span>}
                  </div>
                  {r.status === 'reviewed' && r.quote && <p className="tr-quote">“{r.quote}”</p>}
                  {r.status === 'asked' && <div className="t-caption muted">Asked on WhatsApp · {r.when?.replace('Asked ', '')}</div>}
                  {r.status === 'not-asked' && <div className="t-caption muted">Not asked yet</div>}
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
                      <IconButton icon="send" label={`Ask ${r.name} for a review`} variant="primary" size="sm" onClick={() => ask([r.name])} />
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Right: link, reel, repeat */}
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
                <span className="grow"><span className="t-medium" style={{ display: 'block' }}>Google reviews</span><span className="t-caption muted">4.8 · 212 reviews</span></span>
                <Icon name="arrow-up-right" size={18} />
              </a>
              <a className="tr-platform" href="https://www.instagram.com/jetsetterss" target="_blank" rel="noreferrer">
                <span className="icon-btn soft sm" style={{ pointerEvents: 'none' }}><Icon name="camera" size={16} /></span>
                <span className="grow"><span className="t-medium" style={{ display: 'block' }}>Instagram</span><span className="t-caption muted">Ask for a story tag @jetsetterss</span></span>
                <Icon name="arrow-up-right" size={18} />
              </a>
            </div>
          </section>

          {best && (
            <section className="card">
              <div className="row between top">
                <span className="muted">Best review</span>
                <Stars value={best.stars ?? 5} size={14} />
              </div>
              <p className="tr-best">“{best.quote}”</p>
              <div className="t-caption muted" style={{ marginBottom: 16 }}>{best.name}</div>
              <Chip variant="soft" icon="camera" block to="/content?modal=plan-post">Turn into a Reel</Chip>
            </section>
          )}

          <section className="card teal grow tr-repeat">
            <span className="muted">Repeat trip</span>
            <div className="t-display-sm num" style={{ margin: '16px 0 12px' }}>{again}</div>
            <p style={{ margin: 0, color: 'rgba(255,255,255,.88)' }}>
              {again} traveller{again === 1 ? '' : 's'} said they'd come again: offer the Valentine's Squad, 13–16 Feb.
            </p>
            <div style={{ marginTop: 'auto', paddingTop: 20 }}>
              <button type="button" className="chip block tr-offer" onClick={() => toast(`Valentine's Squad offer sent to ${again} travellers`)}>
                Send the offer on WhatsApp
              </button>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
