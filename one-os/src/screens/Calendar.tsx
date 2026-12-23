import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Badge, Card, Chip, Hero, Sheet } from '../components/ui'
import { ws, toneVars, type WsId } from '../data/workspaces'
import { useStore } from '../store'
import { tap } from '../native'
import { supabase, errText } from '../lib/supabase'
import { useLive, invalidate } from '../lib/live'

/* ---------- Data (illustrative) ---------- */
interface Ev { id: string; day: number; start: string; mins: number; title: string; ws: WsId; where: string; people: string[]; note?: string; call?: boolean }
const SEED: Ev[] = [
  { id: 'e1', day: 0, start: '09:00', mins: 30, title: 'Daily brief with ONE AI', ws: 'hq', where: 'Phone', people: [], note: '3 decisions waiting: Aurora terms, commission run, Vimex service.' },
  { id: 'e2', day: 0, start: '10:30', mins: 45, title: 'Board prep with CFO', ws: 'nivixpe', where: 'NivixPe office · Room 2', people: ['Arjun K.', 'Meera S.'], note: 'Bring Q4 burn and runway slides.' },
  { id: 'e3', day: 0, start: '11:30', mins: 60, title: 'Creative review — Monsoon Escapes', ws: 'jetsetterss', where: 'Studio', people: ['Zoya F.', 'Design team'] },
  { id: 'e4', day: 0, start: '14:00', mins: 60, title: 'Aurora diligence call', ws: 'nivixpe', where: 'Google Meet', people: ['Priya M.', 'Counsel'], call: true, note: 'Open points: 1× preference, 8% ESOP top-up.' },
  { id: 'e5', day: 0, start: '16:30', mins: 30, title: 'Fleet ops check-in', ws: 'vimex', where: 'Google Meet', people: ['Imran H.'], call: true },
  { id: 'e6', day: 0, start: '18:30', mins: 60, title: 'Evening run · 8 km', ws: 'personal', where: 'KBR Park', people: [] },
  { id: 'e7', day: 1, start: '09:30', mins: 30, title: 'Fleet ops stand-up', ws: 'vimex', where: 'Google Meet', people: ['Imran H.', 'Dispatch'], call: true },
  { id: 'e8', day: 1, start: '12:00', mins: 60, title: 'Lunch with Vikram (mentor)', ws: 'personal', where: 'Olive Bistro', people: ['Vikram'] },
  { id: 'e9', day: 1, start: '15:30', mins: 45, title: 'Vistara Holidays renewal', ws: 'jetsetterss', where: 'Zoom', people: ['Arvind S.'], call: true },
  { id: 'e10', day: 2, start: '11:00', mins: 60, title: 'Chennai launch review', ws: 'dine', where: 'Dine Space HQ', people: ['Kavya R.'] },
  { id: 'e11', day: 2, start: '17:00', mins: 30, title: 'Investor update draft', ws: 'nivixpe', where: 'Focus time', people: [] },
  { id: 'e12', day: 3, start: '10:00', mins: 90, title: 'Zentech QBR', ws: 'vimex', where: 'Zentech, HITEC City', people: ['Neha G.'] },
  { id: 'e13', day: 3, start: '16:00', mins: 60, title: 'Advisor town hall', ws: 'jetsetterss', where: 'YouTube Live', people: ['214 advisors'] },
  { id: 'e14', day: 4, start: '11:00', mins: 120, title: 'NYE ops war-room', ws: 'dine', where: 'Dine Space HQ', people: ['Kavya R.', 'Support leads'] },
  { id: 'e15', day: 5, start: '07:00', mins: 90, title: 'Long run · 16 km', ws: 'personal', where: 'Gandipet', people: [] },
  { id: 'e16', day: 6, start: '19:00', mins: 120, title: 'Family dinner', ws: 'personal', where: 'Home', people: ['Family'] },
  { id: 'e17', day: 7, start: '10:00', mins: 60, title: 'Weekly HQ review', ws: 'hq', where: 'All leads', people: ['4 business heads'] },
  { id: 'e18', day: 9, start: '14:00', mins: 60, title: 'Q4 board meeting prep', ws: 'nivixpe', where: 'NivixPe office', people: ['Arjun K.'] },
  { id: 'e19', day: -1, start: '15:00', mins: 60, title: 'Coupon leak review', ws: 'jetsetterss', where: 'Google Meet', people: ['Growth team'], call: true },
  { id: 'e20', day: -2, start: '11:00', mins: 45, title: 'Merchant pilot — UrbanKart', ws: 'nivixpe', where: 'Bengaluru', people: ['Sales'] },
]
/* ---------- Live (Supabase) mapping: times are shown in India time ---------- */
const istParts = (iso: string) => { const p = new Date(iso).toLocaleString('en-CA', { timeZone: 'Asia/Kolkata', hour12: false }); const [d, t] = p.split(', '); return { d, t: t.slice(0, 5).replace(/^24/, '00') } }
const todayIst = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
const dayDiff = (a: string, b: string) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 86400000)
type EvRow = { id: string; workspace: WsId; title: string; starts_at: string; minutes: number; location: string; people: string[]; note: string | null; is_call: boolean }
function toEv(r: EvRow): Ev { const { d, t } = istParts(r.starts_at); return { id: r.id, day: dayDiff(d, todayIst()), start: t, mins: r.minutes, title: r.title, ws: r.workspace, where: r.location || 'No location', people: r.people ?? [], note: r.note ?? undefined, call: r.is_call } }
function toStartsAt(day: number, start: string) { const base = new Date(Date.parse(todayIst() + 'T00:00:00Z') + day * 86400000).toISOString().slice(0, 10); return `${base}T${start}:00+05:30` }
function useEvents() {
  const { live } = useStore()
  const q = useLive('events', () => {
    const from = toStartsAt(-21, '00:00'), to = toStartsAt(120, '23:59')
    return supabase.from('events_oneos').select('*').gte('starts_at', from).lte('starts_at', to).order('starts_at')
  }, { tables: ['events_oneos'], enabled: live, realtime: true })
  return { live, rows: (q.rows as EvRow[]).map(toEv), loaded: q.loaded, error: q.error }
}

const FILTERS: (WsId | 'all')[] = ['all', 'nivixpe', 'jetsetterss', 'vimex', 'dine', 'personal', 'hq']

/* ---------- Date helpers ---------- */
const DAY = 86400000
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()
const addDays = (d: Date, n: number) => new Date(startOfDay(d).getTime() + n * DAY + 3600000 * 3) // +3h avoids DST edge cases
const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7))
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const dur = (m: number) => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function Calendar() {
  const today = startOfDay(new Date())
  const { toast } = useStore()
  const [local, setEvents] = useState<Ev[]>(() => { try { const s = sessionStorage.getItem('one.events'); return s ? JSON.parse(s) : SEED } catch { return SEED } })
  const liveEv = useEvents()
  const { canSee } = useStore()
  const events = liveEv.live ? liveEv.rows : local
  const [sel, setSel] = useState(today)
  const [filter, setFilter] = useState<WsId | 'all'>('all')
  const [open, setOpen] = useState<Ev | null>(null)
  const [adding, setAdding] = useState(false)
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t) }, [])
  useEffect(() => { if (!liveEv.live) try { sessionStorage.setItem('one.events', JSON.stringify(local)) } catch { /* ignore */ } }, [local, liveEv.live])
  const removeEv = async (e: Ev) => {
    if (liveEv.live) { const { error } = await supabase.from('events_oneos').delete().eq('id', e.id); if (error) { toast(errText(error)); return } invalidate('events_oneos') }
    else setEvents(es => es.filter(x => x.id !== e.id))
    setOpen(null); toast('Event removed')
  }
  const addEv = async (e: Ev) => {
    if (liveEv.live) {
      const { error } = await supabase.from('events_oneos').insert({ workspace: e.ws, title: e.title, starts_at: toStartsAt(e.day, e.start), minutes: e.mins, location: e.where === 'No location' ? '' : e.where })
      if (error) { toast(errText(error)); return }
      invalidate('events_oneos')
    } else setEvents(es => [...es, e])
    setAdding(false); setSel(addDays(today, e.day)); toast(`Added: ${e.title}`); tap('success')
  }

  const dateOf = (e: Ev) => addDays(today, e.day)
  const visible = events.filter(e => filter === 'all' || e.ws === filter)
  const on = (d: Date) => visible.filter(e => sameDay(dateOf(e), d)).sort((a, b) => toMin(a.start) - toMin(b.start))
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(mondayOf(sel), i)), [sel])
  const dayEvents = on(sel)
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const pick = (d: Date) => { tap(); setSel(startOfDay(d)) }

  return (
    <>
      <Hero title={sel.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} sub={`${visible.filter(e => e.day >= 0 && e.day < 7).length} events this week across your calendars`}>
        <button className="iconbtn" aria-label="Previous week" onClick={() => pick(addDays(sel, -7))}><Icon name="back" /></button>
        <Chip active={sameDay(sel, today)} onClick={() => pick(today)}>Today</Chip>
        <button className="iconbtn" aria-label="Next week" onClick={() => pick(addDays(sel, 7))}><Icon name="chevr" /></button>
        <Chip kind="primary" onClick={() => setAdding(true)}><Icon name="plus" size={18} />New event</Chip>
      </Hero>

      {/* Phone: week strip */}
      <div className="cv-strip" role="tablist" aria-label="Choose a day">
        {week.map((d, i) => {
          const evs = on(d)
          return (
            <button key={i} role="tab" aria-selected={sameDay(d, sel)} className={`cv-day ${sameDay(d, sel) ? 'on' : ''} ${sameDay(d, today) ? 'today' : ''}`} onClick={() => pick(d)}>
              <span className="t-cap">{DOW[i]}</span><b className="num">{d.getDate()}</b>
              <span className="cv-dots">{evs.slice(0, 3).map(e => <i key={e.id} style={toneVars(e.ws)} />)}</span>
            </button>
          )
        })}
      </div>

      <div className="cv-filters">{FILTERS.filter(f => f === 'all' || canSee(f)).map(f => <Chip key={f} kind={filter === f ? undefined : 'soft'} active={filter === f} onClick={() => setFilter(f)}>{f !== 'all' && <i className="cv-dot" style={toneVars(f)} />}{f === 'all' ? 'All' : ws(f).name}</Chip>)}</div>

      <div className="cv-layout">
        {/* Desktop side panel */}
        <aside className="cv-side">
          <Card><MiniMonth sel={sel} today={today} onPick={pick} has={d => on(d).length > 0} /></Card>
          <Card>
            <h2 className="t-title">{sameDay(sel, today) ? 'Today' : sel.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</h2>
            <Agenda evs={dayEvents} isToday={sameDay(sel, today)} nowMin={nowMin} onOpen={setOpen} compact />
          </Card>
        </aside>

        {/* Phone: day timeline */}
        <section className="cv-mobile">
          <h2 className="t-title cv-dayhead">{sameDay(sel, today) ? 'Today' : sameDay(sel, addDays(today, 1)) ? 'Tomorrow' : sel.toLocaleDateString('en-IN', { weekday: 'long' })}<span className="muted t-cap"> {sel.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}</span></h2>
          <Agenda evs={dayEvents} isToday={sameDay(sel, today)} nowMin={nowMin} onOpen={setOpen} />
        </section>

        {/* Desktop: week hour grid */}
        <Card className="cv-weekcard">
          <WeekGrid week={week} sel={sel} today={today} on={on} nowMin={nowMin} onOpen={setOpen} onPick={pick} />
        </Card>
      </div>

      {open && <EventSheet e={open} date={dateOf(open)} onClose={() => setOpen(null)} onDelete={() => void removeEv(open)} />}
      {adding && <NewEvent date={sel} today={today} onClose={() => setAdding(false)} onAdd={e => void addEv(e)} allowed={w => canSee(w)} />}
    </>
  )
}

function Agenda({ evs, isToday, nowMin, onOpen, compact }: { evs: Ev[]; isToday: boolean; nowMin: number; onOpen: (e: Ev) => void; compact?: boolean }) {
  if (!evs.length) return (
    <div className="cv-empty"><span className="gtile" style={{ ...toneVars('personal'), ['--sz' as string]: '56px' }}><Icon name="sun" size={28} duo /></span>
      <b>Nothing scheduled</b><span className="muted t-cap">A clear day. ONE AI can block focus time for you.</span></div>
  )
  const out: React.ReactNode[] = []
  evs.forEach((e, i) => {
    const s = toMin(e.start), end = s + e.mins
    const prevEnd = i ? toMin(evs[i - 1].start) + evs[i - 1].mins : null
    if (!compact && prevEnd != null && s - prevEnd >= 45) out.push(<div key={'g' + i} className="cv-gap"><span>Free · {dur(s - prevEnd)}</span></div>)
    const live = isToday && nowMin >= s && nowMin < end, past = isToday && nowMin >= end
    out.push(
      <button key={e.id} className={`cv-item ${past ? 'past' : ''}`} style={toneVars(e.ws)} onClick={() => { tap(); onOpen(e) }}>
        <span className="cv-time"><b className="num">{e.start}</b><span className="t-cap muted">{dur(e.mins)}</span></span>
        <span className="cv-card">
          <span className="cv-title">{e.title}</span>
          <span className="t-cap muted cv-meta"><Icon name={e.call ? 'phone' : 'pin'} size={14} />{e.where}{e.people.length ? ` · ${e.people.join(', ')}` : ''}</span>
          {live && <span className="cv-live">Now</span>}
        </span>
      </button>,
    )
  })
  return <div className="cv-agenda">{out}</div>
}

const H0 = 7, H1 = 21, PX = 56 // grid hours and pixels per hour
function WeekGrid({ week, sel, today, on, nowMin, onOpen, onPick }: { week: Date[]; sel: Date; today: Date; on: (d: Date) => Ev[]; nowMin: number; onOpen: (e: Ev) => void; onPick: (d: Date) => void }) {
  const hours = Array.from({ length: H1 - H0 }, (_, i) => H0 + i)
  const wrap = useRef<HTMLDivElement>(null)
  useEffect(() => { if (wrap.current) wrap.current.scrollTop = Math.max(0, (nowMin / 60 - H0 - 2) * PX) }, [])
  return (
    <div className="cv-grid-wrap" ref={wrap}>
      <div className="cv-grid" style={{ ['--px' as string]: `${PX}px`, ['--rows' as string]: H1 - H0 }}>
        <div className="cv-corner" />
        {week.map((d, i) => (
          <button key={i} className={`cv-colhead ${sameDay(d, sel) ? 'on' : ''} ${sameDay(d, today) ? 'today' : ''}`} onClick={() => onPick(d)}>
            <span className="t-cap">{DOW[i]}</span><b className="num">{d.getDate()}</b>
          </button>
        ))}
        <div className="cv-hours">{hours.map(h => <span key={h} className="t-cap muted num">{fmt(h * 60)}</span>)}</div>
        {week.map((d, i) => (
          <div key={i} className={`cv-col ${sameDay(d, today) ? 'today' : ''}`}>
            {on(d).map(e => {
              const top = ((toMin(e.start) - H0 * 60) / 60) * PX, h = Math.max(26, (e.mins / 60) * PX - 4)
              return (
                <button key={e.id} className={`cv-block ${h >= 80 ? "tall" : ""}`} style={{ ...toneVars(e.ws), top, height: h }} onClick={() => onOpen(e)} title={`${e.title} · ${e.start}`}>
                  <b>{e.title}</b>{h > 40 && <span className="num">{e.start}–{fmt(toMin(e.start) + e.mins)}</span>}
                </button>
              )
            })}
            {sameDay(d, today) && nowMin > H0 * 60 && nowMin < H1 * 60 && <span className="cv-now" style={{ top: ((nowMin - H0 * 60) / 60) * PX }} aria-label="Now" />}
          </div>
        ))}
      </div>
    </div>
  )
}

function MiniMonth({ sel, today, onPick, has }: { sel: Date; today: Date; onPick: (d: Date) => void; has: (d: Date) => boolean }) {
  const [base, setBase] = useState(new Date(sel.getFullYear(), sel.getMonth(), 1))
  useEffect(() => { setBase(new Date(sel.getFullYear(), sel.getMonth(), 1)) }, [sel])
  const first = mondayOf(base)
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i))
  return (
    <div className="cv-mini">
      <div className="cv-mini-head">
        <b>{base.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</b>
        <span><button className="iconbtn" aria-label="Previous month" onClick={() => setBase(new Date(base.getFullYear(), base.getMonth() - 1, 1))}><Icon name="back" size={18} /></button>
          <button className="iconbtn" aria-label="Next month" onClick={() => setBase(new Date(base.getFullYear(), base.getMonth() + 1, 1))}><Icon name="chevr" size={18} /></button></span>
      </div>
      <div className="cv-mini-grid">
        {DOW.map(d => <span key={d} className="t-cap muted">{d[0]}</span>)}
        {cells.map((d, i) => (
          <button key={i} className={`${d.getMonth() !== base.getMonth() ? 'out' : ''} ${sameDay(d, today) ? 'today' : ''} ${sameDay(d, sel) ? 'on' : ''}`} onClick={() => onPick(d)} aria-label={d.toDateString()}>
            {d.getDate()}{has(d) && <i />}
          </button>
        ))}
      </div>
    </div>
  )
}

function EventSheet({ e, date, onClose, onDelete }: { e: Ev; date: Date; onClose: () => void; onDelete: () => void }) {
  const nav = useNavigate()
  const { toast } = useStore()
  const s = toMin(e.start)
  return (
    <Sheet onClose={onClose} label={e.title}>
      <div className="cv-sheet">
        <Badge tone={e.ws}>{ws(e.ws).name}</Badge>
        <h2 className="t-heading">{e.title}</h2>
        <div className="cv-facts">
          <span><Icon name="clock" size={20} duo />{date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} · {e.start}–{fmt(s + e.mins)} ({dur(e.mins)})</span>
          <span><Icon name={e.call ? 'phone' : 'pin'} size={20} duo />{e.where}</span>
          {e.people.length > 0 && <span><Icon name="users" size={20} duo />{e.people.join(', ')}</span>}
        </div>
        {e.note && <div className="textbox"><span className="t-micro muted">ONE AI prep</span><span>{e.note}</span></div>}
        <div className="cv-actions">
          {e.call && <button className="btn" onClick={() => toast('Joining call — demo')}><Icon name="phone" size={18} />Join call</button>}
          <button className="btn secondary" onClick={() => { sessionStorage.setItem('one.ask', `Prep me for "${e.title}"`); nav('/ai') }}><Icon name="sparkle" size={18} />Prep with ONE AI</button>
          <button className="btn secondary" onClick={onDelete}><Icon name="x" size={18} />Remove</button>
        </div>
      </div>
    </Sheet>
  )
}

function NewEvent({ date, today, onClose, onAdd, allowed }: { date: Date; today: Date; onClose: () => void; onAdd: (e: Ev) => void; allowed: (w: WsId) => boolean }) {
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const [f, setF] = useState({ title: '', ws: (allowed('hq') ? 'hq' : 'personal') as WsId, date: iso(date), start: '10:00', mins: 30, where: '' })
  const [err, setErr] = useState('')
  const submit = () => {
    if (!f.title.trim()) { setErr('Give the event a title.'); return }
    const [y, m, d] = f.date.split('-').map(Number)
    const day = Math.round((startOfDay(new Date(y, m - 1, d)).getTime() - today.getTime()) / DAY)
    onAdd({ id: 'n' + Date.now(), day, start: f.start, mins: f.mins, title: f.title.trim(), ws: f.ws, where: f.where.trim() || 'No location', people: [] })
  }
  return (
    <Sheet onClose={onClose} label="New event">
      <form className="cv-form" onSubmit={e => { e.preventDefault(); submit() }}>
        <h2 className="t-title">New event</h2>
        <div className="input"><label htmlFor="ev-t">Title</label><input id="ev-t" autoFocus value={f.title} onChange={e => { setF({ ...f, title: e.target.value }); setErr('') }} placeholder="e.g. Call with Priya" aria-invalid={!!err} />
          {err && <span className="t-cap" role="alert" style={{ color: 'var(--one-critical)' }}>{err}</span>}</div>
        <div className="input"><label>Calendar</label>
          <div className="cv-wspick">{FILTERS.filter(x => x !== 'all' && allowed(x as WsId)).map(w => <Chip key={w} active={f.ws === w} kind={f.ws === w ? undefined : 'soft'} onClick={() => setF({ ...f, ws: w as WsId })}><i className="cv-dot" style={toneVars(w as WsId)} />{ws(w as WsId).name}</Chip>)}</div></div>
        <div className="cv-row3">
          <div className="input"><label htmlFor="ev-d">Date</label><input id="ev-d" type="date" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></div>
          <div className="input"><label htmlFor="ev-s">Start</label><input id="ev-s" type="time" value={f.start} onChange={e => setF({ ...f, start: e.target.value })} /></div>
          <div className="input"><label htmlFor="ev-m">Length</label><select id="ev-m" value={f.mins} onChange={e => setF({ ...f, mins: Number(e.target.value) })}>{[15, 30, 45, 60, 90, 120].map(m => <option key={m} value={m}>{dur(m)}</option>)}</select></div>
        </div>
        <div className="input"><label htmlFor="ev-w">Where</label><input id="ev-w" value={f.where} onChange={e => setF({ ...f, where: e.target.value })} placeholder="Office, Google Meet, phone…" /></div>
        <div className="cv-actions"><button className="btn" type="submit">Add event</button><button className="btn secondary" type="button" onClick={onClose}>Cancel</button></div>
      </form>
    </Sheet>
  )
}

/** Today's events (optionally for one workspace) — used on HQ and business home pages. */
export function TodayEvents({ only, limit = 4 }: { only?: WsId; limit?: number }) {
  const nav = useNavigate()
  const liveEv = useEvents()
  let events: Ev[] = SEED
  if (liveEv.live) events = liveEv.rows
  else try { const s = sessionStorage.getItem('one.events'); if (s) events = JSON.parse(s) } catch { /* ignore */ }
  const evs = events.filter(e => e.day === 0 && (!only || e.ws === only)).sort((a, b) => toMin(a.start) - toMin(b.start)).slice(0, limit)
  const n = new Date()
  return <Agenda evs={evs} isToday nowMin={n.getHours() * 60 + n.getMinutes()} onOpen={() => nav('/calendar')} compact />
}
