import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { supabase, fire, errText } from './lib/supabase'
import { clearLive } from './lib/live'
import type { WsId } from './data/workspaces'

export type Theme = 'system' | 'light' | 'dark'
/** demo = local sample app; live = signed in to Supabase. */
export interface Session { mode: 'demo' | 'live'; name: string; email?: string; userId?: string; phone: string; signedInAt: number; device: string }
export interface Member { workspace: Exclude<WsId, 'personal'>; role: string; is_founder: boolean }
export interface Profile { name: string; title: string; email: string; phone: string; city: string; bio: string }

interface Store {
  session: Session | null
  /** False until Supabase has restored (or ruled out) a saved sign-in. */
  authReady: boolean
  live: boolean
  /** Live: memberships loaded from members_oneos. Demo: every workspace. */
  members: Member[]
  accessLoaded: boolean
  isFounder: boolean
  canSee: (ws: WsId) => boolean
  roleIn: (ws: WsId) => string | null
  /** Where Home goes: HQ if you can open it, otherwise your first business. */
  homePath: string
  refreshAccess: () => Promise<void>
  signIn: (s: Omit<Session, 'signedInAt' | 'mode'>) => void       // demo
  signInLive: (email: string, password: string) => Promise<string | null>
  signUpLive: (name: string, email: string, password: string, invited?: boolean) => Promise<string | null>
  /** Email an 8-digit sign-in code (ONE OS mail). Returns an error, or null when sent. */
  sendSignInCode: (email: string) => Promise<string | null>
  verifySignInCode: (email: string, code: string) => Promise<string | null>
  /** New accounts confirm their email with a 6-digit code before they can sign in. */
  verifySignUpCode: (email: string, code: string) => Promise<string | null>
  resendSignUpCode: (email: string) => Promise<string | null>
  signOut: () => Promise<void>
  theme: Theme
  setTheme: (t: Theme) => void
  toast: (msg: string) => void
  searchOpen: boolean
  setSearchOpen: (v: boolean) => void
  profile: Profile
  setProfile: (p: Profile) => Promise<string | null>
}

const DEFAULT_PROFILE: Profile = { name: 'Sahith', title: 'Founder — NivixPe, Vimex, Dine Space · Marketing Head — Jetsetterss', email: 'you@oneos.app', phone: '+91 98•• ••• •10', city: 'Hyderabad', bio: 'Building four companies from one desk.' }
const ALL: Member[] = (['hq', 'nivixpe', 'jetsetterss', 'vimex', 'dine'] as const).map(w => ({ workspace: w, role: w === 'jetsetterss' ? 'Marketing Head' : 'Founder', is_founder: w === 'hq' }))

const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d } catch { return d } }
const write = (k: string, v: unknown) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage unavailable */ } }
const device = () => { const m = navigator.userAgent.match(/Android [\d.]+; ([^;)]+)/); return m ? m[1].replace(/ Build.*/, '') : /Mac/.test(navigator.userAgent) ? 'Mac' : /Windows/.test(navigator.userAgent) ? 'Windows PC' : 'This device' }

/** Returned by signUpLive when the account needs its email code. */
export const CONFIRM_EMAIL = 'confirm-email'

/** Security email for each new sign-in (the server skips repeats within 10 minutes). */
const afterSignIn = () => { setTimeout(() => fire(supabase.functions.invoke('oneos-mail', { body: { kind: 'signin_alert', device: `${device()} · ${navigator.userAgent.includes('Android') ? 'Android app' : 'Web'}` } }) as unknown as PromiseLike<unknown>), 400) }

const Ctx = createContext<Store>(null!)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => { write('one.session', null); return null }) // demo mode removed: real accounts only
  const [members, setMembers] = useState<Member[]>([])
  const [accessLoaded, setAccessLoaded] = useState(false)
  const [theme, setThemeState] = useState<Theme>(() => read('one.theme', 'system'))
  const [profile, setProfileState] = useState<Profile>(() => read('one.profile', DEFAULT_PROFILE))
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([])
  const [searchOpen, setSearchOpen] = useState(false)
  const uid = useRef<string | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const live = session?.mode === 'live'

  useEffect(() => {
    const el = document.documentElement
    if (theme === 'system') delete el.dataset.theme; else el.dataset.theme = theme
    write('one.theme', theme)
    window.dispatchEvent(new Event('one-theme'))
  }, [theme])

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, msg }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 2800)
  }, [])

  /* ---------- Live account: memberships + ONE OS profile ---------- */
  const loadAccount = useCallback(async (userId: string, email: string, metaName?: string) => {
    const [m, p] = await Promise.all([
      supabase.from('members_oneos').select('workspace, role, is_founder').eq('user_id', userId),
      supabase.from('profiles_oneos').select('*').eq('id', userId).maybeSingle(),
    ])
    if (uid.current !== userId) return
    setMembers((m.data ?? []) as Member[])
    setAccessLoaded(true)
    if (p.data) {
      const d = p.data as Record<string, string>
      setProfileState({ name: d.name || metaName || email.split('@')[0], title: d.title, email: d.email || email, phone: d.phone ?? '', city: d.city, bio: d.bio })
      if (d.theme && d.theme !== theme) setThemeState(d.theme as Theme)
      if (d.home_path) try { localStorage.setItem('one.home', d.home_path) } catch { /* storage unavailable */ }
    } else {
      const name = metaName || email.split('@')[0]
      setProfileState({ name, title: '', email, phone: '', city: '', bio: '' })
      if ((m.data ?? []).length) await supabase.from('profiles_oneos').upsert({ id: userId, email, name })
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const apply = (s: { user: { id: string; email?: string; user_metadata?: Record<string, string> } } | null) => {
      if (!s) {
        if (uid.current) { uid.current = null; clearLive(); setMembers([]); setAccessLoaded(false); setSession(cur => (cur?.mode === 'live' ? null : cur)) }
        return
      }
      const u = s.user
      if (uid.current === u.id) return
      uid.current = u.id
      clearLive(); setAccessLoaded(false)
      const name = u.user_metadata?.name || (u.email ?? '').split('@')[0]
      setSession({ mode: 'live', name, email: u.email, userId: u.id, phone: '', device: device(), signedInAt: Date.now() })
      write('one.session', null)
      void loadAccount(u.id, u.email ?? '', u.user_metadata?.name)
    }
    supabase.auth.getSession().then(({ data }) => { apply(data.session); setAuthReady(true) }, () => setAuthReady(true))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => apply(s))
    return () => data.subscription.unsubscribe()
  }, [loadAccount])

  const refreshAccess = useCallback(async () => {
    if (uid.current && session?.email != null) await loadAccount(uid.current, session.email ?? '', session.name)
  }, [loadAccount, session])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(v => !v) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const eff = live ? members : ALL
  const isFounder = eff.some(m => m.is_founder)
  const canSee = (ws: WsId) => ws === 'personal' || isFounder || eff.some(m => m.workspace === ws)
  const roleIn = (ws: WsId) => (ws === 'personal' ? 'Only you' : eff.find(m => m.workspace === ws)?.role ?? (isFounder ? 'Founder' : null))

  const homes: Record<string, string> = { hq: '/hq', nivixpe: '/nivixpe', jetsetterss: '/jetsetterss', vimex: '/vimex', dine: '/dine' }
  const homePath = canSee('hq') ? '/hq' : homes[eff[0]?.workspace ?? 'hq'] ?? '/me'
  const value: Store = {
    session, authReady, live, members: eff, homePath, accessLoaded: live ? accessLoaded : true, isFounder, canSee, roleIn, refreshAccess,
    signIn: s => { const v: Session = { ...s, mode: 'demo', signedInAt: Date.now() }; setSession(v); write('one.session', v) },
    signInLive: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
      if (error) return errText(error)
      afterSignIn(); return null
    },
    sendSignInCode: async email => {
      const { data, error } = await supabase.functions.invoke('oneos-mail', { body: { kind: 'signin_code', email: email.trim().toLowerCase() } })
      if (error) return errText(error)
      return (data as { ok?: boolean; error?: string })?.ok === false ? (data as { error?: string }).error ?? 'Couldn’t send a code' : null
    },
    verifySignUpCode: async (email, code) => {
      const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.replace(/\D/g, ''), type: 'signup' })
      if (error) return /expired|invalid/i.test(error.message) ? 'That code is wrong or has expired. Send a new one.' : errText(error)
      afterSignIn(); return null
    },
    resendSignUpCode: async email => {
      const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase() })
      return error ? errText(error) : null
    },
    verifySignInCode: async (email, code) => {
      const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.replace(/\D/g, ''), type: 'email' })
      if (error) return /expired|invalid/i.test(error.message) ? 'That code is wrong or has expired. Ask for a new one.' : errText(error)
      afterSignIn(); return null
    },
    signUpLive: async (name, email, password, invited) => {
      if (!invited) {
        const { data: open } = await supabase.rpc('setup_open_oneos')
        if (!open) return 'ONE OS is already set up. Ask your founder to invite you.'
      }
      const { data, error } = await supabase.auth.signUp({ email: email.trim().toLowerCase(), password, options: { data: { name: name.trim() } } })
      if (error) return errText(error)
      if (!data.session) return CONFIRM_EMAIL   // a 6-digit code is on its way; the welcome email follows confirmation
      return null
    },
    signOut: async () => {
      if (live) await supabase.auth.signOut()
      uid.current = null; clearLive(); setMembers([]); setAccessLoaded(false)
      setSession(null); write('one.session', null)
      setProfileState(read('one.profile', DEFAULT_PROFILE))
    },
    theme,
    setTheme: t => { setThemeState(t); if (live && uid.current) fire(supabase.from('profiles_oneos').update({ theme: t }).eq('id', uid.current)) },
    toast, searchOpen, setSearchOpen,
    profile,
    setProfile: async p => {
      if (live && uid.current) {
        const { error } = await supabase.from('profiles_oneos').upsert({ id: uid.current, name: p.name, title: p.title, email: p.email, phone: p.phone || null, city: p.city, bio: p.bio })
        if (error) return errText(error)
      } else write('one.profile', p)
      setProfileState(p)
      return null
    },
  }
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">{toasts.map(t => <div key={t.id} className="toast">{t.msg}</div>)}</div>
    </Ctx.Provider>
  )
}
