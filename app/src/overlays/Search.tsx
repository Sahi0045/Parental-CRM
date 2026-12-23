import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isOverlayStep, useOverlay } from '../components/overlay'
import { Icon, type IconName } from '../components/Icon'
import { Avatar, cx } from '../components/ui'
import { useStore, advisorsOf, type State } from '../store'
import './Search.css'

type Item = {
  key: string
  group: 'Actions' | 'Leads' | 'Squads' | 'Advisors' | 'Clients'
  label: string
  sub: string
  icon?: IconName
  person?: boolean
  to?: string
  modal?: string
  haystack: string
}

const actions: Item[] = [
  { key: 'a-lead', group: 'Actions', label: 'New lead', sub: 'Add an enquiry', icon: 'plus', modal: 'new-lead', haystack: 'new lead enquiry add' },
  { key: 'a-squad', group: 'Actions', label: 'New squad', sub: 'Open a group trip', icon: 'mountain', modal: 'new-squad', haystack: 'new squad trip group' },
  { key: 'a-post', group: 'Actions', label: 'Plan a post', sub: 'Content calendar', icon: 'camera', modal: 'plan-post', haystack: 'plan a post content reel instagram' },
]

/* Leads, squads, advisors and clients all come from the saved store. */
const recordsFrom = (state: State): Item[] => [
  ...state.leads.map((l): Item => ({ key: 'l-' + l.id, group: 'Leads', label: l.name, sub: `${l.ref ? l.ref + ' · ' : ''}${l.kind}, ${l.seats} seats · ${l.lost ? 'Lost' : l.stage}`, person: true, to: `/leads/${l.id}`, haystack: [l.name, l.ref, l.city, l.kind, l.phone, l.destination, l.advisor].filter(Boolean).join(' ') })),
  ...state.squads.map((s): Item => ({ key: 's-' + s.id, group: 'Squads', label: s.name, sub: `${s.ref ? s.ref + ' · ' : ''}${s.from} → ${s.to} · ${s.dates}`, icon: 'mountain', to: `/squads/${s.id}`, haystack: [s.name, s.ref, s.from, s.to, s.host].join(' ') })),
  ...advisorsOf(state).map((a): Item => ({ key: 'v-' + a.id, group: 'Advisors', label: a.name, sub: [a.city, a.niche, 'Advisor'].filter(Boolean).join(' · '), person: true, to: `/advisors/${a.id}`, haystack: [a.name, a.city, a.niche, a.phone, a.email].filter(Boolean).join(' ') })),
  ...state.clients.map((c): Item => ({ key: 'c-' + c.id, group: 'Clients', label: c.name, sub: [c.role, c.city, c.lastTrip].filter(Boolean).join(' · '), person: true, to: '/clients', haystack: [c.name, c.city, c.phone].filter(Boolean).join(' ') })),
]

const groupOrder: Item['group'][] = ['Actions', 'Leads', 'Squads', 'Advisors', 'Clients']

export default function Search({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const { open } = useOverlay()
  const { state } = useStore()
  const records = useMemo(() => recordsFrom(state), [state])
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)

  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return [...actions, ...records.filter((r) => r.group === 'Leads').slice(0, 3)]
    const words = term.split(/\s+/)
    const match = (i: Item) => words.every((w) => i.haystack.toLowerCase().includes(w) || i.label.toLowerCase().includes(w))
    return groupOrder.flatMap((g) => [...actions, ...records].filter((i) => i.group === g && match(i)).slice(0, 5))
  }, [q, records])

  // Escape closes; lock page scroll while open.
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = prev }
  }, [onClose])

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const choose = (i: Item | undefined) => {
    if (!i) return
    if (i.modal) open(i.modal)      // replaces ?modal=search
    else if (i.to) navigate(i.to, { replace: isOverlayStep() })   // a new location drops ?modal, closing the palette
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (results.length ? (a + 1) % results.length : 0)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (results.length ? (a - 1 + results.length) % results.length : 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); choose(results[active]) }
  }

  let idx = -1
  const groups = groupOrder.map((g) => ({ g, items: results.filter((r) => r.group === g) })).filter((x) => x.items.length)

  return (
    <div className="scrim search-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="search-card" role="dialog" aria-modal="true" aria-label="Search">
        <div className="search-bar">
          <Icon name="search" size={24} className="muted" />
          <input
            autoFocus
            className="search-input"
            placeholder="Search leads, squads, advisors, clients"
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(0) }}
            onKeyDown={onKey}
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={results[active] ? `sr-${results[active].key}` : undefined}
            aria-label="Search"
          />
          <kbd className="search-kbd">Esc</kbd>
        </div>

        <div className="search-results" id="search-results" role="listbox" ref={listRef} aria-label="Results">
          {groups.length === 0 && (
            <div className="search-empty">
              <Icon name="search" size={28} className="muted" />
              <div className="t-medium" style={{ marginTop: 10 }}>Nothing matches “{q.trim()}”</div>
              <div className="t-caption muted">Try a name, a phone number, a lead reference or a city.</div>
            </div>
          )}
          {groups.map(({ g, items }) => (
            <div key={g} role="group" aria-label={g}>
              <div className="search-group t-caption muted">{!q.trim() && g === 'Leads' ? 'Recent leads' : g}</div>
              {items.map((i) => {
                idx += 1
                const n = idx
                return (
                  <div key={i.key} id={`sr-${i.key}`} data-index={n} role="option" aria-selected={n === active}
                    className={cx('search-item', n === active && 'active')}
                    onMouseMove={() => n !== active && setActive(n)}
                    onClick={() => choose(i)}>
                    {i.person ? <Avatar name={i.label} size={36} /> : <span className={cx('search-ico', i.group === 'Actions' && 'action')}><Icon name={i.icon ?? 'arrow-up-right'} size={18} /></span>}
                    <span className="grow">
                      <span className="t-medium ellipsis" style={{ display: 'block' }}>{i.label}</span>
                      <span className="t-caption muted ellipsis" style={{ display: 'block' }}>{i.sub}</span>
                    </span>
                    {n === active && <Icon name="chevron" size={18} className="muted" />}
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        <div className="search-foot t-caption muted">
          <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
          <span><kbd>Enter</kbd> open</span>
          <span><kbd>Esc</kbd> close</span>
        </div>
      </div>
    </div>
  )
}
