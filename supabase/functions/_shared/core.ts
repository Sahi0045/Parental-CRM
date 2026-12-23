// Shared helpers for the Jetsetterss edge functions: env, auth checks, JSON responses and the email log.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.120.0'

export const env = {
  url: Deno.env.get('SUPABASE_URL')!,
  serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  anonKey: Deno.env.get('SUPABASE_ANON_KEY')!,
  /** Shared secret the database (pg_net / pg_cron) sends in x-functions-secret. */
  functionsSecret: Deno.env.get('FUNCTIONS_SECRET') ?? '',
  /** Set by you: Resend API key (re_…). */
  resendKey: Deno.env.get('RESEND_API_KEY') ?? '',
  /** Set by you: sender on a domain verified in Resend, e.g. "Jetsetterss <hello@jetsetterss.com>". */
  from: Deno.env.get('EMAIL_FROM') ?? '',
  /** Optional: where replies go, e.g. "team@jetsetterss.com". */
  replyTo: Deno.env.get('EMAIL_REPLY_TO') ?? '',
  /** Optional: links in emails point here. */
  appUrl: (Deno.env.get('APP_URL') ?? 'https://jetsetterss-advisor-studio.vercel.app').replace(/\/$/, ''),
}

export const emailReady = () => Boolean(env.resendKey && env.from)

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-functions-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
export const fail = (message: string, status = 400) => json({ error: message }, status)

/** Service-role client: bypasses row-level security, so every function checks who is asking first. */
export const admin: SupabaseClient = createClient(env.url, env.serviceKey, { auth: { persistSession: false } })

export type Caller = { id: string; email: string; name: string; role: 'team' | 'advisor'; teamRole: string | null }

/** The signed-in person calling the function (from their JWT), or null. */
export async function caller(req: Request): Promise<Caller | null> {
  const auth = req.headers.get('Authorization') ?? ''
  if (!auth.startsWith('Bearer ')) return null
  const { data } = await admin.auth.getUser(auth.slice(7))
  if (!data.user) return null
  const { data: p } = await admin.from('profiles').select('id, email, name, role, team_role').eq('id', data.user.id).maybeSingle()
  return p ? { id: p.id, email: p.email, name: p.name, role: p.role, teamRole: p.team_role } : null
}
export const isAdmin = (c: Caller | null) => !!c && c.role === 'team' && (c.teamRole === 'Owner' || c.teamRole === 'Admin')
export const isTeam = (c: Caller | null) => !!c && c.role === 'team'

/** True when the request comes from the database (pg_net / pg_cron) with the shared secret. */
export const fromDatabase = (req: Request) =>
  !!env.functionsSecret && timingSafeEqual(req.headers.get('x-functions-secret') ?? '', env.functionsSecret)
function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

export async function log(kind: string, recipient: string | null, subject: string | null, status: 'sent' | 'skipped' | 'failed', detail?: string) {
  await admin.from('email_log').insert({ kind, recipient, subject, status, detail: detail?.slice(0, 500) ?? null })
}

/** Wrap a handler: CORS preflight, JSON body, errors as JSON. */
export function serve(handler: (req: Request, body: Record<string, unknown>) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
    if (req.method !== 'POST') return fail('Use POST', 405)
    let body: Record<string, unknown> = {}
    try { body = await req.json() } catch { /* empty body is fine */ }
    try { return await handler(req, body) } catch (e) {
      console.error(e)
      return fail(e instanceof Error ? e.message : 'Something went wrong', 500)
    }
  })
}
