// Shared live queries: one fetch per key, cached, refreshed by Supabase Realtime when a table changes.
import { useEffect, useSyncExternalStore } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase, errText } from './supabase'

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
type Fetcher = () => PromiseLike<{ data: Row[] | null; error: unknown }>
interface Entry { rows: Row[]; loading: boolean; error: string | null; loaded: boolean; at?: number; fetcher: Fetcher; listeners: Set<() => void>; refs: number; channel?: RealtimeChannel; tables: string[]; snap: Snap }
interface Snap { rows: Row[]; loading: boolean; error: string | null; loaded: boolean }

const cache = new Map<string, Entry>()
const EMPTY: Snap = { rows: [], loading: false, error: null, loaded: false }

function emit(e: Entry) { e.snap = { rows: e.rows, loading: e.loading, error: e.error, loaded: e.loaded }; e.listeners.forEach(l => l()) }

async function run(e: Entry) {
  e.loading = true; emit(e)
  try {
    const { data, error } = await e.fetcher()
    if (error) throw error
    e.rows = data ?? []; e.error = null
  } catch (err) { e.error = errText(err) }
  e.loading = false; e.loaded = true; e.at = Date.now(); emit(e)
}

const STALE = 20_000
/** Refresh what's on screen when the app or tab comes back to the front (other people may have changed things). */
function refreshVisible() { cache.forEach(e => { if (e.refs > 0 && !e.loading && Date.now() - (e.at ?? 0) > 5_000) void run(e) }) }
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshVisible() })
  window.addEventListener('focus', refreshVisible)
  window.addEventListener('online', refreshVisible)
}

/** Re-fetch soon, folding a burst of changes (several Realtime events, a write plus its echo) into one request. */
const pending = new Map<Entry, ReturnType<typeof setTimeout>>()
function soon(e: Entry) {
  if (pending.has(e)) return
  pending.set(e, setTimeout(() => { pending.delete(e); void run(e) }, 120))
}

/**
 * After a write: re-fetch the on-screen queries that read one of these tables. Queries for pages you've left are
 * only marked stale, and refresh when you open that page again.
 */
export function invalidate(...tables: string[]) {
  cache.forEach(e => {
    if (!e.tables.some(t => tables.includes(t))) return
    if (e.refs > 0) soon(e); else e.at = 0
  })
}
/** Re-run every cached query (after bulk changes such as loading sample data). */
export function invalidateAll() { cache.forEach(e => void run(e)) }
/** Forget everything (on sign-out or account switch). */
export function clearLive() {
  pending.forEach(t => clearTimeout(t)); pending.clear()
  cache.forEach(e => { if (e.channel) void supabase.removeChannel(e.channel) })
  cache.clear()
}

/**
 * useLive('vehicles', () => supabase.from('vehicles_vimex').select('*'), { tables: ['vehicles_vimex'], enabled: live })
 * `tables` also subscribes to Realtime for those tables (only the ones in the realtime publication send events).
 */
export function useLive(key: string, fetcher: Fetcher, opts: { tables: string[]; enabled: boolean; realtime?: boolean }) {
  const { tables, enabled, realtime = false } = opts
  const k = enabled ? key : ''
  useEffect(() => {
    if (!k) return
    let e = cache.get(k)
    if (!e) {
      e = { rows: [], loading: false, error: null, loaded: false, fetcher, listeners: new Set(), refs: 0, tables, snap: EMPTY }
      cache.set(k, e); void run(e)
    } else {
      e.fetcher = fetcher
      // Coming back to a page: show the cached rows at once, then refresh them if they're old.
      if (!e.loading && Date.now() - (e.at ?? 0) > STALE) void run(e)
    }
    e.refs++
    if (realtime && !e.channel) {
      const ch = supabase.channel(`live:${k}`)
      tables.forEach(t => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => { const x = cache.get(k); if (x) soon(x) }))
      e.channel = ch.subscribe()
    }
    return () => {
      const x = cache.get(k); if (!x) return
      x.refs--
      if (x.refs <= 0 && x.channel) { void supabase.removeChannel(x.channel); x.channel = undefined }
    }
  }, [k]) // eslint-disable-line react-hooks/exhaustive-deps

  const snap = useSyncExternalStore(
    cb => { if (!k) return () => {}; const e = cache.get(k); if (!e) return () => {}; e.listeners.add(cb); return () => e.listeners.delete(cb) },
    () => (k ? cache.get(k)?.snap ?? EMPTY : EMPTY),
  )
  return { ...snap, reload: () => { const e = cache.get(k); if (e) void run(e) } }
}

/* ---------- Formatting helpers for live rows ---------- */
/** Rupees in `unit`s (1e7 crore, 1e5 lakh, 1e3 thousand), halves rounded up, in whole numbers so nothing is lost
 *  to floating point. (n / 1e5).toFixed(1) showed ₹1,15,000 as 1.1L. Proven rule: verified/src/lib.rt `scaled_tenths`. */
export function scaled(a: number, unit: number, decimals: 0 | 1): string {
  const r = Math.round(a)
  if (decimals === 0) return String(Math.floor((r + unit / 2) / unit))
  const tenths = Math.floor((r + unit / 20) / (unit / 10))
  return tenths % 10 ? (tenths / 10).toFixed(1) : String(tenths / 10)
}
export function inr(v: number | string | null | undefined): string {
  if (v == null || v === '') return '—'
  const n = Number(v)
  if (!isFinite(n)) return '—'
  if (n >= 1e7) return `₹${scaled(n, 1e7, n >= 1e9 ? 0 : 1)}Cr`
  if (n >= 1e5) return `₹${scaled(n, 1e5, 1)}L`
  if (n >= 1e3) return `₹${scaled(n, 1e3, n >= 1e4 ? 0 : 1)}K`
  return `₹${n.toLocaleString('en-IN')}`
}
export const num = (v: number | null | undefined) => (v == null ? '—' : Number(v).toLocaleString('en-IN'))
export function shortDate(d: string | null | undefined): string {
  if (!d) return '—'
  const x = new Date(d.length === 10 ? d + 'T00:00:00' : d)
  return x.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}
export function ago(d: string): string {
  const s = (Date.now() - new Date(d).getTime()) / 1000
  if (s < 60) return 'now'; if (s < 3600) return `${Math.floor(s / 60)} min`; if (s < 86400) return `${Math.floor(s / 3600)} h`
  return `${Math.floor(s / 86400)} d`
}
