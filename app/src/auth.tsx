/* Accounts and sign-in.
 *
 * There is no server yet, so accounts live in this browser (localStorage) and the WhatsApp code is
 * generated here and shown on screen as a demo code. The flow is the real one: phone → 6-digit code
 * (expires, limited tries, resend cooldown) → new numbers set up a profile → signed in.
 * Kept apart from the data store, so "Reset sample data" doesn't sign anyone out.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

export type Role = 'team' | 'advisor'
export type TeamRole = 'Owner' | 'Admin' | 'Sales' | 'Operations'
export type Account = {
  id: string
  phone: string // 10 digits
  name: string
  email: string
  role: Role
  teamRole?: TeamRole
  city: string
  niche?: string
  bio?: string
  instagram?: string
  upi?: string
  notifyWhatsApp: boolean
  notifyEmail: boolean
  createdAt: string
  lastSignInAt?: string
}
type Pending = { phone: string; code: string; sentAt: number; expiresAt: number; tries: number }
type Session = { accountId: string; at: string; remember: boolean }
type AuthState = { version: 1; accounts: Account[]; pending: Pending | null; verifiedPhone: string | null }

export const CODE_TTL = 10 * 60_000
export const RESEND_AFTER = 30_000
export const MAX_TRIES = 5

/* Two sample accounts so the demo works straight away. */
const SEED: Account[] = [
  { id: 'acc-kunal', phone: '9810000001', name: 'Kunal Verma', email: 'kunal@jetsetterss.com', role: 'team', teamRole: 'Owner', city: 'Delhi',
    bio: 'Runs Jetsetterss: Shimla Squads, the advisor network and the team.', notifyWhatsApp: true, notifyEmail: true, createdAt: '2026-06-01T09:00:00+05:30' },
  { id: 'acc-meera', phone: '9876543210', name: 'Meera Joshi', email: 'meera.joshi@gmail.com', role: 'advisor', city: 'Chandigarh', niche: 'College groups',
    instagram: '@meera.travels', upi: 'meera@okhdfc', bio: 'Takes college groups to the hills.', notifyWhatsApp: true, notifyEmail: false, createdAt: '2026-08-04T09:00:00+05:30' },
]
export const demoAccounts = SEED.map((a) => ({ phone: a.phone, name: a.name, role: a.role }))

const KEY = 'jetsetterss-auth:v1'
const SESSION_KEY = 'jetsetterss-session:v1'
export const onlyDigits = (s: string) => s.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')
export const formatPhone = (d: string) => `+91 ${d.slice(0, 5)} ${d.slice(5)}`

function loadAuth(): AuthState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as AuthState
      if (s?.version === 1 && Array.isArray(s.accounts)) return s
    }
  } catch { /* fall through */ }
  return { version: 1, accounts: SEED, pending: null, verifiedPhone: null }
}
function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch { return null }
}
function saveSession(s: Session | null) {
  try {
    localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY)
    if (s) (s.remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(s))
  } catch { /* storage unavailable */ }
}

export type VerifyResult = { ok: true; account: Account | null } | { ok: false; error: string }

type Ctx = {
  user: Account | null
  session: Session | null
  pending: Pending | null
  verifiedPhone: string | null
  /** Start sign-in: makes a fresh code for this number and returns it (shown as the demo code). */
  requestCode: (phone: string) => string
  /** Check the code. Known number → signed in; new number → account null, go to set-up. */
  verifyCode: (code: string, remember: boolean) => VerifyResult
  createAccount: (input: Pick<Account, 'name' | 'email' | 'role' | 'city'> & Partial<Account>, remember: boolean) => Account
  updateProfile: (patch: Partial<Omit<Account, 'id' | 'phone' | 'createdAt'>>) => void
  changePhone: (phone: string) => string | null
  signOut: () => void
  deleteAccount: () => void
  cancel: () => void
}
const AuthCtx = createContext<Ctx | null>(null)
/* Set on a deliberate sign-out, so the page you were on isn't kept as a place to return to. */
let signedOutOnPurpose = false

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(loadAuth)
  const [session, setSession] = useState<Session | null>(loadSession)

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ } }, [state])
  useEffect(() => { saveSession(session) }, [session])
  // Signing in or out in one tab does the same in the others.
  useEffect(() => {
    const h = (e: StorageEvent) => {
      if (e.key === KEY) setState(loadAuth())
      if (e.key === SESSION_KEY) setSession(loadSession())
    }
    window.addEventListener('storage', h)
    return () => window.removeEventListener('storage', h)
  }, [])

  const user = useMemo(() => (session ? state.accounts.find((a) => a.id === session.accountId) ?? null : null), [session, state.accounts])

  const startSession = useCallback((id: string, remember: boolean) => {
    signedOutOnPurpose = false
    const at = new Date().toISOString()
    setSession({ accountId: id, at, remember })
    setState((s) => ({ ...s, pending: null, verifiedPhone: null, accounts: s.accounts.map((a) => (a.id === id ? { ...a, lastSignInAt: at } : a)) }))
  }, [])

  const requestCode = useCallback((phone: string) => {
    const code = String(Math.floor(100000 + Math.random() * 900000))
    const now = Date.now()
    setState((s) => ({ ...s, verifiedPhone: null, pending: { phone: onlyDigits(phone), code, sentAt: now, expiresAt: now + CODE_TTL, tries: 0 } }))
    return code
  }, [])

  const verifyCode = useCallback((code: string, remember: boolean): VerifyResult => {
    const p = state.pending
    if (!p) return { ok: false, error: 'Ask for a new code first' }
    if (Date.now() > p.expiresAt) return { ok: false, error: 'This code has expired. Send a new one' }
    if (p.tries >= MAX_TRIES) return { ok: false, error: 'Too many tries. Send a new code' }
    if (code !== p.code) {
      const left = MAX_TRIES - p.tries - 1
      setState((s) => ({ ...s, pending: s.pending && { ...s.pending, tries: s.pending.tries + 1 } }))
      return { ok: false, error: left > 0 ? `That code doesn’t match. ${left} ${left === 1 ? 'try' : 'tries'} left` : 'Too many tries. Send a new code' }
    }
    const account = state.accounts.find((a) => a.phone === p.phone) ?? null
    if (account) startSession(account.id, remember)
    else setState((s) => ({ ...s, pending: null, verifiedPhone: p.phone }))
    return { ok: true, account }
  }, [state.pending, state.accounts, startSession])

  const createAccount: Ctx['createAccount'] = useCallback((input, remember) => {
    const phone = state.verifiedPhone
    if (!phone) throw new Error('Verify a phone number first')
    const a: Account = {
      id: 'acc-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), phone,
      notifyWhatsApp: true, notifyEmail: !!input.email, createdAt: new Date().toISOString(),
      ...(input.role === 'team' ? { teamRole: 'Sales' as TeamRole } : {}),
      ...input,
    }
    setState((s) => ({ ...s, accounts: [...s.accounts, a] }))
    startSession(a.id, remember)
    return a
  }, [state.verifiedPhone, startSession])

  const updateProfile: Ctx['updateProfile'] = useCallback((patch) => {
    if (!session) return
    setState((s) => ({ ...s, accounts: s.accounts.map((a) => (a.id === session.accountId ? { ...a, ...patch } : a)) }))
  }, [session])

  const changePhone = useCallback((phone: string) => {
    const d = onlyDigits(phone)
    if (d.length !== 10) return 'Enter a 10-digit number'
    if (state.accounts.some((a) => a.phone === d && a.id !== session?.accountId)) return 'Another account already uses this number'
    setState((s) => ({ ...s, accounts: s.accounts.map((a) => (a.id === session?.accountId ? { ...a, phone: d } : a)) }))
    return null
  }, [state.accounts, session])

  const signOut = useCallback(() => { signedOutOnPurpose = true; setSession(null) }, [])
  const deleteAccount = useCallback(() => {
    if (!session) return
    signedOutOnPurpose = true
    setState((s) => ({ ...s, accounts: s.accounts.filter((a) => a.id !== session.accountId) }))
    setSession(null)
  }, [session])
  const cancel = useCallback(() => setState((s) => ({ ...s, pending: null, verifiedPhone: null })), [])

  const value = useMemo<Ctx>(() => ({
    user, session, pending: state.pending, verifiedPhone: state.verifiedPhone,
    requestCode, verifyCode, createAccount, updateProfile, changePhone, signOut, deleteAccount, cancel,
  }), [user, session, state.pending, state.verifiedPhone, requestCode, verifyCode, createAccount, updateProfile, changePhone, signOut, deleteAccount, cancel])
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthCtx)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** Where a signed-in person lands. */
export const homeFor = (a: Account) => (a.role === 'advisor' ? '/app' : '/')

/** The advisor whose leads the advisor app shows: the signed-in advisor, or the sample advisor when the team previews it. */
export function useAdvisorName() {
  const { user } = useAuth()
  return user?.role === 'advisor' ? user.name : 'Meera Joshi'
}

/** Gate for signed-in pages. Team pages send advisors to their app; the advisor app also lets the team preview it. */
export function RequireAuth({ role, children }: { role: Role; children: ReactNode }) {
  const { user } = useAuth()
  const loc = useLocation()
  if (!user) {
    if (signedOutOnPurpose) return <Navigate to="/sign-in" replace /> // cleared on the next sign-in
    const next = loc.pathname + loc.search
    return <Navigate to={next === '/' ? '/sign-in' : `/sign-in?next=${encodeURIComponent(next)}`} replace />
  }
  if (role === 'team' && user.role !== 'team') return <Navigate to="/app" replace />
  return <>{children}</>
}

export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?'
export const memberSince = (iso: string) => {
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
}
