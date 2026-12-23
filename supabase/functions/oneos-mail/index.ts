// ONE OS emails through Resend.
// Called by database triggers (x-functions-secret) for: inbox replies, people added to a workspace, approval requests
// and decisions. The founder can also call it from the app (signed in) to send a test email to themself.
// Uses the shared Resend client; every attempt is written to email_log_oneos.
import { serve, json, fail, fromDatabase, env, emailReady, admin } from '../_shared/core.ts'
import { resend } from '../_shared/resend.ts'
import { textToHtml } from '../_shared/layout.ts'
import { layout, plain, NAME, type Row } from './layout.ts'

const APP = (Deno.env.get('ONEOS_URL') ?? 'https://one-os-gamma.vercel.app').replace(/\/$/, '')
/** Optional ONE OS sender, e.g. "ONE OS <oneos@yourdomain.com>". Falls back to EMAIL_FROM. */
const FROM = Deno.env.get('EMAIL_FROM_ONEOS') || env.from
const ready = () => emailReady() && !!FROM

type Kind = 'reply' | 'member_added' | 'approval_requested' | 'approval_decided' | 'test'
type Mail = { to: string; subject: string; html: string; text: string; replyTo?: string }

async function log(kind: Kind, workspace: string | null, recipient: string | null, subject: string | null, status: 'sent' | 'skipped' | 'failed', detail?: string, providerId?: string) {
  await admin.from('email_log_oneos').insert({ kind, workspace, recipient, subject, status, detail: detail?.slice(0, 500) ?? null, provider_id: providerId ?? null })
}

async function send(kind: Kind, workspace: string | null, m: Mail) {
  if (!ready()) { await log(kind, workspace, m.to, m.subject, 'skipped', 'Email isn’t set up yet (RESEND_API_KEY / EMAIL_FROM)'); return { ok: false as const, error: 'Email isn’t set up yet' } }
  const r = await resend<{ id: string }>('/emails', { body: { from: FROM, to: [m.to], subject: m.subject, html: m.html, text: m.text, ...(m.replyTo ? { reply_to: m.replyTo } : env.replyTo ? { reply_to: env.replyTo } : {}) } })
  if (r.ok) { await log(kind, workspace, m.to, m.subject, 'sent', undefined, r.data.id); return { ok: true as const, id: r.data.id } }
  await log(kind, workspace, m.to, m.subject, 'failed', r.error)
  return { ok: false as const, error: r.error }
}

/** Email + name + whether they want ONE OS emails, for a set of user ids. */
async function people(ids: string[]) {
  const out: { id: string; email: string; name: string; wants: boolean }[] = []
  const { data: profs } = await admin.from('profiles_oneos').select('id, name, prefs').in('id', ids)
  for (const id of ids) {
    const { data } = await admin.auth.admin.getUserById(id)
    const email = data.user?.email
    if (!email) continue
    const p = profs?.find((x) => x.id === id)
    out.push({ id, email, name: p?.name || (data.user?.user_metadata?.name as string) || email.split('@')[0], wants: (p?.prefs as { email_alerts?: boolean } | null)?.email_alerts !== false })
  }
  return out
}

async function reply(messageId: string) {
  const { data: m } = await admin.from('messages_oneos').select('*, threads_oneos(*)').eq('id', messageId).maybeSingle()
  if (!m || !m.from_me) return json({ skipped: 'not an outgoing message' })
  const t = m.threads_oneos as { workspace: string; contact_name: string; contact_email: string | null; subject: string; channel: string }
  const note = async (delivery_note: string, status = 'queued') => { await admin.from('messages_oneos').update({ status, delivery_note }).eq('id', messageId); return json({ status, note: delivery_note }) }
  if (t.channel !== 'Email') return note('WhatsApp sending isn’t connected yet — saved here.')
  if (!t.contact_email) return note(`Add ${t.contact_name}’s email to send this.`)
  if (!ready()) return note('Email isn’t set up yet — it will stay queued.')
  const sender = m.sent_by ? (await people([m.sent_by]))[0] : undefined
  const subject = t.subject ? (t.subject.startsWith('Re:') ? t.subject : `Re: ${t.subject}`) : `Message from ${sender?.name ?? 'ONE OS'}`
  const sign = sender ? `\n\n— ${sender.name}` : ''
  const res = await send('reply', t.workspace, {
    to: t.contact_email, subject, replyTo: sender?.email,
    html: layout({ title: subject, html: textToHtml(m.body + sign), workspace: t.workspace, footer: `Sent from ONE OS by ${sender?.name ?? 'the team'} · ${NAME[t.workspace] ?? ''}. Reply to this email to answer.` }),
    text: m.body + sign,
  })
  return res.ok ? note('Sent by email.', 'sent') : note(`Couldn’t send: ${res.error}`.slice(0, 300), 'failed')
}

async function memberAdded(userId: string, workspace: string, role: string) {
  const [p] = await people([userId])
  if (!p) return json({ skipped: 'no email' })
  if (!p.wants) { await log('member_added', workspace, p.email, null, 'skipped', 'Turned off ONE OS emails'); return json({ skipped: 'opted out' }) }
  const ws = NAME[workspace] ?? workspace
  const content = { title: `You now have access to ${ws}`, intro: `You were added to ${ws} in ONE OS as ${role}. Sign in with the same account you use for the Jetsetterss studio.`, rows: [{ label: 'Workspace', value: ws }, { label: 'Role', value: role }], cta: { label: `Open ${ws}`, href: `${APP}/sign-in` } }
  const r = await send('member_added', workspace, { to: p.email, subject: content.title, html: layout({ ...content, workspace }), text: plain(content) })
  return json({ sent: r.ok })
}

async function approval(id: string, decided: boolean) {
  const { data: a } = await admin.from('approvals_oneos').select('*').eq('id', id).maybeSingle()
  if (!a) return fail('Approval not found', 404)
  const ws = NAME[a.workspace] ?? a.workspace
  const rows: Row[] = [{ label: 'Business', value: ws }, { label: 'Type', value: a.kind }, ...(a.amount_label ? [{ label: 'Amount', value: a.amount_label }] : [])]

  if (decided) {
    if (!a.requested_by || a.requested_by === a.decided_by) return json({ skipped: 'decided by the requester' })
    const [req] = await people([a.requested_by]); const [by] = a.decided_by ? await people([a.decided_by]) : []
    if (!req?.wants) return json({ skipped: 'requester opted out' })
    const verb = a.status === 'approved' ? 'Approved' : 'Declined'
    const content = { title: `${verb}: ${a.title}`, intro: `${by?.name ?? 'Your founder'} ${a.status} your request${a.decision_note ? ` — “${a.decision_note}”` : '.'}`, rows, cta: { label: 'Open approvals', href: `${APP}/approvals` } }
    const r = await send('approval_decided', a.workspace, { to: req.email, subject: content.title, html: layout({ ...content, workspace: a.workspace }), text: plain(content) })
    return json({ sent: r.ok })
  }

  const { data: deciders } = await admin.from('members_oneos').select('user_id, workspace, role, is_founder')
    .or(`is_founder.eq.true,and(workspace.eq.${a.workspace},role.in.(Founder,Owner,Admin))`)
  const ids = [...new Set((deciders ?? []).map((d) => d.user_id as string))].filter((x) => x !== a.requested_by)
  const list = (await people(ids)).filter((p) => p.wants)
  if (!list.length) return json({ sent: 0, reason: 'nobody to notify' })
  const [req] = a.requested_by ? await people([a.requested_by]) : []
  const content = { title: `Approval needed: ${a.title}`, intro: `${req?.name ?? 'Someone'} asked for your sign-off in ${ws}.`, rows, cta: { label: 'Review in ONE OS', href: `${APP}/approvals` } }
  let sent = 0
  for (const p of list) { const r = await send('approval_requested', a.workspace, { to: p.email, subject: content.title, html: layout({ ...content, workspace: a.workspace }), text: plain(content) }); if (r.ok) sent++ }
  return json({ sent })
}

async function test(req: Request) {
  const auth = req.headers.get('Authorization') ?? ''
  const { data } = await admin.auth.getUser(auth.replace(/^Bearer /, ''))
  const uid = data.user?.id
  if (!uid) return fail('Sign in first', 401)
  const { data: f } = await admin.from('members_oneos').select('user_id').eq('user_id', uid).eq('is_founder', true).maybeSingle()
  if (!f) return fail('Only the founder can send a test email', 403)
  if (!ready()) { await log('test', 'hq', data.user?.email ?? null, 'Test', 'skipped', 'Email isn’t set up yet'); return json({ ok: false, error: 'Email isn’t set up yet. Add RESEND_API_KEY and EMAIL_FROM to the project’s function secrets.' }) }
  const content = { title: 'ONE OS email is working', intro: 'This is a test from Settings. Replies, access and approval emails will look like this.', cta: { label: 'Open ONE OS', href: APP } }
  const r = await send('test', 'hq', { to: data.user!.email!, subject: content.title, html: layout(content), text: plain(content) })
  return json(r.ok ? { ok: true, to: data.user!.email } : { ok: false, error: r.error })
}

serve(async (req, body) => {
  const kind = String(body.kind ?? '') as Kind
  if (kind === 'test') return test(req)
  if (!fromDatabase(req)) return fail('Not allowed', 401)
  switch (kind) {
    case 'reply': return reply(String(body.message_id ?? ''))
    case 'member_added': return memberAdded(String(body.user_id ?? ''), String(body.workspace ?? ''), String(body.role ?? 'Member'))
    case 'approval_requested': return approval(String(body.approval_id ?? ''), false)
    case 'approval_decided': return approval(String(body.approval_id ?? ''), true)
    default: return fail('Unknown kind')
  }
})
