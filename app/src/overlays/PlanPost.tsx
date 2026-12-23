import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Modal, useToast } from '../components/overlay'
import { Chip, ChoiceGroup, Field, cx } from '../components/ui'
import type { PostType } from '../data'
import { useStore } from '../store'
import { PostCard, fromYmd, weekOf, weekLabel, ymd } from '../screens/Content'
import './PlanPost.css'

const accountOptions = ['@jetsetterss', '@jetsetterss.advisors'] as const
type AccountLabel = (typeof accountOptions)[number]
const formats = ['Reel', 'Carousel', 'Story'] as const
/* Theme ideas to start from; themes already used on posts are added to these. */
const themeIdeas = ['Hills in winter', 'Meet the host', 'Price breakdowns', 'Advisor wins']
const MAX_CAPTION = 2200

// Content screen passes these to prefill the form; they are removed again on close.
const PREFILL_KEYS = ['account', 'date', 'type', 'title', 'theme', 'postId']
const isYmd = (s: string | null | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s)

// Closes itself (rather than via onClose) so the prefill params leave the URL too.
export default function PlanPost(_props: { onClose: () => void }) {
  const [params, setParams] = useSearchParams()
  const toast = useToast()
  const { state, actions } = useStore()
  const squads = state.squads

  // Editing an existing post: its saved values win over the URL prefill.
  const postId = params.get('postId')
  const existing = postId ? state.posts.find((p) => p.id === postId) : undefined

  const initDate = existing?.date ?? params.get('date')
  const initType = (existing?.type ?? params.get('type')) as PostType | null
  const initTheme = existing?.theme ?? params.get('theme')
  const initAccount = existing?.account ?? params.get('account')

  const [account, setAccount] = useState<AccountLabel>(initAccount === 'advisors' ? '@jetsetterss.advisors' : '@jetsetterss')
  const [format, setFormat] = useState<PostType>(initType && (formats as readonly string[]).includes(initType) ? initType : 'Reel')
  const [title, setTitle] = useState(existing?.title ?? params.get('title') ?? '')
  const [date, setDate] = useState<string>(isYmd(initDate) ? initDate : ymd(new Date()))
  const [time, setTime] = useState(existing?.time ?? '18:30')
  const [theme, setTheme] = useState<string | null>(initTheme || null)
  const themes = [...new Set([...themeIdeas, ...state.posts.map((p) => p.theme?.trim() ?? ''), ...(initTheme ? [initTheme] : [])].filter(Boolean))]
  const week = weekOf(0, fromYmd(date))
  const [caption, setCaption] = useState(existing?.caption ?? '')
  const [squad, setSquad] = useState(existing?.squadId ?? '')
  const [error, setError] = useState('')

  const close = () => {
    setParams((p) => {
      const n = new URLSearchParams(p)
      n.delete('modal')
      PREFILL_KEYS.forEach((k) => n.delete(k))
      return n
    })
  }

  const dayLabel = fromYmd(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

  const submit = (draft: boolean) => {
    if (!title.trim()) { setError('Give the post a title.'); return }
    const post = {
      account: account === '@jetsetterss.advisors' ? 'advisors' as const : 'jetsetterss' as const,
      date, type: format, title: title.trim(), time,
      theme: theme ?? undefined, caption: caption || undefined, squadId: squad || undefined,
      status: draft ? 'draft' as const : 'scheduled' as const,
    }
    if (existing) actions.updatePost(existing.id, post)
    else actions.addPost(post)
    toast(draft
      ? `Draft saved: “${title.trim()}”`
      : `${format} scheduled for ${dayLabel}, ${time} on ${account}`)
    close()
  }

  return (
    <Modal
      title="Plan a post"
      sub={`Week of ${weekLabel(week)}`}
      onClose={close}
      wide
      footer={<>
        <Chip variant="ghost" onClick={close}>Cancel</Chip>
        <Chip variant="soft" onClick={() => submit(true)}>Save draft</Chip>
        <Chip variant="primary" icon="calendar" onClick={() => submit(false)}>Schedule post</Chip>
      </>}
    >
      <div className="pp-grid">
        <div className="stack md">
          <Field label="Account">
            <ChoiceGroup options={accountOptions} value={account} onChange={setAccount} size="sm" label="Account" />
          </Field>
          <Field label="Format">
            <ChoiceGroup options={formats} value={format} onChange={setFormat} size="sm" label="Format" />
          </Field>
          <Field label="Title">
            <input className="input" value={title} placeholder="e.g. Snow in the hills"
              aria-invalid={!!error} onChange={(e) => { setTitle(e.target.value); setError('') }} />
          </Field>
          {error && <div className="t-caption ember" role="alert" style={{ marginTop: -6 }}>{error}</div>}

          <div className="pp-when">
            <Field label="Day">
              <div className="stack" style={{ gap: 8 }}>
                <div className="row wrap" style={{ gap: 6 }} role="radiogroup" aria-label="Day">
                  {week.map((w) => (
                    <button key={w.date} type="button" role="radio" aria-checked={date === w.date}
                      className={cx('chip sm pp-day', date === w.date ? 'active' : 'soft')} onClick={() => setDate(w.date)}>
                      {w.d} {w.n}
                    </button>
                  ))}
                </div>
                <input className="input" type="date" aria-label="Date" value={date}
                  onChange={(e) => { if (isYmd(e.target.value)) setDate(e.target.value) }} />
              </div>
            </Field>
            <Field label="Time">
              <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
          </div>

          <Field label="Theme">
            <div className="row wrap" style={{ gap: 8 }} role="radiogroup" aria-label="Theme">
              {themes.map((t) => (
                <button key={t} type="button" role="radio" aria-checked={theme === t}
                  className={cx('chip sm', theme === t ? 'active' : 'soft')} onClick={() => setTheme(theme === t ? null : t)}>
                  {t}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Caption" hint={<span className={cx('num', caption.length > MAX_CAPTION * 0.9 && 'ember')}>{caption.length} / {MAX_CAPTION}</span>}>
            <textarea className="input" value={caption} maxLength={MAX_CAPTION} placeholder="Write the caption. End with one clear ask: DM ‘SHIMLA’ for dates."
              onChange={(e) => setCaption(e.target.value)} />
          </Field>

          <Field label="Link to squad">
            <select className="input" value={squad} onChange={(e) => setSquad(e.target.value)}>
              <option value="">No squad</option>
              {squads.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.dates}</option>)}
            </select>
          </Field>
        </div>

        <aside className="pp-preview" aria-label="Preview">
          <div className="t-caption muted">Preview</div>
          <PostCard type={format} title={title} className="pp-card" />
          <div className="t-caption">
            <div className="t-medium">{account}</div>
            <div className="muted">{dayLabel} · {time}</div>
            {theme && <div className="tag" style={{ marginTop: 8 }}>{theme}</div>}
            {squad && <div className="muted" style={{ marginTop: 8 }}>Links to {squads.find((s) => s.id === squad)?.name}</div>}
          </div>
        </aside>
      </div>
    </Modal>
  )
}
