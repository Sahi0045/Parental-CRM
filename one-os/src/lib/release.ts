// Android app releases: the latest published version, the installed version, and whether an update is waiting.
import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { supabase } from './supabase'

export type Release = { version: string; version_code: number; notes: string; apk_url: string; size_bytes: number | null; created_at: string }
export const APK_FALLBACK = 'https://one-os-gamma.vercel.app/downloads/ONE-OS.apk'

let latest: Promise<Release | null> | null = null
export function fetchLatest(force = false) {
  if (!latest || force) {
    latest = Promise.resolve(supabase.from('app_releases_oneos').select('version, version_code, notes, apk_url, size_bytes, created_at')
      .order('version_code', { ascending: false }).limit(1).maybeSingle()).then(r => (r.data as Release | null) ?? null, () => null)
  }
  return latest
}

/** Installed app's versionCode (Android only; null on the web). */
async function installedCode(): Promise<{ code: number; version: string } | null> {
  if (!Capacitor.isNativePlatform()) return null
  try { const i = await App.getInfo(); return { code: Number(i.build) || 0, version: i.version } } catch { return null }
}

export function useRelease() {
  const [rel, setRel] = useState<Release | null>(null)
  const [installed, setInstalled] = useState<{ code: number; version: string } | null>(null)
  useEffect(() => {
    let alive = true
    const check = (force = false) => { void fetchLatest(force).then(r => alive && setRel(r)); void installedCode().then(i => alive && setInstalled(i)) }
    check()
    const again = () => check(true)
    window.addEventListener('focus', again)
    return () => { alive = false; window.removeEventListener('focus', again) }
  }, [])
  const update = !!(rel && installed && rel.version_code > installed.code)
  return { rel, installed, update, apk: rel ? `${rel.apk_url}?v=${rel.version}` : APK_FALLBACK }
}

export const mb = (b: number | null | undefined) => (b ? `${(b / 1048576).toFixed(1)} MB` : '')
