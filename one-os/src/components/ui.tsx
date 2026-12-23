import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'
import { Icon } from './Icon'
import { toneVars, type Tone } from '../data/workspaces'

export function Card({ children, tone, kind, className = '', style }: { children: ReactNode; tone?: Tone; kind?: 'accent' | 'deep' | 'fixed'; className?: string; style?: React.CSSProperties }) {
  return <section className={`card ${kind ?? ''} ${className}`} style={{ ...(tone ? toneVars(tone) : {}), ...style }}>{children}</section>
}
export function CardHead({ title, sub, to, action }: { title: string; sub?: string; to?: string; action?: ReactNode }) {
  return (
    <div className="card-head">
      <div className="txt"><h2 className="t-title">{title}</h2>{sub && <span className="t-cap muted-on">{sub}</span>}</div>
      {action}
      {to && <Link className="iconbtn" to={to} aria-label={`Open ${title}`}><Icon name="arrow" /></Link>}
    </div>
  )
}
export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className="badge" style={toneVars(tone)}><i />{children}</span>
}
export function Chip({ children, active, kind, onClick, to }: { children: ReactNode; active?: boolean; kind?: 'primary' | 'soft'; onClick?: () => void; to?: string }) {
  const cls = `chip ${active ? 'active' : ''} ${kind ?? ''}`
  if (to) return <Link className={cls} to={to} aria-current={active ? 'page' : undefined}>{children}</Link>
  return <button type="button" className={cls} onClick={onClick} aria-pressed={active}>{children}</button>
}
export function Row({ title, sub, meta, icon, tone, to, onClick }: { title: ReactNode; sub?: ReactNode; meta?: ReactNode; icon?: string; tone?: Tone; to?: string; onClick?: () => void }) {
  const inner = (
    <>
      {icon && <span className="ic" style={tone ? toneVars(tone) : undefined}><Icon name={icon} size={20} duo stroke={1.8} /></span>}
      <span className="txt"><span className="t-strong ellipsis">{title}</span>{sub && <span className="t-cap muted ellipsis">{sub}</span>}</span>
      {meta && <span className="meta">{meta}</span>}
    </>
  )
  // Only in-app paths: "//site" or "https:" would make <Link> an outside link.
  if (to && /^\/(?![/\\])/.test(to)) return <Link className="row" to={to}>{inner}</Link>
  if (onClick) return <button className="row" style={{ width: '100%' }} onClick={onClick}>{inner}</button>
  return <div className="row">{inner}</div>
}
export function Kpi({ label, value, delta, to }: { label: string; value: string; delta?: string; to?: string }) {
  const nav = useNavigate()
  return (
    <div className="kpi">
      <div className="top"><span className="t-strong">{label}</span>{to && <button className="iconbtn" aria-label={`Open ${label}`} onClick={() => nav(to)}><Icon name="arrow" /></button>}</div>
      <span className="v num">{value}</span>
      {delta && <span className="t-cap muted">{delta}</span>}
    </div>
  )
}
export function Progress({ pct, tone }: { pct: number; tone?: Tone }) {
  return <div className="progress" style={tone ? toneVars(tone) : undefined} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
}
export function Bars({ values, labels, hi }: { values: number[]; labels: string[]; hi?: number }) {
  const max = Math.max(...values)
  return (
    <div className="bars" role="img" aria-label={labels.map((l, i) => `${l} ${values[i]}`).join(', ')}>
      {values.map((v, i) => (
        <div key={i} className={`b ${i === (hi ?? values.length - 1) ? 'hi' : ''}`}><i style={{ height: `${Math.max(8, (v / max) * 160)}px` }} /><span className="t-cap muted">{labels[i]}</span></div>
      ))}
    </div>
  )
}
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button className="toggle" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />
}
export function Tile({ tone, children, size = 56, round }: { tone: Tone; children: ReactNode; size?: number; round?: boolean }) {
  return <span className={`tile ${round ? 'round' : ''}`} style={{ ...toneVars(tone), ['--sz' as string]: `${size}px` }}>{children}</span>
}
export function Field({ k, v }: { k: string; v: ReactNode }) {
  return <div className="field"><span className="muted">{k}</span><b>{v}</b></div>
}
export function Empty({ tone = 'hq', icon = 'inbox', title, body, cta }: { tone?: Tone; icon?: string; title: string; body: string; cta?: ReactNode }) {
  return (
    <Card className="state" tone={tone}>
      <span className="art"><Icon name={icon} size={44} /></span>
      <h2 className="t-heading">{title}</h2>
      <p className="muted">{body}</p>
      {cta}
    </Card>
  )
}
export function Skeleton() {
  return (
    <div className="grid cols-3" style={{ ['--cols' as string]: 'repeat(3, minmax(0,1fr))' }} aria-busy="true" aria-label="Loading">
      {[0, 1, 2].map(i => <Card key={i}><div className="skel" style={{ height: 24, width: '60%' }} /><div className="skel" style={{ height: 14, width: '40%' }} />{[0, 1, 2, 3].map(j => <div key={j} className="skel" style={{ height: 44, borderRadius: 16 }} />)}</Card>)}
    </div>
  )
}
export function Hero({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="hero">
      <div className="left"><h1 className="t-heading">{title}</h1>{sub && <span className="muted">{sub}</span>}</div>
      {children && <div className="actions">{children}</div>}
    </div>
  )
}

/** Bottom sheet with drag-down-to-dismiss (phone) and tap-outside to close. */
export function Sheet({ onClose, label, children }: { onClose: () => void; label: string; children: ReactNode }) {
  const [dy, setDy] = useState(0)
  const [drag, setDrag] = useState(false)
  const start = useRef<number | null>(null)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k); document.body.classList.add('locked')
    return () => { window.removeEventListener('keydown', k); document.body.classList.remove('locked') }
  }, [onClose])
  return createPortal(
    <div className="sheet-scrim" onClick={onClose} style={{ opacity: drag ? Math.max(.4, 1 - dy / 400) : undefined }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} onClick={e => e.stopPropagation()}
        style={{ transform: dy ? `translateY(${dy}px)` : undefined, transition: drag ? 'none' : undefined }}
        onTouchStart={e => { if ((e.currentTarget as HTMLElement).scrollTop <= 0) { start.current = e.touches[0].clientY; setDrag(true) } }}
        onTouchMove={e => { if (start.current != null) setDy(Math.max(0, e.touches[0].clientY - start.current)) }}
        onTouchEnd={() => { start.current = null; setDrag(false); if (dy > 90) onClose(); else setDy(0) }}>
        <span className="grab" aria-hidden />
        {children}
      </div>
    </div>,
    document.body,
  )
}

/** Soft squircle tile tinted with the business colour — used for quick actions. */
export function GTile({ tone, icon, size = 52, badge }: { tone: Tone; icon: string; size?: number; badge?: number }) {
  return (
    <span className="gtile" style={{ ...toneVars(tone), ['--sz' as string]: `${size}px` }}>
      <Icon name={icon} size={Math.round(size * 0.56)} duo />
      {badge ? <b className="nbadge">{badge}</b> : null}
    </span>
  )
}
