import { useState } from 'react'
import { TopNav } from '../components/Shell'
import { ArrowButton, CardHead, Chip, IconButton, PageHead, Ticks, cx } from '../components/ui'
import { useOverlay } from '../components/overlay'
import { weekDays, type PostType } from '../data'
import { useStore } from '../store'
import './Content.css'

type Account = 'jetsetterss' | 'advisors'
type Filter = 'both' | Account

const accounts: { key: Account; handle: string; role: string }[] = [
  { key: 'jetsetterss', handle: '@jetsetterss', role: 'Sells trips' },
  { key: 'advisors', handle: '@jetsetterss.advisors', role: 'Recruits advisors' },
]

const filters: { key: Filter; label: string }[] = [
  { key: 'both', label: 'Both accounts' },
  { key: 'jetsetterss', label: '@jetsetterss' },
  { key: 'advisors', label: '@jetsetterss.advisors' },
]

const themes = ['Hills in winter', 'Meet the host', 'Price breakdowns', 'Advisor wins']

const TODAY = 25

/* Post card: gradient teal thumbnail for Reel / Carousel, light hatch-blue for Story. Also used by the Plan a post preview. */
export function PostCard({ type, title, onClick, label, className, draft }: {
  type: PostType; title: string; onClick?: () => void; label?: string; className?: string; draft?: boolean
}) {
  const body = (
    <>
      <span className={cx('post-thumb', type === 'Story' && 'story')}>
        <span className="post-type">{type}</span>
      </span>
      <span className="post-title">
        {draft && <span className="muted" style={{ display: 'block', fontSize: 11, marginBottom: 2 }}>Draft</span>}
        {title || 'Untitled post'}
      </span>
    </>
  )
  if (!onClick) return <div className={cx('post-card', className)}>{body}</div>
  return (
    <button type="button" className={cx('post-card', className)} onClick={onClick} aria-label={label ?? `${type}: ${title}`}>
      {body}
    </button>
  )
}

export default function Content() {
  const { open } = useOverlay()
  const { state } = useStore()
  const [filter, setFilter] = useState<Filter>('both')
  const rows = accounts.filter((a) => filter === 'both' || a.key === filter)

  const inWeek = state.posts.filter((p) => weekDays.some((w) => w.n === p.day))
  const visible = inWeek.filter((p) => rows.some((r) => r.key === p.account))
  const reelsNow = visible.filter((p) => p.type === 'Reel').length
  // The Figma headline for both accounts reads "14 posts planned · 9 Reels" (it counts Reels cross-posted
  // as Stories); keep that and add whatever has been planned since. Single accounts count their own cards.
  const seedReels = 7
  const reels = filter === 'both' ? 9 + Math.max(0, reelsNow - seedReels) : reelsNow
  const summary = `${visible.length} posts planned · ${reels} Reels`

  return (
    <>
      <TopNav />
      <PageHead
        title="Content studio"
        sub="Two accounts, one plan: daily posts, mostly Reels · week of 21–27 Dec"
        actions={<>
          <div className="row wrap" style={{ gap: 8 }} role="radiogroup" aria-label="Account">
            {filters.map((f) => (
              <button key={f.key} type="button" role="radio" aria-checked={filter === f.key}
                className={cx('chip', filter === f.key && 'active')} onClick={() => setFilter(f.key)}>
                {f.label}
              </button>
            ))}
          </div>
          <IconButton icon="calendar" label="30-day plan" to="/campaigns" />
          <Chip variant="primary" icon="plus" onClick={() => open('plan-post')}>Plan a post</Chip>
        </>}
      />

      <div className="content-grid">
        <section className="card week-card">
          <CardHead title="This week" sub={summary} to="/campaigns" />
          <div className="week-scroll">
            <div className="week-table" role="table" aria-label="Posts planned this week">
              <div className="week-row week-head" role="row">
                <span role="columnheader" aria-label="Account" />
                {weekDays.map((w) => (
                  <span key={w.n} role="columnheader" className={cx('day-head', w.n === TODAY && 'today')} aria-current={w.n === TODAY ? 'date' : undefined}>
                    <span className="t-caption muted">{w.d}</span>
                    <span className="day-num num">{w.n}</span>
                  </span>
                ))}
              </div>
              {rows.map((r) => (
                <div key={r.key} className="week-row" role="row">
                  <div className="acct" role="rowheader">
                    <div className="t-medium acct-handle">{r.handle}</div>
                    <div className="t-caption muted">{r.role}</div>
                  </div>
                  {weekDays.map((w) => {
                    const dayPosts = inWeek.filter((p) => p.account === r.key && p.day === w.n)
                    return (
                      <div key={w.n} role="cell" style={dayPosts.length > 1 ? { display: 'flex', flexDirection: 'column', gap: 8 } : undefined}>
                        {dayPosts.map((p) => (
                          <PostCard
                            key={p.id}
                            type={p.type}
                            title={p.title}
                            draft={p.status === 'draft'}
                            label={`${w.d} ${w.n}, ${r.handle}: ${p.type}, ${p.title}${p.status === 'draft' ? ' (draft)' : ''}. Edit post`}
                            onClick={() => open('plan-post', { postId: p.id, account: r.key, day: String(w.n), type: p.type, title: p.title })}
                          />
                        ))}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="content-side">
          <section className="card">
            <div className="row between top">
              <span className="muted">Reels in December</span>
              <ArrowButton label="Plan a Reel" onClick={() => open('plan-post', { type: 'Reel' })} />
            </div>
            <div className="reels-count num">19<span className="muted"> / 31</span></div>
            <Ticks total={31} filled={19} height={28} gap={6} />
            <p className="t-caption muted" style={{ margin: '16px 0 0' }}>One a day keeps you on track. 12 to go.</p>
          </section>

          <section className="card">
            <span className="muted">Best post this week</span>
            <div className="t-display ember num" style={{ margin: '20px 0 14px' }}>6.2K</div>
            <p className="muted" style={{ margin: 0 }}>reach on “Snow on Mall Road”, 14 DMs, 3 squad enquiries</p>
          </section>

          <section className="card grow">
            <span className="muted">Content themes</span>
            <div className="row wrap" style={{ gap: 8, marginTop: 24 }}>
              {themes.map((t) => (
                <Chip key={t} variant="soft" title={`Plan a post: ${t}`} onClick={() => open('plan-post', { theme: t })}>{t}</Chip>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </>
  )
}
