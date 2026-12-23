// Supabase client for ONE OS. Same project as the Jetsetterss CRM, so one account works in both apps.
// The publishable key is safe to ship in a web/Android client; row level security protects the data.
import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://zdnllnjoqqraigxqjool.supabase.co'
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_8tJsj2HiShfXBeir6oEGYA_u9mCpnAd'

export const supabase = createClient(SUPABASE_URL, KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'oneos.auth' },
  realtime: { params: { eventsPerSecond: 5 } },
})

/** Human-readable message for a Supabase/Postgres error. */
export function errText(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e)
  if (/Invalid login credentials/i.test(m)) return 'That email and password don’t match.'
  if (/Email not confirmed/i.test(m)) return 'Confirm your email first — check your inbox.'
  if (/already registered|already exists/i.test(m)) return 'An account already uses that email. Sign in instead.'
  if (/Password should be at least/i.test(m)) return 'Use at least 8 characters for the password.'
  if (/rate limit|too many/i.test(m)) return 'Too many tries. Wait a minute and try again.'
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Can’t reach the server. Check your connection.'
  if (/row-level security|permission denied/i.test(m)) return 'You don’t have access to do that.'
  return m.replace(/^.*?ERROR:\s*/i, '')
}

/** Run a Supabase query without waiting for it. Queries are lazy, so `void query` alone never sends anything. */
export function fire(q: PromiseLike<{ error: unknown } | unknown>) {
  q.then(r => { const e = (r as { error?: unknown })?.error; if (e) console.warn('ONE OS save failed:', errText(e)) }, e => console.warn('ONE OS save failed:', errText(e)))
}
