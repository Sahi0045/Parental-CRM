import { useState } from 'react'
import { TopNav } from '../components/Shell'
import { ArrowButton, CardHead, Chip, EmptyState, IconButton, PageHead, Ticks, cx } from '../components/ui'
import { useOverlay } from '../components/overlay'
import type { PostType } from '../data'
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

/* Dates as local yyyy-mm-dd (not UTC, so "today" is the viewer's today). */
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const fromYmd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1) }
/* Monday to Sunday of the week `offset` weeks from this one. */
export function weekOf(offset = 0, base = new Date()) {
  const mon = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7) + offset * 7)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon); d.setDate(mon.getDate() + i)
    return { date: ymd(d), d: d.toLocaleDateString('en-GB', { weekday: 'short' }), n: d.getDate(), month: d.toLocaleDateString('en-GB', { month: 'short' }) }
  })
}
export const weekLabel = (days: { n: number; month: string }[]) => {
  const a = days[0], b = days[days.length - 1]
  return a.month === b.month ? `${a.n}–${b.n} ${b.month}` : `${a.n} ${a.month} – ${b.n} ${b.month}`
}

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
  const [offset, setOffset] = useState(0)
  const rows = accounts.filter((a) => filter === 'both' || a.key === filter)

  const today = ymd(new Date())
  const days = weekOf(offset)
  const range = weekLabel(days)
  const inWeek = state.posts.filter((p) => p.date >= days[0].date && p.date <= days[6].date)
  const visible = inWeek.filter((p) => rows.some((r) => r.key === p.account))
  const reelsWeek = visible.filter((p) => p.type === 'Reel').length
  const summary = !state.loaded ? 'Loading posts'
    : visible.length ? `${visible.length} ${visible.length === 1 ? 'post' : 'posts'} planned · ${reelsWeek} ${reelsWeek === 1 ? 'Reel' : 'Reels'}`
    : 'Nothing planned this week yet'

  // Reels this month (for the accounts shown) against the days in the month.
  const now = new Date()
  const monthKey = today.slice(0, 7)
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const monthName = now.toLocaleDateString('en-GB', { month: 'long' })
  const reelsMonth = state.posts.filter((p) => p.type === 'Reel' && p.date.startsWith(monthKey) && rows.some((r) => r.key === p.account)).length
  const toGo = Math.max(0, daysInMonth - reelsMonth)

  // Themes already used on posts.
  const themes = [...new Set(state.posts.map((p) => p.theme?.trim()).filter((t): t is string => !!t))].sort()

  return (
    <>
      <TopNav />
      <PageHead
        title="Content studio"
        sub={`Two accounts, one plan: daily posts, mostly Reels · week of ${range}`}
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
          <Chip variant="primary" icon="plus" onClick={() => open('plan-post', { date: offset === 0 ? today : days[0].date })}>Plan a post</Chip>
        </>}
      />

      <div className="content-grid">
        <section className="card week-card">
          <CardHead title={offset === 0 ? 'This week' : `Week of ${range}`} sub={summary}
            right={<div className="row" style={{ gap: 6 }}>
              <IconButton icon="back" label="Previous week" size="sm" variant="soft" onClick={() => setOffset((o) => o - 1)} />
              {offset !== 0 && <Chip size="sm" variant="soft" onClick={() => setOffset(0)}>This week</Chip>}
              <IconButton icon="chevron" label="Next week" size="sm" variant="soft" onClick={() => setOffset((o) => o + 1)} />
            </div>} />
          <div className="week-scroll">
            <div className="week-table" role="table" aria-label={`Posts planned, week of ${range}`}>
              <div className="week-row week-head" role="row">
                <span role="columnheader" aria-label="Account" />
                {days.map((w) => (
                  <span key={w.date} role="columnheader" className={cx('day-head', w.date === today && 'today')} aria-current={w.date === today ? 'date' : undefined}>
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
                  {days.map((w) => {
                    const dayPosts = inWeek.filter((p) => p.account === r.key && p.date === w.date)
                    return (
                      <div key={w.date} role="cell" style={dayPosts.length > 1 ? { display: 'flex', flexDirection: 'column', gap: 8 } : undefined}>
                        {dayPosts.map((p) => (
                          <PostCard
                            key={p.id}
                            type={p.type}
                            title={p.title}
                            draft={p.status === 'draft'}
                            label={`${w.d} ${w.n} ${w.month}, ${r.handle}: ${p.type}, ${p.title}${p.status === 'draft' ? ' (draft)' : ''}. Edit post`}
                            onClick={() => open('plan-post', { postId: p.id })}
                          />
                        ))}
                        {dayPosts.length === 0 && (
                          <button type="button" className="day-add" aria-label={`Plan a post for ${r.handle} on ${w.d} ${w.n} ${w.month}`}
                            onClick={() => open('plan-post', { account: r.key, date: w.date })}>+</button>
                        )}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
          {state.loaded && state.posts.length === 0 && (
            <EmptyState compact icon="camera" title="No posts planned yet"
              sub="Plan your first Reel, Carousel or Story and it will show on its day here."
              action={<Chip size="sm" variant="primary" icon="plus" onClick={() => open('plan-post', { date: today })}>Plan a post</Chip>} />
          )}
        </section>

        <aside className="content-side">
          <section className="card">
            <div className="row between top">
              <span className="muted">Reels in {monthName}</span>
              <ArrowButton label="Plan a Reel" onClick={() => open('plan-post', { type: 'Reel', date: today })} />
            </div>
            <div className="reels-count num">{reelsMonth}<span className="muted"> / {daysInMonth}</span></div>
            <Ticks total={daysInMonth} filled={Math.min(reelsMonth, daysInMonth)} height={28} gap={6} />
            <p className="t-caption muted" style={{ margin: '16px 0 0' }}>
              {toGo === 0 ? 'One a day for the whole month. Well planned.' : `One a day keeps you on track. ${toGo} to go.`}
            </p>
          </section>

          <section className="card grow">
            <span className="muted">Content themes</span>
            {themes.length ? (
              <div className="row wrap" style={{ gap: 8, marginTop: 24 }}>
                {themes.map((t) => (
                  <Chip key={t} variant="soft" title={`Plan a post: ${t}`} onClick={() => open('plan-post', { theme: t, date: today })}>{t}</Chip>
                ))}
              </div>
            ) : (
              <p className="t-caption muted" style={{ margin: '16px 0 0' }}>Themes you give your posts will show here, so you can plan more of what works.</p>
            )}
          </section>
        </aside>
      </div>
    </>
  )
}
