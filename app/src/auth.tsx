/* Accounts and sign-in, backed by Supabase Auth (email and password).
 *
 * The profile (name, phone, role…) lives in the `profiles` table and is created by a database trigger:
 * the first account is the Owner, emails the team invited join the team, everyone else is an advisor.
 * Roles can only be changed by a team owner or admin (enforced in the database, not here).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase, setRemember, errText } from './supabase'
import type { Database } from './db.types'

export type Role = 'team' | 'advisor'
export type TeamRole = 'Owner' | 'Admin' | 'Sales' | 'Operations'
type ProfileRow = Database['public']['Tables']['profiles']['Row']
export type Account = {
  id: string
  email: string
  phone: string // 10 digits, or '' if not added yet
  name: string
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

export const onlyDigits = (s: string) => s.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')
export const formatPhone = (d: string) => (d ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : 'No number yet')
export const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim())

export const toAccount = (p: ProfileRow, lastSignInAt?: string): Account => ({
  id: p.id, email: p.email, phone: p.phone ?? '', name: p.name, role: p.role as Role,
  teamRole: (p.team_role ?? undefined) as TeamRole | undefined, city: p.city,
  niche: p.niche ?? undefined, bio: p.bio ?? undefined, instagram: p.instagram ?? undefined, upi: p.upi ?? undefined,
  notifyWhatsApp: p.notify_whatsapp, notifyEmail: p.notify_email, createdAt: p.created_at, lastSignInAt,
})

type ProfilePatch = Partial<Pick<Account, 'name' | 'city' | 'niche' | 'bio' | 'instagram' | 'upi' | 'notifyWhatsApp' | 'notifyEmail' | 'phone'>>
const toRow = (p: ProfilePatch) => {
  const r: Database['public']['Tables']['profiles']['Update'] = {}
  if (p.name !== undefined) r.name = p.name
  if (p.city !== undefined) r.city = p.city
  if (p.niche !== undefined) r.niche = p.niche || null
  if (p.bio !== undefined) r.bio = p.bio || null
  if (p.instagram !== undefined) r.instagram = p.instagram || null
  if (p.upi !== undefined) r.upi = p.upi || null
  if (p.phone !== undefined) r.phone = p.phone || null
  if (p.notifyWhatsApp !== undefined) r.notify_whatsapp = p.notifyWhatsApp
  if (p.notifyEmail !== undefined) r.notify_email = p.notifyEmail
  return r
}

export type SignUpInput = { email: string; password: string; name: string; phone: string; city: string; niche?: string }

type Ctx = {
  /** Signed-in account, or null. */
  user: Account | null
  /** True until the saved session has been checked on start-up. */
  loading: boolean
  session: { at?: string; remember: boolean } | null
  signIn: (email: string, password: string, remember: boolean) => Promise<string | null>
  /** Create the account. Resolves 'code' when the email has to be confirmed with a code first. */
  signUp: (input: SignUpInput, remember: boolean) => Promise<string | null | 'code'>
  confirmSignUp: (email: string, code: string) => Promise<string | null>
  resendSignUpCode: (email: string) => Promise<string | null>
  sendSignInCode: (email: string, remember: boolean) => Promise<string | null>
  signInWithCode: (email: string, code: string) => Promise<string | null>
  sendPasswordReset: (email: string) => Promise<string | null>
  changePassword: (password: string) => Promise<string | null>
  updateProfile: (patch: ProfilePatch) => Promise<string | null>
  changePhone: (phone: string) => Promise<string | null>
  signOut: () => Promise<void>
  deleteAccount: () => Promise<string | null>
}
const AuthCtx = createContext<Ctx | null>(null)
/* Set on a deliberate sign-out, so the page you were on isn't kept as a place to return to. */
let signedOutOnPurpose = false

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<Account | null>(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) { setUser(null); return }
    const { data } = await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle()
    setUser(data ? toAccount(data, s.user.last_sign_in_at ?? undefined) : null)
  }, [])

  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return
      setSession(data.session)
      await loadProfile(data.session)
      if (alive) setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'SIGNED_OUT') { setUser(null); return }
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') setTimeout(() => loadProfile(s), 0) // outside the auth callback
    })
    return () => { alive = false; sub.subscription.unsubscribe() }
  }, [loadProfile])

  // Keep the profile live: role changes by an admin, edits from another device.
  useEffect(() => {
    if (!session) return
    const ch = supabase.channel('my-profile')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${session.user.id}` }, () => loadProfile(session))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [session, loadProfile])

  const signIn: Ctx['signIn'] = useCallback(async (email, password, remember) => {
    setRemember(remember)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
    if (error) return /invalid login/i.test(error.message) ? 'That email and password don’t match' : errText(error)
    signedOutOnPurpose = false
    return null
  }, [])

  const signUp: Ctx['signUp'] = useCallback(async (input, remember) => {
    setRemember(remember)
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim().toLowerCase(), password: input.password,
      options: {
        data: { name: input.name.trim(), phone: onlyDigits(input.phone), city: input.city.trim(), niche: input.niche ?? '' },
        emailRedirectTo: `${window.location.origin}/sign-in`,
      },
    })
    if (error) return /already registered|already exists/i.test(error.message) ? 'There’s already an account with this email. Sign in instead.' : errText(error)
    // Supabase hides whether an address is taken: an existing account comes back with no identities.
    if (data.user && (data.user.identities?.length ?? 0) === 0) return 'There’s already an account with this email. Sign in instead.'
    if (!data.session) return 'code'
    signedOutOnPurpose = false
    await loadProfile(data.session)
    return null
  }, [loadProfile])

  const codeError = (e: { message: string }) =>
    /expired|invalid|otp/i.test(e.message) ? 'That code is wrong or has expired. Ask for a new one.' : errText(e)
  const confirmSignUp: Ctx['confirmSignUp'] = useCallback(async (email, code) => {
    const { data, error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'signup' })
    if (error) return codeError(error)
    signedOutOnPurpose = false
    await loadProfile(data.session)
    return null
  }, [loadProfile])
  const resendSignUpCode: Ctx['resendSignUpCode'] = useCallback(async (email) => {
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase(), options: { emailRedirectTo: `${window.location.origin}/sign-in` } })
    return error ? errText(error) : null
  }, [])
  const sendSignInCode: Ctx['sendSignInCode'] = useCallback(async (email, remember) => {
    setRemember(remember)
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/sign-in` } })
    if (error) return /signups not allowed|not found|user/i.test(error.message) ? 'No account uses this email. Create an account instead.' : errText(error)
    return null
  }, [])
  const signInWithCode: Ctx['signInWithCode'] = useCallback(async (email, code) => {
    const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' })
    if (error) return codeError(error)
    signedOutOnPurpose = false
    return null
  }, [])

  const sendPasswordReset: Ctx['sendPasswordReset'] = useCallback(async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/profile?password=1` })
    return error ? errText(error) : null
  }, [])

  const changePassword: Ctx['changePassword'] = useCallback(async (password) => {
    const { error } = await supabase.auth.updateUser({ password })
    return error ? errText(error) : null
  }, [])

  const updateProfile: Ctx['updateProfile'] = useCallback(async (patch) => {
    if (!user) return 'Sign in first'
    setUser((u) => (u ? { ...u, ...patch } : u)) // show it straight away
    const { error } = await supabase.from('profiles').update(toRow(patch)).eq('id', user.id)
    if (error) { await loadProfile(session); return errText(error) }
    return null
  }, [user, session, loadProfile])

  const changePhone: Ctx['changePhone'] = useCallback(async (phone) => {
    const d = onlyDigits(phone)
    if (d.length !== 10) return 'Enter a 10-digit number'
    return updateProfile({ phone: d })
  }, [updateProfile])

  const signOut = useCallback(async () => {
    signedOutOnPurpose = true
    await supabase.auth.signOut()
    setUser(null)
  }, [])

  const deleteAccount = useCallback(async () => {
    const { error } = await supabase.rpc('delete_own_account')
    if (error) return errText(error)
    signedOutOnPurpose = true
    await supabase.auth.signOut()
    setUser(null)
    return null
  }, [])

  const value = useMemo<Ctx>(() => ({
    user, loading,
    session: session ? { at: session.user.last_sign_in_at ?? undefined, remember: (() => { try { return localStorage.getItem('jetsetterss-remember') !== '0' } catch { return true } })() } : null,
    signIn, signUp, confirmSignUp, resendSignUpCode, sendSignInCode, signInWithCode, sendPasswordReset, changePassword, updateProfile, changePhone, signOut, deleteAccount,
  }), [user, loading, session, signIn, signUp, confirmSignUp, resendSignUpCode, sendSignInCode, signInWithCode, sendPasswordReset, changePassword, updateProfile, changePhone, signOut, deleteAccount])
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthCtx)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** Where a signed-in person lands. */
export const homeFor = (a: Account) => (a.role === 'advisor' ? '/app' : '/')

/** Whose leads the advisor app shows: the signed-in person (a team member previewing sees their own). */
export function useAdvisorName() {
  const { user } = useAuth()
  return user?.name ?? ''
}

export function AuthSplash() {
  return (
    <div className="auth-splash" role="status" aria-label="Loading">
      <span className="avatar ink" style={{ width: 56, height: 56, fontSize: 26, fontWeight: 400 }} aria-hidden="true">j</span>
    </div>
  )
}

/** Gate for signed-in pages. Team pages send advisors to their app; the advisor app also lets the team preview it. */
export function RequireAuth({ role, children }: { role: Role; children: ReactNode }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <AuthSplash />
  if (!user) {
    if (signedOutOnPurpose) return <Navigate to="/sign-in" replace />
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
