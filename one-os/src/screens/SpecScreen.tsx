import { Link, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { Bars, Badge, Card, CardHead, Chip, Empty, Field, Hero, Kpi, Progress, Row, Toggle } from '../components/ui'
import { matchSpec, specKey, type Block, type Cell } from '../data/specs'
import { LIVE, METRICS_TABLE } from '../data/liveSpecs'
import { supabase } from '../lib/supabase'
import { useLive } from '../lib/live'
import { tabFor, toneVars, ws, type Tone, type WsId } from '../data/workspaces'
import { Icon } from '../components/Icon'
import { useStore } from '../store'
import { NotFound } from './States'

function CellView({ c, tone }: { c: Cell; tone: Tone }) {
  if (typeof c === 'string') return <span className="num">{c}</span>
  if ('p' in c) return <span className="pcell"><Progress pct={c.p} tone={c.p < 30 ? 'critical' : tone} /><span className="t-cap num">{c.p}%</span></span>
  if ('b' in c) return <Badge tone={c.tone}>{c.b}</Badge>
  return <span className="two"><b>{c.two[0]}</b><span>{c.two[1]}</span></span>
}

export function BlockView({ b, tone, sample }: { b: Block; tone: Tone; sample?: boolean }) {
  const { toast } = useStore()
  const tag = sample ? <span className="sample-tag" title="Illustrative until this is connected to your data">Sample</span> : undefined
  const [tog, setTog] = useState<boolean[]>(b.t === 'toggles' ? b.items.map(i => i[2]) : [])
  switch (b.t) {
    case 'table': return (
      <Card><CardHead title={b.title} sub={b.sub} to={b.to} action={tag} />
        <div className="table-wrap"><table className="table"><thead><tr>{b.cols.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} data-label={b.cols[j]}>{j === 0 && b.to ? <Link to={b.to}><CellView c={c} tone={tone} /></Link> : <CellView c={c} tone={tone} />}</td>)}</tr>)}</tbody></table></div>
      </Card>)
    case 'rows': return (
      <Card><CardHead title={b.title} sub={b.sub} to={b.to} action={tag} />
        <div>{b.items.map(([t, s, m, ic, tn]) => <Row key={t} title={t} sub={s} meta={m} icon={ic ?? 'file'} tone={tn ?? tone} />)}</div>
      </Card>)
    case 'bars': return (
      <Card tone={tone}><CardHead title={b.title} sub={b.sub} action={tag} />{b.big && <span className="t-display num">{b.big}</span>}<Bars values={b.values} labels={b.labels} /></Card>)
    case 'stages': return (
      <Card tone={tone}><CardHead title={b.title} sub={b.sub} action={tag} />
        <div className="stages">{b.items.map(([l, v, p]) => <div className="stage" key={l}><div className="lbl"><span className="t-strong">{l}</span><span className="t-cap muted num">{v}</span></div><Progress pct={p} tone={tone} /></div>)}</div>
      </Card>)
    case 'accent': return (
      <Card tone={tone} kind={b.kind ?? 'accent'}><h2 className="t-title">{b.title}{tag}</h2><p style={{ margin: 0 }}>{b.body}</p>
        {b.cta && <div><Link className="chip soft" to={b.cta[1]}>{b.cta[0]}</Link></div>}</Card>)
    case 'fields': return <Card><CardHead title={b.title} sub={b.sub} action={tag} /><div>{b.items.map(([k, v]) => <Field key={k} k={k} v={v} />)}</div></Card>
    case 'toggles': return (
      <Card><CardHead title={b.title} sub={b.sub} />
        <div>{b.items.map(([l, s], i) => <div className="trow" key={l}><span className="txt"><span className="t-strong" style={{ display: 'block' }}>{l}</span><span className="t-cap muted">{s}</span></span>
          <Toggle label={l} on={tog[i]} onChange={v => { setTog(t => t.map((x, j) => j === i ? v : x)); toast(`${l}: ${v ? 'on' : 'off'}`) }} /></div>)}</div>
      </Card>)
    case 'text': return <Card><h2 className="t-title">{b.title}</h2><p className="muted" style={{ margin: 0 }}>{b.body}</p></Card>
  }
}

/** A page block: live rows from Supabase when signed in and bound, otherwise the spec's sample content. */
export function LiveBlock({ b, tone, path }: { b: Block; tone: Tone; path: string }) {
  const { live, isFounder } = useStore()
  const bind = LIVE[path]?.[b.title]
  const q = useLive(`blk:${path}:${b.title}`, () => {
    if (!bind) return Promise.resolve({ data: [], error: null })
    let x = supabase.from(bind.table).select(bind.select ?? '*')
    if ('eq' in bind && bind.eq) x = x.eq(bind.eq[0], bind.eq[1])
    if (bind.order) x = x.order(bind.order[0], { ascending: bind.order[1], nullsFirst: false })
    return x.limit(100) as unknown as PromiseLike<{ data: Record<string, unknown>[] | null; error: unknown }>
  }, { tables: bind ? [bind.table] : [], enabled: live && !!bind })
  if (!live) return <BlockView b={b} tone={tone} />
  if (!bind) return b.t === 'toggles' ? <BlockView b={b} tone={tone} /> : null
  const title = bind.title ?? b.title
  if (!q.loaded) return <Card><CardHead title={title} /><div className="skel" style={{ height: 14, width: '60%' }} /><div className="skel" style={{ height: 44, borderRadius: 16 }} /><div className="skel" style={{ height: 44, borderRadius: 16 }} /></Card>
  if (q.error) return <Card><CardHead title={title} /><p className="t-cap" style={{ color: 'var(--one-critical)', margin: 0 }}>{q.error}</p></Card>
  if (q.rows.length === 0) return (
    <Card><CardHead title={title} />
      <div className="live-empty"><Icon name="folder" size={28} duo /><b>No records yet</b>
        <span className="t-cap muted">{isFounder ? 'Add records from your tools, or load sample data in Settings → Data.' : 'Nothing has been added here yet.'}</span></div>
    </Card>
  )
  if (bind.kind === 'table' && b.t === 'table') return <BlockView b={{ ...b, title, cols: bind.cols ?? b.cols, rows: q.rows.map(bind.map) }} tone={tone} />
  if (bind.kind === 'rows' && b.t === 'rows') return <BlockView b={{ ...b, title, items: q.rows.map(bind.map) }} tone={tone} />
  if (bind.kind === 'stages' && b.t === 'stages') return <BlockView b={{ ...b, title, items: q.rows.map(bind.map) }} tone={tone} />
  return null
}

/** Key numbers: metrics_<company> rows for this page when signed in, otherwise the spec's sample numbers. */
export function useKpis(path: string, w: WsId, fallback: [string, string, string?][] | undefined) {
  const { live } = useStore()
  const table = METRICS_TABLE[w]
  const q = useLive(`kpi:${path}`, () => supabase.from(table!).select('*').eq('page', path).order('sort') as unknown as PromiseLike<{ data: Record<string, unknown>[] | null; error: unknown }>,
    { tables: table ? [table] : [], enabled: live && !!table })
  if (!live) return fallback
  if (!table) return undefined
  return q.rows.length ? q.rows.map(r => [r.label, r.value, r.delta || undefined] as [string, string, string?]) : undefined
}

export function SpecScreen() {
  const { pathname } = useLocation()
  const { toast, live } = useStore()
  const s = matchSpec(pathname)
  const specPath = specKey(pathname) ?? pathname
  const kpis = useKpis(specPath, s?.ws ?? 'hq', s?.kpis)
  if (!s) return <NotFound />
  const n = s.cols.length
  const home = ws(s.ws).home
  const tab = tabFor(pathname)
  const back = pathname !== home && s.ws !== 'hq' ? home : undefined
  return (
    <>
      <Hero title={<span className="mh-title">{back && <Link to={back} className="pg-back" aria-label={`Back to ${ws(s.ws).name}`}><Icon name="back" size={22} /></Link>}{tab && <span className="gtile" style={{ ...toneVars(s.ws), ['--sz' as string]: '48px' }}><Icon name={tab[2]} size={26} duo /></span>}<span>{s.title}</span></span>} sub={live ? `${ws(s.ws).name} · live data` : s.sub}>
        {!live && s.actions?.map((a, i) => <Chip key={a} kind={i === s.actions!.length - 1 ? 'primary' : undefined} onClick={() => toast(`${a} — demo action`)}>{a}</Chip>)}
      </Hero>
      {kpis && <div className="row2">{kpis.map(([l, v, d]) => <Kpi key={l} label={l} value={v} delta={d} />)}</div>}
      {live && !s.cols.flat().some(b => LIVE[specPath]?.[b.title] || b.t === 'toggles') ? (
        <Empty tone={s.ws} icon={tab?.[2] ?? 'folder'} title="Not connected yet" body={`${s.title} will show your real ${ws(s.ws).name} records once this module is connected. Nothing here is sample data.`} />
      ) : <div className={`grid cols-${n}`} style={{ ['--cols' as string]: n === 1 ? '1fr' : n === 2 ? 'minmax(0,1.4fr) minmax(0,1fr)' : 'repeat(3, minmax(0,1fr))' }}>
        {s.cols.map((col, i) => <div className="col" key={i}>{col.map((b, j) => <LiveBlock key={j} b={b} tone={s.ws} path={specPath} />)}</div>)}
      </div>}
    </>
  )
}
