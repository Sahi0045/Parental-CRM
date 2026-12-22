import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Icon } from '../components/Icon'
import { CardHead, Chip, IconButton, Kpi, PageHead, Ticks, cx } from '../components/ui'
import { useOverlay } from '../components/overlay'
import './Campaigns.css'

type Channel = 'Phone' | 'WhatsApp' | 'Email' | 'Instagram'
const channelFilters = ['All channels', 'Phone', 'WhatsApp', 'Email', 'Instagram'] as const
type ChannelFilter = (typeof channelFilters)[number]

/* The plan runs 8 Dec – 4 Jan: 28 days, so 1 day = 1/28 of the track. Positions are % of the track width. */
const TODAY_PCT = (12.5 / 28) * 100 // 20 Dec, midday

const weeks = [
  { name: 'Week 1', dates: '8–14 Dec' },
  { name: 'Week 2', dates: '15–21 Dec', current: true },
  { name: 'Week 3', dates: '22–28 Dec' },
  { name: 'Week 4', dates: '29 Dec–4 Jan' },
]

type Seg = { from: number; to: number; label: string; kind: 'solid' | 'hatch' | 'dashed'; title?: string }
type PlanRow = { name: string; sub: string; channels: Channel[]; segs: Seg[] }

const plan: PlanRow[] = [
  { name: 'Phone calls', sub: 'Weeks 1–4', channels: ['Phone'], segs: [
    { from: 0, to: 69, label: '142 calls', kind: 'solid', title: '142 calls made so far' },
    { from: 70.5, to: 100, label: '158 to go', kind: 'hatch', title: '158 calls to go, goal 300 by 6 Jan' },
  ] },
  { name: 'WhatsApp', sub: 'Weeks 1–4', channels: ['WhatsApp'], segs: [
    { from: 0, to: 69, label: '210 sent · 38% replied', kind: 'solid' },
    { from: 70.5, to: 100, label: 'Follow-ups', kind: 'hatch' },
  ] },
  { name: 'Instagram Reels', sub: 'Daily', channels: ['Instagram'], segs: [
    { from: 0, to: 69, label: '19 Reels', kind: 'solid' },
    { from: 70.5, to: 100, label: '12 to go', kind: 'hatch' },
  ] },
  { name: 'Cold email', sub: 'From week 3', channels: ['Email'], segs: [
    { from: 0, to: 49.5, label: 'Inbox warming', kind: 'dashed', title: 'New mailbox warming until 22 Dec' },
    { from: 50.5, to: 100, label: 'Email to colleges & offices', kind: 'hatch' },
  ] },
  { name: 'Advisor recruiting', sub: 'Weeks 2–4', channels: ['WhatsApp', 'Instagram'], segs: [
    { from: 25.5, to: 69, label: '17 joined', kind: 'solid' },
    { from: 70.5, to: 100, label: 'Goal 25', kind: 'hatch' },
  ] },
]

const deadlines = [
  { from: 55.5, to: 77, label: '28 Dec · New Year Squad', to_: '/squads/new-year-squad' },
  { from: 79.5, to: 100, label: 'Fill Republic Day', to_: '/squads/republic-day-squad' },
]

const prices = [
  { name: 'Overnight Volvo trips', range: '₹5–10K', from: 5, to: 10, tone: 'grey' },
  { name: 'Shimla Squad (ours)', range: '₹12–13.5K', from: 12, to: 13.5, tone: 'teal' },
  { name: 'SOTC, Thrillophilia, Thomas Cook', range: '₹15–22K', from: 15, to: 22, tone: 'ink' },
] as const
const SCALE = 25

const span = (from: number, to: number): CSSProperties => ({ left: `${from}%`, width: `${to - from}%` })

export default function Campaigns() {
  const { open } = useOverlay()
  const [channel, setChannel] = useState<ChannelFilter>('All channels')
  const rows = plan.filter((r) => channel === 'All channels' || r.channels.includes(channel))

  return (
    <>
      <TopNav />
      <PageHead
        title="Republic Day push"
        sub="30-day plan · 8 Dec – 6 Jan · goal: 3 groups booked for Republic Day and later dates"
        actions={<>
          <div className="row wrap" style={{ gap: 8 }} role="radiogroup" aria-label="Channel">
            {channelFilters.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={channel === c}
                className={cx('chip', channel === c && 'active')} onClick={() => setChannel(c)}>{c}</button>
            ))}
          </div>
          <IconButton icon="calendar" label="Content calendar" to="/content" />
          <Chip variant="primary" icon="plus" onClick={() => open('new-campaign')}>New campaign</Chip>
        </>}
      />

      <div className="camp-kpis">
        <Kpi label="Calls made" value="142" sub="goal 300 by 6 Jan" to="/leads" />
        <Kpi label="WhatsApp reply rate" value="38%" sub="of 210 messages sent" to="/leads" />
        <Kpi label="Cold email" value="Week 3" tone="ember" sub="inbox warming until 22 Dec" to="/settings" />
        <Kpi label="Groups booked" value="1 / 3" sub="for Republic Day and later" to="/squads" />
      </div>

      <div className="camp-grid">
        <section className="card plan-card">
          <CardHead title="30-day plan" sub="Week 2 of 4 · today is 20 Dec" to="/content" />

          <div className="gantt-scroll">
            <div className="gantt" role="table" aria-label="30-day plan by channel">
              <div className="g-row g-head" role="row">
                <span role="columnheader" aria-label="Channel" />
                <div className="g-track g-weeks">
                  {weeks.map((w) => (
                    <div key={w.name} role="columnheader" className={cx('g-week', w.current && 'current')} aria-current={w.current ? 'true' : undefined}>
                      <div className="t-medium">{w.name}</div>
                      <div className="t-caption muted">{w.dates}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="g-body">
                {rows.map((r) => (
                  <div key={r.name} className="g-row" role="row">
                    <div role="rowheader">
                      <div className="t-medium">{r.name}</div>
                      <div className="t-caption muted">{r.sub}</div>
                    </div>
                    <div className="g-track" role="cell">
                      {r.segs.map((s) => (
                        <div key={s.label} className={cx('g-bar', s.kind)} style={span(s.from, s.to)} title={s.title ?? s.label}>
                          <span className="ellipsis">{s.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {rows.length === 0 && (
                  <div className="g-row"><span /><div className="muted t-caption" style={{ padding: '14px 0' }}>No plan rows for this channel.</div></div>
                )}

                <div className="g-row" role="row">
                  <div role="rowheader" className="t-medium">Squad deadlines</div>
                  <div className="g-track g-deadlines" role="cell">
                    <span className="g-grid" style={{ left: '25%' }} />
                    <span className="g-grid" style={{ left: '50%' }} />
                    <span className="g-grid" style={{ left: '75%' }} />
                    {deadlines.map((d) => (
                      <Link key={d.label} to={d.to_} className="g-bar deadline" style={span(d.from, d.to)}>
                        <span className="ellipsis">{d.label}</span>
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="g-today-wrap" aria-hidden="true">
                  <span className="g-today" style={{ left: `${TODAY_PCT}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="inner row plan-note">
            <Icon name="check" className="teal" />
            <span>Weeks 1–2: phone and WhatsApp while the new mailbox warms up. Week 3: start cold email to colleges and offices.</span>
          </div>
        </section>

        <aside className="camp-side">
          <section className="card">
            <CardHead title="Shimla Squad" sub="The offer this campaign sells" to="/squads" />
            <div className="offer-price num">₹11,999–13,499</div>
            <div className="t-caption ember">per person · draft, cost it before quoting</div>
            <p className="muted" style={{ margin: '14px 0 0' }}>10 travellers · private tempo traveller · named host · organiser travels free</p>
          </section>

          <section className="card">
            <h2 className="t-title">Shimla prices</h2>
            <div className="t-caption muted" style={{ marginTop: 4 }}>Per person, from your research</div>
            <div className="stack md" style={{ marginTop: 18 }}>
              {prices.map((p) => (
                <div key={p.name}>
                  <div className="row between t-caption" style={{ gap: 8 }}>
                    <span className={cx(p.tone === 'teal' && 'teal')}>{p.name}</span>
                    <span className="muted num">{p.range}</span>
                  </div>
                  <div className="price-track" role="img" aria-label={`${p.name}: ${p.range} per person`}>
                    <span className={cx('price-range', p.tone)} style={span((p.from / SCALE) * 100, (p.to / SCALE) * 100)} />
                  </div>
                </div>
              ))}
            </div>
            <div className="price-axis" aria-hidden="true">
              <div className="price-ticks">
                {Array.from({ length: SCALE + 1 }, (_, i) => <span key={i} className={i % 5 === 0 ? 'major' : ''} />)}
              </div>
              <div className="price-labels t-tiny muted">
                {['₹0', '5K', '10K', '15K', '20K', '25K'].map((l) => <span key={l}>{l}</span>)}
              </div>
            </div>
          </section>

          <section className="card dark grow">
            <span className="muted">Groups booked</span>
            <div className="booked num">1<span> / </span>3</div>
            <Ticks total={36} filled={12} color="#fff" rest="rgba(255,255,255,.35)" height={22} gap={6} />
            <p className="t-caption" style={{ margin: '12px 0 0', color: 'rgba(255,255,255,.8)' }}>Book 2 more groups by 6 Jan.</p>
          </section>
        </aside>
      </div>
    </>
  )
}
