import { useMemo, useState, type DragEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Avatar, Chip, IconButton, PageHead, cx } from '../components/ui'
import { useOverlay, useToast } from '../components/overlay'
import { stages, stageColor, inr, lakh, type Stage } from '../data'
import { useStore, stageTotal, type StoredLead } from '../store'
import './Leads.css'

const filters = ['Shimla', 'College', 'This month'] as const
type Filter = (typeof filters)[number]
const sameMonth = (iso: string) => {
  const d = new Date(iso), n = new Date()
  return !isNaN(d.getTime()) && d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth()
}
const matches: Record<Filter, (l: StoredLead) => boolean> = {
  Shimla: (l) => /shimla/i.test(l.destination ?? ''),
  College: (l) => /college/i.test(l.kind),
  'This month': (l) => sameMonth(l.createdAt),
}

// n is in lakh (₹1L = 100,000): show rupees under a lakh, ₹x.xL above
const fmtLakh = (n: number) => lakh(n * 1e5)

export default function Leads() {
  const { open } = useOverlay()
  const toast = useToast()
  const navigate = useNavigate()
  const { state, actions } = useStore()
  const items = useMemo(() => state.leads.filter((l) => !l.lost), [state.leads])
  const [active, setActive] = useState<Set<Filter>>(new Set())
  const [showFilters, setShowFilters] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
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

  // Column totals are the leads in each stage (the visible cards when a filter is on)
  const columnTotals = (s: Stage) => stageTotal(filtering ? visible : items, s)
  const columnMeta = (s: Stage) => {
    const t = columnTotals(s)
    return { count: t.count, value: fmtLakh(t.value / 1e5) }
  }

  // Headline: every column added up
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
        sub={!state.loaded ? 'Loading your pipeline' : totalOpen ? `${totalOpen} open ${totalOpen === 1 ? 'group' : 'groups'} · ${fmtLakh(totalValue)} in the pipeline · drag a card to move it` : 'No open leads yet · add your first lead to start the pipeline'}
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
              aria-label={`${s}, ${meta.count} ${meta.count === 1 ? "lead" : "leads"}`}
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

              {cards.length === 0 && state.loaded && <p className="t-caption muted col-empty">{filtering ? 'No leads match these filters' : 'No leads at this stage yet'}</p>}

              <button type="button" className="add-lead" onClick={() => open('new-lead')}>+ Add lead</button>
            </section>
          )
        })}
      </div>
    </>
  )
}
