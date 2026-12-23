import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { isNative } from '../native'
import { Icon } from './Icon'
import './UpdateBanner.css'

/** The website: the app downloads updates from here (the app itself runs from its own bundled copy). */
export const SITE = 'https://jetsetterss-advisor-studio.vercel.app'
export const APK_URL = `${SITE}/downloads/jetsetterss.apk`

type Release = { version: string; code: number; notes: string; size: string | null }
const dismissKey = (v: string) => `update-dismissed-${v}`

/* Android app only: when a newer release is out than the installed build, offer it at the top of every screen.
   Checks on start, when the app comes back to the front, and live when a release is announced. */
export function UpdateBanner() {
  const [latest, setLatest] = useState<Release | null>(null)
  const [installed, setInstalled] = useState<number | null>(null)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    if (!isNative) return
    let stop = false
    const check = async () => {
      const { data } = await supabase.from('app_releases').select('version, code, notes, size').order('code', { ascending: false }).limit(1).maybeSingle()
      if (!stop && data) setLatest(data)
    }
    import('@capacitor/app').then(async ({ App }) => {
      const info = await App.getInfo().catch(() => null)
      if (!stop && info) setInstalled(Number(info.build) || null)
      App.addListener('resume', check)
    })
    check()
    const ch = supabase.channel('app-releases').on('postgres_changes', { event: '*', schema: 'public', table: 'app_releases' }, check).subscribe()
    return () => { stop = true; supabase.removeChannel(ch) }
  }, [])

  useEffect(() => {
    if (!latest) return
    try { setHidden(localStorage.getItem(dismissKey(latest.version)) === '1') } catch { /* storage off: show it */ }
  }, [latest])

  if (!isNative || !latest || installed == null || latest.code <= installed || hidden) return null
  const later = () => { try { localStorage.setItem(dismissKey(latest.version), '1') } catch { /* ignore */ } setHidden(true) }
  const note = latest.notes.split('\n').map((s) => s.trim()).find(Boolean)
  return (
    <div className="update-banner" role="status">
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="t-medium">App {latest.version} is ready</div>
        <div className="t-caption ub-sub">{note ?? 'Install it over this one: you stay signed in.'}</div>
      </div>
      <button type="button" className="chip sm soft ub-later" onClick={later}>Later</button>
      {/* An address outside the app opens in the phone's browser, which downloads the file. */}
      <a className="chip sm ub-get" href={APK_URL}><Icon name="arrow-up-right" size={16} style={{ transform: 'rotate(135deg)' }} />Update</a>
    </div>
  )
}
