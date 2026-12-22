import { useMemo, useState, type DragEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Avatar, Chip, IconButton, PageHead, cx } from '../components/ui'
import { useOverlay, useToast } from '../components/overlay'
import { leads as seedLeads, stages, stageColor, stageTotals, inr, type Lead, type Stage } from '../data'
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
const matches: Record<Filter, (l: Lead) => boolean> = {
  Shimla: (l) => destination[l.id] === 'Shimla',
  College: (l) => /college/i.test(l.kind),
  'This month': (l) => thisMonth.has(l.id),
}

// Base pipeline value per stage (in lakh), from the Figma totals.
const baseLakh = (s: Stage) => parseFloat(stageTotals[s].value.replace(/[₹L]/g, ''))
const fmtLakh = (n: number) => '₹' + n.toFixed(1).replace(/\.0$/, '') + 'L'

export default function Leads() {
  const { open } = useOverlay()
  const toast = useToast()
  const navigate = useNavigate()
  const [items, setItems] = useState<Lead[]>(seedLeads)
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

  // Column count and value: Figma totals, adjusted by cards moved in or out of the column.
  const columnMeta = (s: Stage) => {
    const now = items.filter((l) => l.stage === s)
    if (filtering) {
      const shown = visible.filter((l) => l.stage === s)
      return { count: shown.length, value: fmtLakh(shown.reduce((a, l) => a + l.value, 0) / 1e5) }
    }
    const seed = seedLeads.filter((l) => l.stage === s)
    const dCount = now.length - seed.length
    const dValue = (now.reduce((a, l) => a + l.value, 0) - seed.reduce((a, l) => a + l.value, 0)) / 1e5
    return { count: stageTotals[s].count + dCount, value: fmtLakh(Math.max(0, baseLakh(s) + dValue)) }
  }

  const totalOpen = stages.reduce((a, s) => a + columnMeta(s).count, 0)
  const totalValue = stages.reduce((a, s) => a + parseFloat(columnMeta(s).value.replace(/[₹L]/g, '')), 0)

  const move = (id: string, to: Stage) => {
    const lead = items.find((l) => l.id === id)
    if (!lead || lead.stage === to) return
    setItems((prev) => {
      const rest = prev.filter((l) => l.id !== id)
      return [...rest, { ...lead, stage: to }]
    })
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
