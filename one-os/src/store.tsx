import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

export type Theme = 'system' | 'light' | 'dark'
export interface Session { name: string; phone: string; signedInAt: number; device: string }

interface Store {
  session: Session | null
  signIn: (s: Omit<Session, 'signedInAt'>) => void
  signOut: () => void
  theme: Theme
  setTheme: (t: Theme) => void
  toast: (msg: string) => void
  searchOpen: boolean
  setSearchOpen: (v: boolean) => void
  profile: Profile
  setProfile: (p: Profile) => void
}
export interface Profile { name: string; title: string; email: string; phone: string; city: string; bio: string }

const DEFAULT_PROFILE: Profile = { name: 'Sahith', title: 'Founder — NivixPe, Vimex, Dine Space · Marketing Head — Jetsetterss', email: 'you@oneos.app', phone: '+91 98•• ••• •10', city: 'Hyderabad', bio: 'Building four companies from one desk.' }

const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d } catch { return d } }
const write = (k: string, v: unknown) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage unavailable */ } }

const Ctx = createContext<Store>(null!)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => read('one.session', null))
  const [theme, setThemeState] = useState<Theme>(() => read('one.theme', 'system'))
  const [profile, setProfileState] = useState<Profile>(() => read('one.profile', DEFAULT_PROFILE))
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([])
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const el = document.documentElement
    if (theme === 'system') delete el.dataset.theme; else el.dataset.theme = theme
    write('one.theme', theme)
    window.dispatchEvent(new Event('one-theme'))
  }, [theme])

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, msg }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 2600)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(v => !v) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const value: Store = {
    session,
    signIn: s => { const v = { ...s, signedInAt: Date.now() }; setSession(v); write('one.session', v) },
    signOut: () => { setSession(null); write('one.session', null) },
    theme, setTheme: setThemeState, toast, searchOpen, setSearchOpen,
    profile, setProfile: p => { setProfileState(p); write('one.profile', p) },
  }
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">{toasts.map(t => <div key={t.id} className="toast">{t.msg}</div>)}</div>
    </Ctx.Provider>
  )
}
