import { Link, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { Bars, Badge, Card, CardHead, Chip, Field, Hero, Kpi, Progress, Row, Toggle } from '../components/ui'
import { matchSpec, type Block, type Cell } from '../data/specs'
import { tabFor, toneVars, ws, type Tone } from '../data/workspaces'
import { Icon } from '../components/Icon'
import { useStore } from '../store'
import { NotFound } from './States'

function CellView({ c, tone }: { c: Cell; tone: Tone }) {
  if (typeof c === 'string') return <span className="num">{c}</span>
  if ('p' in c) return <span className="pcell"><Progress pct={c.p} tone={c.p < 30 ? 'critical' : tone} /><span className="t-cap num">{c.p}%</span></span>
  if ('b' in c) return <Badge tone={c.tone}>{c.b}</Badge>
  return <span className="two"><b>{c.two[0]}</b><span>{c.two[1]}</span></span>
}

export function BlockView({ b, tone }: { b: Block; tone: Tone }) {
  const { toast } = useStore()
  const [tog, setTog] = useState<boolean[]>(b.t === 'toggles' ? b.items.map(i => i[2]) : [])
  switch (b.t) {
    case 'table': return (
      <Card><CardHead title={b.title} sub={b.sub} to={b.to} />
        <div className="table-wrap"><table className="table"><thead><tr>{b.cols.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} data-label={b.cols[j]}>{j === 0 && b.to ? <Link to={b.to}><CellView c={c} tone={tone} /></Link> : <CellView c={c} tone={tone} />}</td>)}</tr>)}</tbody></table></div>
      </Card>)
    case 'rows': return (
      <Card><CardHead title={b.title} sub={b.sub} to={b.to} />
        <div>{b.items.map(([t, s, m, ic, tn]) => <Row key={t} title={t} sub={s} meta={m} icon={ic ?? 'file'} tone={tn ?? tone} />)}</div>
      </Card>)
    case 'bars': return (
      <Card tone={tone}><CardHead title={b.title} sub={b.sub} />{b.big && <span className="t-display num">{b.big}</span>}<Bars values={b.values} labels={b.labels} /></Card>)
    case 'stages': return (
      <Card tone={tone}><CardHead title={b.title} sub={b.sub} />
        <div className="stages">{b.items.map(([l, v, p]) => <div className="stage" key={l}><div className="lbl"><span className="t-strong">{l}</span><span className="t-cap muted num">{v}</span></div><Progress pct={p} tone={tone} /></div>)}</div>
      </Card>)
    case 'accent': return (
      <Card tone={tone} kind={b.kind ?? 'accent'}><h2 className="t-title">{b.title}</h2><p style={{ margin: 0 }}>{b.body}</p>
        {b.cta && <div><Link className="chip soft" to={b.cta[1]}>{b.cta[0]}</Link></div>}</Card>)
    case 'fields': return <Card><CardHead title={b.title} sub={b.sub} /><div>{b.items.map(([k, v]) => <Field key={k} k={k} v={v} />)}</div></Card>
    case 'toggles': return (
      <Card><CardHead title={b.title} sub={b.sub} />
        <div>{b.items.map(([l, s], i) => <div className="trow" key={l}><span className="txt"><span className="t-strong" style={{ display: 'block' }}>{l}</span><span className="t-cap muted">{s}</span></span>
          <Toggle label={l} on={tog[i]} onChange={v => { setTog(t => t.map((x, j) => j === i ? v : x)); toast(`${l}: ${v ? 'on' : 'off'}`) }} /></div>)}</div>
      </Card>)
    case 'text': return <Card><h2 className="t-title">{b.title}</h2><p className="muted" style={{ margin: 0 }}>{b.body}</p></Card>
  }
}

export function SpecScreen() {
  const { pathname } = useLocation()
  const { toast } = useStore()
  const s = matchSpec(pathname)
  if (!s) return <NotFound />
  const n = s.cols.length
  const home = ws(s.ws).home
  const tab = tabFor(pathname)
  const back = pathname !== home && s.ws !== 'hq' ? home : undefined
  return (
    <>
      <Hero title={<span className="mh-title">{back && <Link to={back} className="pg-back" aria-label={`Back to ${ws(s.ws).name}`}><Icon name="back" size={22} /></Link>}{tab && <span className="gtile" style={{ ...toneVars(s.ws), ['--sz' as string]: '48px' }}><Icon name={tab[2]} size={26} duo /></span>}<span>{s.title}</span></span>} sub={s.sub}>
        {s.actions?.map((a, i) => <Chip key={a} kind={i === s.actions!.length - 1 ? 'primary' : undefined} onClick={() => toast(`${a} — demo action`)}>{a}</Chip>)}
      </Hero>
      {s.kpis && <div className="row2">{s.kpis.map(([l, v, d]) => <Kpi key={l} label={l} value={v} delta={d} />)}</div>}
      <div className={`grid cols-${n}`} style={{ ['--cols' as string]: n === 1 ? '1fr' : n === 2 ? 'minmax(0,1.4fr) minmax(0,1fr)' : 'repeat(3, minmax(0,1fr))' }}>
        {s.cols.map((col, i) => <div className="col" key={i}>{col.map((b, j) => <BlockView key={j} b={b} tone={s.ws} />)}</div>)}
      </div>
    </>
  )
}
