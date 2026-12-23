// Android app releases: the latest published version, the installed version, and whether an update is waiting.
import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { supabase } from './supabase'

export type Release = { version: string; version_code: number; notes: string; apk_url: string; size_bytes: number | null; created_at: string }
export const SITE = 'https://one-os-gamma.vercel.app'
export const APK_FALLBACK = `${SITE}/downloads/ONE-OS.apk`
export const isAndroidWeb = () => !Capacitor.isNativePlatform() && /android/i.test(navigator.userAgent)

let history: Promise<Release[]> | null = null
/** Newest first. Cached; pass force to re-check (e.g. when the app comes back to the front). */
export function fetchReleases(force = false) {
  if (!history || force) {
    history = Promise.resolve(supabase.from('app_releases_oneos').select('version, version_code, notes, apk_url, size_bytes, created_at')
      .order('version_code', { ascending: false }).limit(6)).then(r => (r.data as Release[] | null) ?? [], () => [])
  }
  return history
}

/** Installed app's version (Android app only; null on the web). */
async function installedApp(): Promise<{ code: number; version: string } | null> {
  if (!Capacitor.isNativePlatform()) return null
  try { const i = await App.getInfo(); return { code: Number(i.build) || 0, version: i.version } } catch { return null }
}

export function useRelease() {
  const [list, setList] = useState<Release[]>([])
  const [installed, setInstalled] = useState<{ code: number; version: string } | null>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    const check = (force = false) => {
      void Promise.all([fetchReleases(force), installedApp()]).then(([r, i]) => { if (!alive) return; setList(r); setInstalled(i); setReady(true) })
    }
    check()
    const again = () => check(true)
    window.addEventListener('focus', again)
    return () => { alive = false; window.removeEventListener('focus', again) }
  }, [])
  const rel = list[0] ?? null
  const update = !!(rel && installed && rel.version_code > installed.code)
  return { rel, list, installed, update, ready, apk: rel ? `${rel.apk_url}?v=${rel.version}` : APK_FALLBACK }
}

export const notesOf = (r: Release | null | undefined) => (r?.notes ?? '').split('\n').map(l => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)
export const mb = (b: number | null | undefined) => (b ? `${(b / 1048576).toFixed(1)} MB` : '')
export const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

const DISMISS = 'one.update.dismissed'
export const dismissedVersion = () => { try { return localStorage.getItem(DISMISS) } catch { return null } }
export const dismissVersion = (v: string) => { try { localStorage.setItem(DISMISS, v) } catch { /* ignore */ } }

/** "ONE OS 1.2.0 · Android" / "ONE OS 1.2.0 · web". */
export const appVersionLabel = () => `ONE OS ${__APP_VERSION__} · ${Capacitor.isNativePlatform() ? 'Android' : 'web'}`
