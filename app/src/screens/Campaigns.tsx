import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Icon } from '../components/Icon'
import { CardHead, Chip, EmptyState, IconButton, Kpi, PageHead, Ticks, cx } from '../components/ui'
import { useOverlay } from '../components/overlay'
import { inr } from '../data'
import { parseDates, useStore, type Campaign, type StoredLead, type StoredSquad } from '../store'
import './Campaigns.css'
import { BroadcastsCard } from './Broadcasts'

const DAY = 86400000
/* yyyy-mm-dd → local midnight. */
const day0 = (s: string) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1) }
const fmtDate = (iso: string) => {
  const d = day0(iso)
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
const short = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const campaignDays = (c: Campaign) => Math.max(1, Math.round((day0(c.to).getTime() - day0(c.from).getTime()) / DAY) + 1)
const span = (from: number, to: number): CSSProperties => ({ left: `${from}%`, width: `${Math.max(0, to - from)}%` })
const clamp = (n: number) => Math.min(100, Math.max(0, n))
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`

/* A lead counts for a channel when its source names that channel (e.g. "WhatsApp", "Advisor · Instagram"). */
const fromChannel = (l: StoredLead, ch: string) => l.source.toLowerCase().includes(ch.toLowerCase())
const isBooked = (l: StoredLead) => !l.lost && (l.stage === 'Deposit paid' || l.stage === 'Travelled')

/* Place a squad's trip dates ("24 – 27 Jan") inside the campaign window, trying the window's years. */
function squadWindow(q: StoredSquad, start: Date, end: Date) {
  const p = parseDates(q.dates)
  if (!p) return null
  const years = [...new Set([start.getFullYear(), end.getFullYear()])]
  for (const y of years) {
    const a = new Date(`${p.start} ${p.month} ${y}`), b = new Date(`${p.end} ${p.month} ${y}`)
    if (isNaN(a.getTime()) || isNaN(b.getTime())) continue
    if (b >= start && a <= end) return { a, b }
  }
  return null
}

export default function Campaigns() {
  const { open } = useOverlay()
  const { state } = useStore()
  const [params, setParams] = useSearchParams()
  const [channel, setChannel] = useState('All channels')

  const campaigns = state.campaigns
  const selected = campaigns.find((c) => c.id === params.get('c')) ?? campaigns[0]
  const select = (id: string) => { setChannel('All channels'); setParams((p) => { const n = new URLSearchParams(p); n.set('c', id); return n }) }

  if (!selected) {
    return (
      <>
        <TopNav />
        <PageHead title="Campaigns" sub="Short pushes with one goal, a few channels and weekly targets"
          actions={<>
            <IconButton icon="calendar" label="Content calendar" to="/content" />
            <Chip variant="primary" icon="plus" onClick={() => open('new-campaign')}>New campaign</Chip>
          </>} />
        {state.loaded && (
          <section className="card">
            <EmptyState icon="megaphone" title="No campaigns yet"
              sub="Create a campaign to see its plan by week, the leads it brings in and the groups it books."
              action={<Chip variant="primary" icon="plus" onClick={() => open('new-campaign')}>New campaign</Chip>} />
          </section>
        )}
        <BroadcastsCard />
      </>
    )
  }

  return (
    <>
      <TopNav />
      <CampaignView key={selected.id} campaign={selected} channel={channel} setChannel={setChannel}
        picker={campaigns.length > 1 && (
          <div className="row wrap" style={{ gap: 8 }} role="radiogroup" aria-label="Campaign">
            {campaigns.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={c.id === selected.id}
                className={cx('chip', c.id === selected.id && 'active')} onClick={() => select(c.id)}>{c.name}</button>
            ))}
          </div>
        )} />
    </>
  )
}

function CampaignView({ campaign: c, channel, setChannel, picker }: { campaign: Campaign; channel: string; setChannel: (c: string) => void; picker?: ReactNode }) {
  const { open } = useOverlay()
  const { state } = useStore()

  const start = day0(c.from), days = campaignDays(c)
  const end = new Date(start.getTime() + days * DAY) // exclusive
  const pct = (d: Date) => clamp(((d.getTime() - start.getTime()) / (days * DAY)) * 100)
  const now = new Date()
  const todayPct = now >= start && now < end ? pct(now) : null
  const daysLeft = Math.max(0, Math.ceil((end.getTime() - Math.max(now.getTime(), start.getTime())) / DAY))
  const nowPct = now < start ? 0 : now >= end ? 100 : pct(now)

  const channels = c.channels.length ? c.channels : []
  const filters = ['All channels', ...channels]
  const shownChannels = channel === 'All channels' ? channels : channels.filter((x) => x === channel)

  // Leads created during the campaign window (and from the chosen channel).
  const inWindow = state.leads.filter((l) => { const t = new Date(l.createdAt); return t >= start && t < end })
  const leads = channel === 'All channels' ? inWindow : inWindow.filter((l) => fromChannel(l, channel))
  const booked = leads.filter(isBooked).length
  const sent = leads.reduce((a, l) => a + l.messages.filter((m) => m.from === 'out' && m.at && new Date(m.at) >= start && new Date(m.at) < end).length, 0)
  const messaged = leads.filter((l) => l.messages.some((m) => m.from === 'out'))
  const replied = messaged.filter((l) => l.messages.some((m) => m.from === 'in')).length
  const goalN = Number(/\d+/.exec(c.goal)?.[0] ?? 0)

  // Weeks across the real date range.
  const weeks = Array.from({ length: Math.ceil(days / 7) }, (_, i) => {
    const a = new Date(start.getTime() + i * 7 * DAY)
    const n = Math.min(7, days - i * 7)
    const b = new Date(a.getTime() + (n - 1) * DAY)
    return { name: `Week ${i + 1}`, dates: a.getMonth() === b.getMonth() ? `${a.getDate()}–${short(b)}` : `${short(a)}–${short(b)}`, n, current: now >= a && now < new Date(b.getTime() + DAY) }
  })
  const currentWeek = weeks.findIndex((w) => w.current)

  const targetFor = (ch: string) =>
    ch === 'Phone' && c.callsPerWeek ? `${c.callsPerWeek} calls a week`
      : ch !== 'Phone' && ch !== 'Instagram' && c.messagesPerWeek ? `${c.messagesPerWeek} messages a week`
      : plural(daysLeft, 'day') + ' to go'
  const reelsIn = state.posts.filter((p) => p.type === 'Reel' && p.date >= c.from && p.date <= c.to).length

  const squads = state.squads
    .filter((q) => q.status !== 'Travelled')
    .map((q) => ({ q, w: squadWindow(q, start, new Date(end.getTime() - DAY)) }))
    .filter((x): x is { q: StoredSquad; w: { a: Date; b: Date } } => !!x.w)
  const offer = c.offer ? state.squads.find((q) => q.id === c.offer) : undefined

  return (
    <>
      <PageHead
        title={c.name}
        sub={`${days}-day plan · ${fmtDate(c.from)} – ${fmtDate(c.to)}${c.goal ? ` · goal: ${c.goal}` : ''}`}
        actions={<>
          {channels.length > 1 && (
            <div className="row wrap" style={{ gap: 8 }} role="radiogroup" aria-label="Channel">
              {filters.map((f) => (
                <button key={f} type="button" role="radio" aria-checked={channel === f}
                  className={cx('chip', channel === f && 'active')} onClick={() => setChannel(f)}>{f}</button>
              ))}
            </div>
          )}
          <IconButton icon="calendar" label="Content calendar" to="/content" />
          <Chip variant="primary" icon="plus" onClick={() => open('new-campaign')}>New campaign</Chip>
        </>}
      />

      {picker}

      <div className="camp-kpis">
        <Kpi label="New leads" value={String(leads.length)} sub={channel === 'All channels' ? 'created during the campaign' : `from ${channel}`} to="/leads" />
        <Kpi label="Messages sent" value={String(sent)}
          sub={c.messagesPerWeek ? `target ${c.messagesPerWeek * weeks.length} over ${plural(weeks.length, 'week')}` : 'to these leads'} to="/leads" />
        <Kpi label="Reply rate" value={messaged.length ? `${Math.round((replied / messaged.length) * 100)}%` : '–'}
          sub={messaged.length ? `${replied} of ${plural(messaged.length, 'lead')} messaged` : 'no messages yet'} to="/leads" />
        <Kpi label="Groups booked" value={goalN ? `${booked} / ${goalN}` : String(booked)} sub={c.goal ? `goal: ${c.goal}` : 'deposit paid or travelled'} to="/squads" />
      </div>

      <div className="camp-grid">
        <section className="card plan-card">
          <CardHead title={`${days}-day plan`}
            sub={currentWeek >= 0 ? `Week ${currentWeek + 1} of ${weeks.length} · today is ${short(now)}` : now < start ? `Starts ${fmtDate(c.from)}` : `Ended ${fmtDate(c.to)}`}
            to="/content" />

          {channels.length === 0 ? (
            <EmptyState compact icon="megaphone" title="No channels picked" sub="This campaign has no channels, so there is nothing to plan by week." />
          ) : (
            <div className="gantt-scroll">
              <div className="gantt" role="table" aria-label={`${days}-day plan by channel`}>
                <div className="g-row g-head" role="row">
                  <span role="columnheader" aria-label="Channel" />
                  <div className="g-track g-weeks" style={{ gridTemplateColumns: weeks.map((w) => `${w.n}fr`).join(' ') }}>
                    {weeks.map((w) => (
                      <div key={w.name} role="columnheader" className={cx('g-week', w.current && 'current')} aria-current={w.current ? 'true' : undefined}>
                        <div className="t-medium">{w.name}</div>
                        <div className="t-caption muted">{w.dates}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="g-body">
                  {shownChannels.map((ch) => {
                    const n = inWindow.filter((l) => fromChannel(l, ch)).length
                    const done = ch === 'Instagram' ? plural(reelsIn, 'Reel') + ' planned' : plural(n, 'lead')
                    return (
                      <div key={ch} className="g-row" role="row">
                        <div role="rowheader">
                          <div className="t-medium">{ch}</div>
                          <div className="t-caption muted">{weeks.length > 1 ? `Weeks 1–${weeks.length}` : 'Week 1'}</div>
                        </div>
                        <div className="g-track" role="cell">
                          {nowPct > 0 && (
                            <div className="g-bar solid" style={span(0, nowPct - (nowPct < 100 ? 0.75 : 0))} title={done}>
                              <span className="ellipsis">{done}</span>
                            </div>
                          )}
                          {nowPct < 100 && (
                            <div className="g-bar hatch" style={span(nowPct + (nowPct > 0 ? 0.75 : 0), 100)} title={targetFor(ch)}>
                              <span className="ellipsis">{nowPct > 0 ? targetFor(ch) : `${done} · ${targetFor(ch)}`}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}

                  <div className="g-row" role="row">
                    <div role="rowheader" className="t-medium">Squad trips</div>
                    <div className="g-track g-deadlines" role="cell">
                      {weeks.slice(1).map((_, i) => <span key={i} className="g-grid" style={{ left: `${((i + 1) * 7 / days) * 100}%` }} />)}
                      {squads.length === 0 && <span className="t-caption muted" style={{ position: 'absolute', top: 12 }}>No squad trips in these dates</span>}
                      {squads.map(({ q, w }) => (
                        <Link key={q.id} to={`/squads/${q.id}`} className="g-bar deadline" title={`${q.dates} · ${q.name}`}
                          style={span(pct(w.a), Math.max(pct(new Date(w.b.getTime() + DAY)), pct(w.a) + 8))}>
                          <span className="ellipsis">{q.dates} · {q.name}</span>
                        </Link>
                      ))}
                    </div>
                  </div>

                  {todayPct !== null && (
                    <div className="g-today-wrap" aria-hidden="true">
                      <span className="g-today" style={{ left: `${todayPct}%` }} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {(c.callsPerWeek || c.messagesPerWeek) ? (
            <div className="inner row plan-note">
              <Icon name="check" className="teal" />
              <span>Weekly targets: {[c.callsPerWeek ? plural(c.callsPerWeek, 'call') : '', c.messagesPerWeek ? plural(c.messagesPerWeek, 'message') : ''].filter(Boolean).join(' and ')}.</span>
            </div>
          ) : null}
        </section>

        <aside className="camp-side">
          <section className="card">
            <CardHead title={offer ? offer.name : 'The offer'} sub="The squad this campaign sells" to={offer ? `/squads/${offer.id}` : '/squads'} />
            {offer ? (
              <>
                {offer.price ? (
                  <>
                    <div className="offer-price num">{inr(offer.price)}</div>
                    <div className="t-caption muted">per person</div>
                  </>
                ) : <div className="t-caption ember" style={{ marginTop: 12 }}>No price set yet</div>}
                <p className="muted" style={{ margin: '14px 0 0' }}>
                  {[`${offer.from} → ${offer.to}`, offer.dates, `${offer.travellers} of ${offer.seats} seats taken`, offer.transport].filter(Boolean).join(' · ')}
                </p>
              </>
            ) : (
              <p className="t-caption muted" style={{ margin: '14px 0 0' }}>No squad linked to this campaign.</p>
            )}
          </section>

          <section className="card dark grow">
            <span className="muted">Groups booked</span>
            <div className="booked num">{booked}{goalN ? <><span> / </span>{goalN}</> : null}</div>
            {goalN > 0 && <Ticks total={36} filled={Math.min(36, Math.round((booked / goalN) * 36))} color="#fff" rest="rgba(255,255,255,.35)" height={22} gap={6} />}
            <p className="t-caption" style={{ margin: '12px 0 0', color: 'rgba(255,255,255,.8)' }}>
              {goalN && booked < goalN
                ? `Book ${plural(goalN - booked, 'more group')} by ${short(day0(c.to))}.`
                : goalN ? 'Goal reached.' : 'Leads from this campaign at deposit paid or travelled.'}
            </p>
          </section>
        </aside>
      </div>
      <BroadcastsCard />
    </>
  )
}
