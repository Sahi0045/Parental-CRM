/* The Supabase client. The publishable key is meant for browsers and apps: what anyone can read or
   change is decided by the row-level security rules in supabase/migrations, not by this key. */
import { createClient } from '@supabase/supabase-js'
import type { Database } from './db.types'

const url = import.meta.env.VITE_SUPABASE_URL ?? 'https://zdnllnjoqqraigxqjool.supabase.co'
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_8tJsj2HiShfXBeir6oEGYA_u9mCpnAd'

/* "Keep me signed in": the session lives in localStorage, or in sessionStorage (gone when the browser closes). */
const REMEMBER = 'jetsetterss-remember'
export const setRemember = (on: boolean) => { try { localStorage.setItem(REMEMBER, on ? '1' : '0') } catch { /* ignore */ } }
const remembered = () => { try { return localStorage.getItem(REMEMBER) !== '0' } catch { return true } }
const storage = {
  getItem: (k: string) => { try { return localStorage.getItem(k) ?? sessionStorage.getItem(k) } catch { return null } },
  setItem: (k: string, v: string) => {
    try { (remembered() ? localStorage : sessionStorage).setItem(k, v); (remembered() ? sessionStorage : localStorage).removeItem(k) } catch { /* ignore */ }
  },
  removeItem: (k: string) => { try { localStorage.removeItem(k); sessionStorage.removeItem(k) } catch { /* ignore */ } },
}

export const supabase = createClient<Database>(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage },
})

/** Readable message from a Supabase error. */
export const errText = (e: unknown) => (e && typeof e === 'object' && 'message' in e ? String((e as { message: string }).message) : 'Something went wrong. Try again.')
