// Resend API: single and batch emails, contacts, segments and broadcasts.
// Resend allows a few requests a second, so calls retry on 429 with a short back-off.
import { env } from './core.ts'

const API = 'https://api.resend.com'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export type ResendResult<T = Record<string, unknown>> = { ok: true; data: T } | { ok: false; status: number; error: string }

export async function resend<T = Record<string, unknown>>(path: string, init: { method?: string; body?: unknown } = {}): Promise<ResendResult<T>> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(API + path, {
      method: init.method ?? 'POST',
      headers: { Authorization: `Bearer ${env.resendKey}`, 'Content-Type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    })
    if (res.status === 429) { await sleep(600 * (attempt + 1)); continue }
    const text = await res.text()
    let data: unknown = {}
    try { data = text ? JSON.parse(text) : {} } catch { data = { message: text } }
    if (!res.ok) {
      const msg = (data as { message?: string; error?: string }).message ?? (data as { error?: string }).error ?? res.statusText
      return { ok: false, status: res.status, error: String(msg) }
    }
    return { ok: true, data: data as T }
  }
  return { ok: false, status: 429, error: 'Resend rate limit: try again in a minute' }
}

export type Mail = { to: string; subject: string; html: string; text: string }
const withSender = (m: Mail) => ({ from: env.from, to: [m.to], subject: m.subject, html: m.html, text: m.text, ...(env.replyTo ? { reply_to: env.replyTo } : {}) })

export const sendOne = (m: Mail) => resend<{ id: string }>('/emails', { body: withSender(m) })

/** Up to 100 emails per call; returns one result per chunk. */
export async function sendMany(mails: Mail[]) {
  const results: ResendResult[] = []
  for (let i = 0; i < mails.length; i += 100) {
    results.push(await resend('/emails/batch', { body: mails.slice(i, i + 100).map(withSender) }))
  }
  return results
}

/** Find or create a segment by name; returns its id. */
export async function ensureSegment(name: string, knownId?: string | null): Promise<ResendResult<{ id: string }>> {
  if (knownId) return { ok: true, data: { id: knownId } }
  return resend<{ id: string }>('/segments', { body: { name } })
}

/** Create the contact in the segment, or add an existing contact to it. */
export async function addToSegment(segmentId: string, email: string, firstName: string) {
  const created = await resend('/contacts', { body: { email, first_name: firstName || undefined, segments: [{ id: segmentId }] } })
  if (created.ok) return created
  if (created.status === 409 || created.status === 422 || /exist/i.test(created.error)) {
    return resend(`/contacts/${encodeURIComponent(email)}/segments/${segmentId}`, { method: 'POST' })
  }
  return created
}

export function createBroadcast(input: { segmentId: string; subject: string; html: string; text: string; name: string; scheduledAt?: string | null }) {
  return resend<{ id: string }>('/broadcasts', {
    body: {
      segment_id: input.segmentId, from: env.from, subject: input.subject, html: input.html, text: input.text, name: input.name,
      ...(env.replyTo ? { reply_to: env.replyTo } : {}),
      send: true, ...(input.scheduledAt ? { scheduled_at: input.scheduledAt } : {}),
    },
  })
}
