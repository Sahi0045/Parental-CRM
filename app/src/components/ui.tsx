import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon, type IconName } from './Icon'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ---------- Chip (Default / Active / Primary / Soft) ---------- */
type ChipProps = {
  children: ReactNode
  variant?: 'default' | 'active' | 'primary' | 'soft' | 'ghost'
  size?: 'md' | 'sm' | 'xs'
  icon?: IconName
  to?: string
  onClick?: () => void
  block?: boolean
  type?: 'button' | 'submit'
  className?: string
  disabled?: boolean
  title?: string
}
export function Chip({ children, variant = 'default', size = 'md', icon, to, onClick, block, type = 'button', className, disabled, title }: ChipProps) {
  const cls = cx('chip', variant !== 'default' && variant, size !== 'md' && size, block && 'block', className)
  const inner = (<>{icon && <Icon name={icon} size={size === 'md' ? 20 : 16} />}{children}</>)
  if (to) return <Link to={to} className={cls} title={title}>{inner}</Link>
  return <button type={type} className={cls} onClick={onClick} disabled={disabled} title={title}>{inner}</button>
}

/* ---------- IconButton / ArrowButton ---------- */
type IconBtnProps = {
  icon: IconName
  label: string
  variant?: 'default' | 'soft' | 'active' | 'primary'
  size?: 'md' | 'sm' | 'xs'
  to?: string
  onClick?: () => void
  dot?: boolean
  className?: string
}
export function IconButton({ icon, label, variant = 'default', size = 'md', to, onClick, dot, className }: IconBtnProps) {
  const cls = cx('icon-btn', variant !== 'default' && variant, size !== 'md' && size, className)
  const inner = (<><Icon name={icon} size={size === 'xs' ? 14 : size === 'sm' ? 18 : 20} />{dot && <span className="dot" />}</>)
  if (to) return <Link to={to} className={cls} aria-label={label} title={label}>{inner}</Link>
  return <button type="button" className={cls} aria-label={label} title={label} onClick={onClick}>{inner}</button>
}
export function ArrowButton({ to, onClick, label = 'Open' }: { to?: string; onClick?: () => void; label?: string }) {
  return <IconButton icon="arrow-up-right" label={label} variant="soft" to={to} onClick={onClick} />
}

/* ---------- Avatar ---------- */
export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
}
export function Avatar({ name, size = 36, ink, style }: { name: string; size?: number; ink?: boolean; style?: CSSProperties }) {
  return (
    <span className={cx('avatar', ink && 'ink')} style={{ width: size, height: size, fontSize: Math.max(10, size * 0.33), ...style }} aria-hidden="true">
      {name.length <= 3 ? name : initials(name)}
    </span>
  )
}
export function Person({ name, sub, size = 40, right }: { name: string; sub?: ReactNode; size?: number; right?: ReactNode }) {
  return (
    <div className="row" style={{ gap: 12, minWidth: 0 }}>
      <Avatar name={name} size={size} />
      <div className="grow">
        <div className="t-medium ellipsis">{name}</div>
        {sub && <div className="t-caption muted ellipsis">{sub}</div>}
      </div>
      {right}
    </div>
  )
}

/* ---------- Tag ---------- */
export function Tag({ children, tone }: { children: ReactNode; tone?: 'teal' | 'ember' | 'white' }) {
  return <span className={cx('tag', tone)}>{children}</span>
}

/* ---------- Card header: title, sub, arrow ---------- */
export function CardHead({ title, sub, to, onArrow, right, size = 'title' }: {
  title: ReactNode; sub?: ReactNode; to?: string; onArrow?: () => void; right?: ReactNode; size?: 'title' | 'label'
}) {
  return (
    <div className="row between top" style={{ gap: 16 }}>
      <div className="grow">
        {size === 'title' ? <h2 className="t-title">{title}</h2> : <div className="muted">{title}</div>}
        {sub && <div className="t-caption muted" style={{ marginTop: 4 }}>{sub}</div>}
      </div>
      {right}
      {(to || onArrow) && <ArrowButton to={to} onClick={onArrow} />}
    </div>
  )
}

/* ---------- KPI card ---------- */
export function Kpi({ label, value, sub, to, tone, big }: {
  label: string; value: ReactNode; sub?: ReactNode; to?: string; tone?: 'ember'; big?: boolean
}) {
  if (!big) {
    // Compact KPI (Squads, Campaigns): 112px tall in Figma, arrow floats top-right.
    return (
      <div className="card kpi" style={{ padding: '24px 24px 22px', position: 'relative', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span className="t-caption muted" style={{ paddingRight: 56 }}>{label}</span>
        <div className={cx('t-heading', 'num', tone)}>{value}</div>
        {sub && <div className="t-caption muted">{sub}</div>}
        {to !== undefined && <span className="kpi-arrow" style={{ position: 'absolute', top: 20, right: 20 }}><ArrowButton to={to} /></span>}
      </div>
    )
  }
  return (
    <div className="card kpi kpi-big" style={{ padding: 28, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 28 }}>
      <div className="row between top">
        <span className="t-caption muted kpi-label" style={{ fontSize: 14 }}>{label}</span>
        {to !== undefined && <ArrowButton to={to} />}
      </div>
      <div>
        <div className={cx('t-display', 'num', tone)}>{value}</div>
        {sub && <div className="t-caption muted" style={{ marginTop: 10 }}>{sub}</div>}
      </div>
    </div>
  )
}

/* ---------- Ticks ruler: n ticks, first `filled` coloured, every 5th taller ---------- */
export function Ticks({ total, filled, color = 'var(--teal)', rest = '#d9d9d9', height = 24, gap = 6, major = 5 }: {
  total: number; filled: number; color?: string; rest?: string; height?: number; gap?: number; major?: number
}) {
  return (
    <div className="row" style={{ gap, alignItems: 'flex-end', height, maxWidth: '100%', overflow: 'hidden', flexWrap: 'nowrap' }} role="img" aria-label={`${filled} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} style={{ width: 2, flex: 'none', borderRadius: 2, height: i % major === 0 ? height : height * 0.6, background: i < filled ? color : rest }} />
      ))}
    </div>
  )
}

/* ---------- Hatched progress bar (solid fill over a hatched track) ---------- */
export function HatchBar({ value, height = 20, width = '100%' }: { value: number; height?: number; width?: number | string }) {
  return (
    <div className="hatch" style={{ width, height, borderRadius: 999, position: 'relative', overflow: 'hidden', flex: 'none' }} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      {value > 0 && <div style={{ position: 'absolute', inset: 0, width: `${Math.max(value * 100, (height / 2) * 2)}%`, minWidth: height, background: 'var(--teal)', borderRadius: 999 }} />}
    </div>
  )
}

/* ---------- Thin progress line ---------- */
export function Bar({ value, color = 'var(--teal)', height = 6 }: { value: number; color?: string; height?: number }) {
  return (
    <div style={{ height, background: 'var(--line)', borderRadius: 999, overflow: 'hidden' }}>
      <div style={{ width: `${value * 100}%`, height: '100%', background: color, borderRadius: 999 }} />
    </div>
  )
}

/* ---------- Gradient trip thumbnail ---------- */
export function Thumb({ size = 52, light, icon = 'mountain' }: { size?: number; light?: boolean; icon?: IconName }) {
  return (
    <span className={cx('thumb', light && 'light')} style={{ width: size, height: size, borderRadius: size > 60 ? 20 : 14 }}>
      <Icon name={icon} size={Math.round(size * 0.42)} />
    </span>
  )
}

/* ---------- Icon + label/sub row (Squad detail, Lead detail) ---------- */
export function InfoRow({ icon, label, sub }: { icon: IconName; label: ReactNode; sub?: ReactNode }) {
  return (
    <div className="row" style={{ gap: 14, alignItems: 'center' }}>
      <span className="icon-btn soft" style={{ pointerEvents: 'none' }}><Icon name={icon} /></span>
      <div className="grow">
        <div className="t-medium">{label}</div>
        {sub && <div className="t-caption muted">{sub}</div>}
      </div>
    </div>
  )
}

/* ---------- Form field ---------- */
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  // Tie the label to the field's first input so tapping the label focuses it and screen readers announce it.
  const id = useId(), ref = useRef<HTMLDivElement>(null), labelRef = useRef<HTMLLabelElement>(null)
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('input:not([type=checkbox]):not([type=radio]), select, textarea')
    if (!el || !labelRef.current) return
    if (!el.id) el.id = id
    labelRef.current.htmlFor = el.id
  })
  return (
    <div className="field" ref={ref}>
      <label ref={labelRef}>{label}</label>
      {children}
      {hint && <div className="t-caption muted">{hint}</div>}
    </div>
  )
}

/* ---------- Single-select chip group ---------- */
export function ChoiceGroup<T extends string>({ options, value, onChange, size = 'md', label }: {
  options: readonly T[]; value: T; onChange: (v: T) => void; size?: 'md' | 'sm'; label?: string
}) {
  return (
    <div className="row wrap" style={{ gap: 8 }} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={o === value}
          className={cx('chip', o === value ? 'active' : 'soft', size === 'sm' && 'sm')}
          onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  )
}

/* ---------- Stepper (group size) ---------- */
export function Stepper({ value, onChange, min = 1, max = 60, unit = 'people' }: { value: number; onChange: (n: number) => void; min?: number; max?: number; unit?: string }) {
  return (
    <div className="row" style={{ background: 'var(--chip)', borderRadius: 999, padding: 5, gap: 0, width: 'fit-content' }}>
      <IconButton icon="minus" label="Fewer" size="sm" onClick={() => onChange(Math.max(min, value - 1))} />
      <span className="t-medium num" style={{ minWidth: 96, textAlign: 'center' }}>{value} {unit}</span>
      <IconButton icon="plus" label="More" size="sm" variant="active" onClick={() => onChange(Math.min(max, value + 1))} />
    </div>
  )
}

/* ---------- Page header ---------- */
export function PageHead({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-head on-canvas">
      <div>
        <h1 className="t-heading">{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  )
}

/* ---------- Reference strip (Squad detail / Lead detail top bar) ---------- */
export function RefStrip({ items, person }: { items: { label: string; value: ReactNode }[]; person?: { name: string; sub: string } }) {
  return (
    <div className="card row wrap ref-strip" style={{ padding: '18px 16px 18px 28px', gap: 44, borderRadius: 40 }}>
      {items.map((i) => (
        <div key={i.label} className="ref-item">
          <div className="t-caption muted">{i.label}</div>
          <div className="t-title" style={{ marginTop: 2 }}>{i.value}</div>
        </div>
      ))}
      {person && (
        <div className="row ref-person" style={{ marginLeft: 'auto', gap: 14 }}>
          <div style={{ textAlign: 'right' }}>
            <div className="t-title">{person.name}</div>
            <div className="t-caption muted">{person.sub}</div>
          </div>
          <Avatar name={person.name} size={48} />
        </div>
      )}
    </div>
  )
}

/* ---------- Empty state: shown when a list has nothing in it yet ---------- */
export function EmptyState({ icon = 'plus', title, sub, action, compact }: {
  icon?: IconName; title: string; sub?: ReactNode; action?: ReactNode; compact?: boolean
}) {
  return (
    <div className={cx('empty-state', compact && 'compact')} role="status">
      <span className="icon-btn soft" aria-hidden="true"><Icon name={icon} /></span>
      <div className="t-medium">{title}</div>
      {sub && <div className="t-caption muted">{sub}</div>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  )
}

export { cx }
