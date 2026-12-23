import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Badge, Card, CardHead, Chip } from '../components/ui'
import { SPECS } from '../data/specs'
import { ws, toneVars, type WsId } from '../data/workspaces'
import { useStore } from '../store'
import { tap } from '../native'
import { useApprovals } from './Work'
import { Group, SRow } from './Account'
import { TodayEvents } from './Calendar'
import { LiveBlock, useKpis } from './SpecScreen'

/** Home page for one business: identity + key numbers, what needs you, modules, today, highlights. */
export function BusinessHome({ id }: { id: Exclude<WsId, 'hq' | 'personal'> }) {
  const w = ws(id)
  const spec = SPECS[w.home]
  const { toast, live, roleIn } = useStore()
  const { pending } = useApprovals()
  const mine = pending.filter(a => a.ws === id)
  const briefing = spec.cols.flat().find(b => b.t === 'accent')
  const highlights = spec.cols.map(c => c.filter(b => b.t !== 'accent' && !(b.t === 'rows' && b.title === 'Today'))).filter(c => c.length)
  const n = highlights.length
  const kpis = useKpis(w.home, id, spec.kpis)

  return (
    <>
      <section className="bh-hero" style={toneVars(id)}>
        <div className="bh-top">
          <span className="bh-mark">{w.short}</span>
          <div className="bh-id">
            <h1 className="t-heading">{w.name}</h1>
            <span className="bh-sub"><Badge tone={id}>{roleIn(id) ?? w.role}</Badge><span className="muted t-cap">{w.line}</span></span>
          </div>
          <div className="bh-acts">
            {!live && spec.actions?.map((a, i) => <Chip key={a} kind={i === spec.actions!.length - 1 ? 'primary' : undefined} onClick={() => toast(`${a} — demo action`)}>{a}</Chip>)}
          </div>
        </div>
        <div className="bh-stats">
          {!kpis && <div className="bh-nokpi"><span className="t-cap muted">Key numbers appear here once they’re added for {w.name}.</span></div>}
          {kpis?.map(([l, v, d]) => (
            <div key={l}><span className="t-cap muted">{l}</span><b className="num">{v}</b>{d && <span className="t-cap bh-delta">{d}</span>}</div>
          ))}
        </div>
      </section>

      <div className="bh-grid">
        <div className="bh-col">
          {mine.length > 0 && (
            <Group title={`Needs you · ${mine.length}`}>
              {mine.map(a => <SRow key={a.id} icon={a.icon} tone={id} label={a.title} sub={a.sub} value={a.amount} to="/approvals" />)}
            </Group>
          )}
          <section className="sg">
            <h2 className="sg-title">Modules</h2>
            <div className="mod-grid">
              {w.tabs.slice(1).map(([label, to, icon, meta]) => (
                <Link key={to} to={to} className="mod" style={toneVars(id)} onClick={() => tap()}>
                  <span className="gtile" style={{ ['--sz' as string]: '44px' }}><Icon name={icon} size={24} duo /></span>
                  <span className="mod-txt"><b>{label}</b>{meta && !live && <span className="t-cap muted">{meta}</span>}</span>
                  <span className="mod-go"><Icon name="chevr" size={16} /></span>
                </Link>
              ))}
            </div>
          </section>
        </div>
        <div className="bh-col">
          {briefing && <LiveBlock b={briefing} tone={id} path={w.home} />}
          <Card>
            <CardHead title="Today" sub={`${w.name} calendar`} to="/calendar" />
            <TodayEvents only={id} />
          </Card>
        </div>
      </div>

      {n > 0 && (
        <section className="sg">
          <h2 className="sg-title">Highlights</h2>
          <div className={`grid cols-${n}`} style={{ ['--cols' as string]: n === 1 ? '1fr' : 'minmax(0,1.2fr) minmax(0,1fr)' }}>
            {highlights.map((col, i) => <div className="col" key={i}>{col.map((b, j) => <LiveBlock key={j} b={b} tone={id} path={w.home} />)}</div>)}
          </div>
        </section>
      )}
    </>
  )
}
