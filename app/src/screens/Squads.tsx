import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Icon } from '../components/Icon'
import { Avatar, Chip, EmptyState, IconButton, Kpi, PageHead, Thumb, cx } from '../components/ui'
import { useOverlay } from '../components/overlay'
import { inr, type SquadStatus } from '../data'
import { parseDates, useStore, type StoredSquad } from '../store'
import './Squads.css'

const statuses: SquadStatus[] = ['Travelling', 'Confirmed', 'Quote sent', 'Filling', 'Enquiring', 'Travelled']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/* Month of a squad's dates ("24 – 27 Jan" → "Jan"), or '' when the dates are not set yet. */
const monthOf = (s: StoredSquad) => parseDates(s.dates)?.month ?? MONTHS.find((m) => new RegExp(`\\b${m}`, 'i').test(s.dates)) ?? ''
const pct = (n: number, total: number) => (total ? `${Math.round((n / total) * 100)}% of groups` : 'No groups yet')
const kpiList = (squads: StoredSquad[]) => {
  const count = (st: SquadStatus) => squads.filter((s) => s.status === st).length
  const enquiring = count('Enquiring'), confirmed = count('Confirmed'), travelled = count('Travelled')
  return [
    { label: 'Total groups', value: String(squads.length), sub: squads.length === 1 ? 'group so far' : 'groups so far', status: '' },
    { label: 'Enquiring', value: String(enquiring), sub: pct(enquiring, squads.length), status: 'Enquiring' },
    { label: 'Confirmed', value: String(confirmed), sub: pct(confirmed, squads.length), status: 'Confirmed' },
    { label: 'Travelled', value: String(travelled), sub: pct(travelled, squads.length), status: 'Travelled' },
  ]
}

function StatusPill({ status }: { status: SquadStatus }) {
  if (status === 'Travelling') return <span className="sq-status filled">{status}</span>
  if (status === 'Confirmed') return <span className="sq-status soft">{status}</span>
  return <span className="sq-status plain">{status}</span>
}

/* Filter chip with a small dropdown menu. */
function FilterMenu({ label, value, options, onChange }: {
  label: string; value: string; options: readonly string[]; onChange: (v: string) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])
  return (
    <div className="sq-menu" ref={ref}>
      <button type="button" className={cx('chip', value && 'active')} aria-haspopup="listbox" aria-expanded={open}
        onClick={() => setOpen((o) => !o)}>
        {value || label}
      </button>
      {open && (
        <ul className="sq-menu-list" role="listbox" aria-label={label}>
          <li>
            <button type="button" role="option" aria-selected={!value} className={cx(!value && 'on')}
              onClick={() => { onChange(''); setOpen(false) }}>Any {label.toLowerCase()}</button>
          </li>
          {options.map((o) => (
            <li key={o}>
              <button type="button" role="option" aria-selected={o === value} className={cx(o === value && 'on')}
                onClick={() => { onChange(o); setOpen(false) }}>
                {o}{o === value && <Icon name="check" size={16} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function Squads() {
  const { open } = useOverlay()
  const { state } = useStore()
  const squads = state.squads
  const hosts = useMemo(() => Array.from(new Set([...state.people.map((p) => p.name), ...squads.map((s) => s.host)].filter(Boolean))).sort(), [state.people, squads])
  const trips = useMemo(() => Array.from(new Set(squads.map((s) => s.to).filter(Boolean))).sort(), [squads])
  const months = useMemo(() => MONTHS.filter((m) => squads.some((s) => monthOf(s) === m)), [squads])
  const kpis = kpiList(squads)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [showSearch, setShowSearch] = useState(!!params.get('q'))
  const [showFilters, setShowFilters] = useState(true)

  const f = {
    q: params.get('q') ?? '',
    trip: params.get('trip') ?? '',
    host: params.get('host') ?? '',
    status: params.get('status') ?? '',
    month: params.get('month') ?? '',
  }
  const set = (key: string, value: string) => setParams((p) => {
    const n = new URLSearchParams(p)
    if (value) n.set(key, value); else n.delete(key)
    return n
  }, { replace: true })
  const clear = () => setParams((p) => {
    const n = new URLSearchParams()
    const m = p.get('modal')
    if (m) n.set('modal', m)
    return n
  }, { replace: true })

  const rows = useMemo(() => squads.filter((s) => {
    if (f.q) {
      const hay = `${s.from} ${s.to} ${s.name} ${s.host} ${s.ref}`.toLowerCase()
      if (!hay.includes(f.q.toLowerCase())) return false
    }
    if (f.trip && s.to !== f.trip) return false
    if (f.host && s.host !== f.host) return false
    if (f.status && s.status !== f.status) return false
    if (f.month && monthOf(s) !== f.month) return false
    return true
  }), [squads, f.q, f.trip, f.host, f.status, f.month])

  const filtered = !!(f.q || f.trip || f.host || f.status || f.month)

  return (
    <>
      <TopNav />
      <PageHead
        title="Squads — this season"
        sub="Every group trip and where it stands, in one place"
        actions={<>
          {showSearch && (
            <input className="input sq-search" type="search" placeholder="Search trips, hosts, refs" aria-label="Search squads"
              autoFocus value={f.q} onChange={(e) => set('q', e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') { set('q', ''); setShowSearch(false) } }} />
          )}
          <IconButton icon="search" label={showSearch ? 'Close search' : 'Search squads'} variant={showSearch ? 'active' : 'default'}
            onClick={() => { if (showSearch) set('q', ''); setShowSearch(!showSearch) }} />
          <IconButton icon="sliders" label={showFilters ? 'Hide filters' : 'Show filters'} variant={showFilters ? 'active' : 'default'}
            onClick={() => setShowFilters(!showFilters)} />
          {showFilters && <>
            <FilterMenu label="Trip" value={f.trip} options={trips} onChange={(v) => set('trip', v)} />
            <FilterMenu label="Host" value={f.host} options={hosts} onChange={(v) => set('host', v)} />
            <FilterMenu label="Status" value={f.status} options={statuses} onChange={(v) => set('status', v)} />
            <FilterMenuIcon value={f.month} months={months} onChange={(v) => set('month', v)} />
          </>}
          <Chip variant="primary" icon="plus" onClick={() => open('new-squad')}>New squad</Chip>
        </>}
      />

      {state.loaded && squads.length > 0 && (
        <div className="sq-kpis">
          {kpis.map((k) => (
            <Kpi key={k.label} label={k.label} value={k.value} sub={k.sub}
              to={k.status ? `/squads?status=${encodeURIComponent(k.status)}` : '/squads'} />
          ))}
        </div>
      )}

      <section className="card sq-table-card">
        {filtered && (
          <div className="row between wrap sq-filter-note">
            <span className="t-caption muted">{rows.length} of {squads.length} groups match</span>
            <Chip size="xs" variant="soft" onClick={clear}>Clear filters</Chip>
          </div>
        )}
        <div className="table-wrap">
          <table className="table sq-table">
            <thead>
              <tr>
                <th>Trip</th>
                <th>Dates</th>
                <th>Travellers</th>
                <th>Status</th>
                <th>Host</th>
                <th style={{ textAlign: 'right' }}>Value</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="clickable" onClick={() => navigate(`/squads/${s.id}`)}>
                  <td>
                    <Link to={`/squads/${s.id}`} className="row sq-trip" onClick={(e) => e.stopPropagation()}>
                      <Thumb size={52} />
                      <span className="grow">
                        <span className="t-medium sq-route">{s.from} <Icon name="arrow-up-right" size={13} strokeWidth={2.2} style={{ transform: 'rotate(45deg)', verticalAlign: '-1px' }} /> {s.to}</span>
                        <span className="t-caption muted ellipsis" style={{ display: 'block' }}>{s.name}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="num">{s.dates}</td>
                  <td className="num">{s.travellers}</td>
                  <td><StatusPill status={s.status} /></td>
                  <td>
                    <span className="row" style={{ gap: 10 }}>
                      {s.host ? <>
                        <Avatar name={s.host} size={36} />
                        <span className="ellipsis">{s.host}</span>
                      </> : <span className="muted">No host yet</span>}
                    </span>
                  </td>
                  <td className="num" style={{ textAlign: 'right' }}>{inr(s.value)}</td>
                </tr>
              ))}
              {rows.length === 0 && squads.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    {state.loaded && (
                      <EmptyState icon="mountain" title="No squads yet"
                        sub="Group trips you create show up here with their travellers, status and value."
                        action={<Chip variant="primary" icon="plus" onClick={() => open('new-squad')}>New squad</Chip>} />
                    )}
                  </td>
                </tr>
              )}
              {rows.length === 0 && squads.length > 0 && (
                <tr>
                  <td colSpan={6} className="sq-empty">
                    <div className="t-title">No squads match</div>
                    <p className="muted">Try another host or status, or clear the filters.</p>
                    <Chip variant="soft" onClick={clear}>Clear filters</Chip>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

/* Calendar icon button with a month picker. */
function FilterMenuIcon({ value, months, onChange }: { value: string; months: string[]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])
  return (
    <div className="sq-menu" ref={ref}>
      <button type="button" className={cx('icon-btn', value && 'active')} aria-haspopup="listbox" aria-expanded={open}
        aria-label={value ? `Month: ${value}` : 'Filter by month'} title={value ? `Month: ${value}` : 'Filter by month'}
        onClick={() => setOpen((o) => !o)}>
        <Icon name="calendar" />
      </button>
      {open && (
        <ul className="sq-menu-list right" role="listbox" aria-label="Month">
          <li><button type="button" role="option" aria-selected={!value} className={cx(!value && 'on')}
            onClick={() => { onChange(''); setOpen(false) }}>Whole season</button></li>
          {months.map((m) => (
            <li key={m}>
              <button type="button" role="option" aria-selected={m === value} className={cx(m === value && 'on')}
                onClick={() => { onChange(m); setOpen(false) }}>
                {m}{m === value && <Icon name="check" size={16} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
