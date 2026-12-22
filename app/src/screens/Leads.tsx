import { useMemo, useState, type DragEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Avatar, Chip, IconButton, PageHead, cx } from '../components/ui'
import { useOverlay, useToast } from '../components/overlay'
import { stages, stageColor, inr, stageTotals as designed, leads as seedLeads, type Stage } from '../data'
import { useStore, stageTotal, type StoredLead } from '../store'
import './Leads.css'

/* Filter metadata that data.ts doesn't carry: trip destination and the month the enquiry came in. */
const destination: Record<string, string> = {
  'kavya-iyer': 'Shimla', 'harsh-vardhan': 'Haridwar', 'simran-gill': 'Shimla',
  'ritesh-malhotra': 'Manali', 'aditi-rao': 'Shimla', 'farhan-ali': 'Kasauli',
  'sameer-bhat': 'Manali', 'neha-kapoor': 'Shimla', 'ananya-sharma': 'Shimla',
  'vikram-sethi': 'Vaishno Devi', 'rohit-verma': 'Shimla',
}
const thisMonth = new Set(['kavya-iyer', 'harsh-vardhan', 'simran-gill', 'ritesh-malhotra', 'aditi-rao', 'farhan-ali', 'sameer-bhat', 'neha-kapoor'])

const filters = ['Shimla', 'College', 'This month'] as const
type Filter = (typeof filters)[number]
const sameMonth = (iso: string) => {
  const d = new Date(iso), n = new Date()
  return !isNaN(d.getTime()) && d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth()
}
const matches: Record<Filter, (l: StoredLead) => boolean> = {
  Shimla: (l) => /shimla/i.test(l.destination ?? destination[l.id] ?? ''),
  College: (l) => /college/i.test(l.kind),
  // Seed leads carry the Figma "this month" set; anything added since counts by its created date.
  'This month': (l) => thisMonth.has(l.id) || (!(l.id in destination) && sameMonth(l.createdAt)),
}

const fmtLakh = (n: number) => '₹' + n.toFixed(1).replace(/\.0$/, '') + 'L'

export default function Leads() {
  const { open } = useOverlay()
  const toast = useToast()
  const navigate = useNavigate()
  const { state, actions } = useStore()
  const items = useMemo(() => state.leads.filter((l) => !l.lost), [state.leads])
  const [active, setActive] = useState<Set<Filter>>(new Set())
  const [showFilters, setShowFilters] = useState(true)
  const [selected, setSelected] = useState('kavya-iyer')
  const [dragId, setDragId] = useState<string | null>(null)
  const [overStage, setOverStage] = useState<Stage | null>(null)

  const toggle = (f: Filter) => setActive((prev) => {
    const n = new Set(prev)
    if (n.has(f)) n.delete(f); else n.add(f)
    return n
  })

  const visible = useMemo(
    () => items.filter((l) => [...active].every((f) => matches[f](l))),
    [items, active],
  )
  const filtering = active.size > 0

  // The Figma board shows the full pipeline (more groups than the cards on screen), so the
  // unfiltered totals are the designed figures plus whatever has changed since the sample data:
  // new leads, moves between columns, leads marked lost. With a filter on, totals are the visible cards.
  const seedTotals = useMemo(() => Object.fromEntries(stages.map((s) => [s, stageTotal(seedLeads.map((l) => ({ ...l, createdAt: '' })), s)])) as Record<Stage, { count: number; value: number }>, [])
  const lakh = (v: string) => parseFloat(v.replace(/[^\d.]/g, '')) * 1e5
  const columnTotals = (s: Stage) => {
    const now = stageTotal(filtering ? visible : items, s)
    if (filtering) return now
    return { count: Math.max(0, designed[s].count + now.count - seedTotals[s].count), value: Math.max(0, lakh(designed[s].value) + now.value - seedTotals[s].value) }
  }
  const columnMeta = (s: Stage) => {
    const t = columnTotals(s)
    return { count: t.count, value: fmtLakh(t.value / 1e5) }
  }

  // Headline totals every column: 26 open groups · ₹28.6L in the Figma
  const totalOpen = stages.reduce((a, s) => a + columnTotals(s).count, 0)
  const totalValue = stages.reduce((a, s) => a + columnTotals(s).value, 0) / 1e5

  const move = (id: string, to: Stage) => {
    const lead = items.find((l) => l.id === id)
    if (!lead || lead.stage === to) return
    actions.moveLead(id, to)
    setSelected(id)
    toast(`Moved ${lead.name} to ${to}`)
  }

  const onDragStart = (e: DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id)
    e.dataTransfer.effectAllowed = 'move'
    setDragId(id)
  }
  const onDragEnd = () => { setDragId(null); setOverStage(null) }
  const onDragOver = (e: DragEvent, s: Stage) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (overStage !== s) setOverStage(s)
  }
  const onDrop = (e: DragEvent, s: Stage) => {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/plain') || dragId
    if (id) move(id, s)
    onDragEnd()
  }

  return (
    <>
      <TopNav />
      <PageHead
        title="Leads"
        sub={`${totalOpen} open groups · ${fmtLakh(totalValue)} in the pipeline · drag a card to move it`}
        actions={<>
          <IconButton icon="search" label="Search leads" onClick={() => open('search')} />
          <IconButton icon="sliders" label={showFilters ? 'Hide filters' : 'Show filters'} variant={showFilters ? 'active' : 'default'} onClick={() => setShowFilters((v) => !v)} />
          {showFilters && filters.map((f) => (
            <button key={f} type="button" className={cx('chip', active.has(f) && 'active')} aria-pressed={active.has(f)} onClick={() => toggle(f)}>{f}</button>
          ))}
          <IconButton icon="calendar" label="Calendar" to="/campaigns" />
          <Chip variant="primary" icon="plus" onClick={() => open('new-lead')}>New lead</Chip>
        </>}
      />

      <div className="board" role="list" aria-label="Pipeline">
        {stages.map((s) => {
          const meta = columnMeta(s)
          const cards = visible.filter((l) => l.stage === s)
          return (
            <section
              key={s}
              role="listitem"
              aria-label={`${s}, ${meta.count} leads`}
              className={cx('board-col', overStage === s && dragId && 'over')}
              onDragOver={(e) => onDragOver(e, s)}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverStage(null) }}
              onDrop={(e) => onDrop(e, s)}
            >
              <header className="col-head">
                <span className="col-dot" style={{ background: stageColor[s] }} />
                <span className="t-medium">{s}</span>
                <span className="col-count num">{meta.count}</span>
                <span className="t-caption muted num" style={{ marginLeft: 'auto' }}>{meta.value}</span>
              </header>

              {cards.map((l) => {
                const dark = l.id === selected
                return (
                  <article
                    key={l.id}
                    className={cx('lead-card', dark && 'dark', dragId === l.id && 'dragging')}
                    draggable
                    tabIndex={0}
                    role="link"
                    aria-label={`${l.name}, ${l.kind}, ${l.seats} seats, ${inr(l.value)}. Open lead`}
                    onDragStart={(e) => onDragStart(e, l.id)}
                    onDragEnd={onDragEnd}
                    onClick={() => navigate(`/leads/${l.id}`)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/leads/${l.id}`) } }}
                  >
                    <div className="row" style={{ gap: 10 }}>
                      <Avatar name={l.name} size={40} />
                      <div className="grow">
                        <div className="t-medium ellipsis">{l.name}</div>
                        <div className="t-caption lead-sub ellipsis">{l.kind} · {l.seats} seats</div>
                      </div>
                    </div>
                    <div className="lead-value num">{inr(l.value)}</div>
                    <div className="row between" style={{ gap: 8 }}>
                      <span className={cx('lead-src', dark && 'teal')}>{l.source}</span>
                      <span className="t-caption lead-sub ellipsis">{l.next}</span>
                    </div>
                  </article>
                )
              })}

              {filtering && cards.length === 0 && <p className="t-caption muted col-empty">No leads match these filters</p>}

              <button type="button" className="add-lead" onClick={() => open('new-lead')}>+ Add lead</button>
            </section>
          )
        })}
      </div>
    </>
  )
}
