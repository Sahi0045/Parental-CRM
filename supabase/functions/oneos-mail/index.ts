// ONE OS emails through Resend.
//  From database triggers / cron (x-functions-secret): reply, member_added, approval_requested, approval_decided,
//    task_assigned, task_done, reminders, invite, app_update.
//  From the app, signed in (JWT): test, welcome, signin_alert.
//  From the app, signed out: signin_code (8-digit one-time code; never reveals whether an account exists).
// Every attempt is written to email_log_oneos.
import { serve, json, fail, fromDatabase, env, emailReady, admin } from '../_shared/core.ts'
import { resend } from '../_shared/resend.ts'
import { textToHtml } from '../_shared/layout.ts'
import { layout, plain, ist, NAME, type Mail, type Row } from './layout.ts'

const APP = (Deno.env.get('ONEOS_URL') ?? 'https://one-os-gamma.vercel.app').replace(/\/$/, '')
const FROM = Deno.env.get('EMAIL_FROM_ONEOS') || env.from
const ready = () => emailReady() && !!FROM
const PREFS_FOOTER = `You can change which emails you receive in ONE OS → Settings → Notifications.`

type Kind = 'reply' | 'member_added' | 'approval_requested' | 'approval_decided' | 'test' | 'welcome' | 'signin_code' | 'signin_alert'
  | 'task_assigned' | 'task_done' | 'reminder_task' | 'reminder_event' | 'reminder_approval' | 'invite' | 'app_update'
type Person = { id: string; email: string; name: string; prefs: Record<string, unknown> }

async function log(kind: Kind, workspace: string | null, recipient: string | null, subject: string | null, status: 'sent' | 'skipped' | 'failed', detail?: string, providerId?: string) {
  await admin.from('email_log_oneos').insert({ kind, workspace, recipient: recipient?.toLowerCase() ?? null, subject, status, detail: detail?.slice(0, 500) ?? null, provider_id: providerId ?? null })
}

async function send(kind: Kind, workspace: string | null, to: string, subject: string, m: Mail, replyTo?: string) {
  if (!ready()) { await log(kind, workspace, to, subject, 'skipped', 'Email isn’t set up yet (RESEND_API_KEY / EMAIL_FROM)'); return { ok: false as const, error: 'Email isn’t set up yet' } }
  const r = await resend<{ id: string }>('/emails', { body: { from: FROM, to: [to], subject, html: layout(m), text: plain(m), ...(replyTo ? { reply_to: replyTo } : env.replyTo ? { reply_to: env.replyTo } : {}) } })
  if (r.ok) { await log(kind, workspace, to, subject, 'sent', undefined, r.data.id); return { ok: true as const, id: r.data.id } }
  await log(kind, workspace, to, subject, 'failed', r.error)
  return { ok: false as const, error: r.error }
}

async function people(ids: string[]): Promise<Person[]> {
  const uniq = [...new Set(ids.filter(Boolean))]
  if (!uniq.length) return []
  const { data: profs } = await admin.from('profiles_oneos').select('id, name, prefs').in('id', uniq)
  const out: Person[] = []
  for (const id of uniq) {
    const { data } = await admin.auth.admin.getUserById(id)
    const email = data.user?.email
    if (!email) continue
    const p = profs?.find((x) => x.id === id)
    out.push({ id, email, name: p?.name || (data.user?.user_metadata?.name as string) || email.split('@')[0], prefs: (p?.prefs as Record<string, unknown>) ?? {} })
  }
  return out
}
const wants = (p: Person, key = 'email_alerts') => p.prefs[key] !== false
const first = (name: string) => name.split(' ')[0]

async function signedIn(req: Request) {
  const auth = req.headers.get('Authorization') ?? ''
  if (!auth.startsWith('Bearer ')) return null
  const { data } = await admin.auth.getUser(auth.slice(7))
  return data.user ?? null
}

/* ---------------- Inbox reply ---------------- */
async function reply(messageId: string) {
  const { data: m } = await admin.from('messages_oneos').select('*, threads_oneos(*)').eq('id', messageId).maybeSingle()
  if (!m || !m.from_me) return json({ skipped: 'not an outgoing message' })
  const t = m.threads_oneos as { workspace: string; contact_name: string; contact_email: string | null; subject: string; channel: string }
  const note = async (delivery_note: string, status = 'queued') => { await admin.from('messages_oneos').update({ status, delivery_note }).eq('id', messageId); return json({ status, note: delivery_note }) }
  if (t.channel !== 'Email') return note('WhatsApp sending isn’t connected yet — saved here.')
  if (!t.contact_email) return note(`Add ${t.contact_name}’s email to send this.`)
  if (!ready()) return note('Email isn’t set up yet — it will stay queued.')
  const [sender] = m.sent_by ? await people([m.sent_by]) : []
  const subject = t.subject ? (t.subject.startsWith('Re:') ? t.subject : `Re: ${t.subject}`) : `Message from ${sender?.name ?? 'ONE OS'}`
  const r = await send('reply', t.workspace, t.contact_email, subject, {
    title: subject, greeting: `Dear ${first(t.contact_name)},`, html: textToHtml(m.body), workspace: t.workspace,
    signoff: sender ? `Kind regards,\n${sender.name}\n${NAME[t.workspace] ?? ''}` : `Kind regards,\n${NAME[t.workspace] ?? 'ONE OS'}`,
    footer: `Sent by ${sender?.name ?? 'the team'} through ONE OS. Reply to this email to respond directly.`,
  }, sender?.email)
  return r.ok ? note('Sent by email.', 'sent') : note(`Couldn’t send: ${r.error}`.slice(0, 300), 'failed')
}

/* ---------------- Access ---------------- */
async function memberAdded(userId: string, workspace: string, role: string) {
  const [p] = await people([userId])
  if (!p) return json({ skipped: 'no email' })
  if (!wants(p)) { await log('member_added', workspace, p.email, null, 'skipped', 'Opted out'); return json({ skipped: 'opted out' }) }
  const ws = NAME[workspace] ?? workspace
  const r = await send('member_added', workspace, p.email, `You have been given access to ${ws}`, {
    title: `Welcome to ${ws}`, greeting: `Dear ${first(p.name)},`, workspace,
    intro: `You have been added to ${ws} in ONE OS. You can now see ${ws}’s workspace, its approvals, calendar and tasks.`,
    rows: [{ label: 'Workspace', value: ws }, { label: 'Your role', value: role }, { label: 'Sign in with', value: p.email }],
    cta: { label: `Open ${ws}`, href: `${APP}/sign-in` },
    after: 'Use the same account you use for the Jetsetterss studio. If you did not expect this, please contact your founder.',
    footer: PREFS_FOOTER,
  })
  return json({ sent: r.ok })
}

/* ---------------- Approvals ---------------- */
async function deciders(workspace: string, except?: string | null) {
  const { data } = await admin.from('members_oneos').select('user_id').or(`is_founder.eq.true,and(workspace.eq.${workspace},role.in.(Founder,Owner,Admin))`)
  return (await people((data ?? []).map((d) => d.user_id as string).filter((x) => x !== except))).filter((p) => wants(p))
}

async function approval(id: string, decided: boolean) {
  const { data: a } = await admin.from('approvals_oneos').select('*').eq('id', id).maybeSingle()
  if (!a) return fail('Approval not found', 404)
  const ws = NAME[a.workspace] ?? a.workspace
  const rows: Row[] = [{ label: 'Business', value: ws }, { label: 'Type', value: a.kind }, ...(a.amount_label ? [{ label: 'Amount', value: a.amount_label }] : []), { label: 'Requested', value: ist(a.created_at) }]
  if (decided) {
    if (!a.requested_by || a.requested_by === a.decided_by) return json({ skipped: 'decided by the requester' })
    const [req] = await people([a.requested_by]); const [by] = a.decided_by ? await people([a.decided_by]) : []
    if (!req || !wants(req)) return json({ skipped: 'requester opted out' })
    const verb = a.status === 'approved' ? 'approved' : 'declined'
    const r = await send('approval_decided', a.workspace, req.email, `Your request was ${verb}: ${a.title}`, {
      title: `Request ${verb}`, greeting: `Dear ${first(req.name)},`, workspace: a.workspace,
      intro: `${by?.name ?? 'Your founder'} has ${verb} your request “${a.title}”.${a.decision_note ? ` Note: “${a.decision_note}”` : ''}`,
      rows: [...rows, { label: 'Decision', value: a.status === 'approved' ? 'Approved' : 'Declined' }, { label: 'Decided', value: ist(a.decided_at) }],
      cta: { label: 'View approvals', href: `${APP}/approvals` }, footer: PREFS_FOOTER,
    })
    return json({ sent: r.ok })
  }
  const list = await deciders(a.workspace, a.requested_by)
  const [req] = a.requested_by ? await people([a.requested_by]) : []
  let sent = 0
  for (const p of list) {
    const r = await send('approval_requested', a.workspace, p.email, `Approval required: ${a.title}`, {
      title: 'Your approval is required', greeting: `Dear ${first(p.name)},`, workspace: a.workspace,
      intro: `${req?.name ?? 'A team member'} has requested your approval in ${ws}.`, rows: [{ label: 'Request', value: a.title }, ...rows],
      cta: { label: 'Review request', href: `${APP}/approvals` }, after: 'You can approve or decline from ONE OS on your phone or computer.', footer: PREFS_FOOTER,
    })
    if (r.ok) sent++
  }
  return json({ sent })
}

/* ---------------- Tasks ---------------- */
async function task(id: string, done: boolean) {
  const { data: t } = await admin.from('tasks_oneos').select('*').eq('id', id).maybeSingle()
  if (!t) return fail('Task not found', 404)
  const ws = NAME[t.workspace] ?? t.workspace
  const [assignee] = t.assignee_id ? await people([t.assignee_id]) : []
  const [creator] = t.created_by ? await people([t.created_by]) : []
  const rows: Row[] = [{ label: 'Task', value: t.title }, { label: 'Business', value: ws }, { label: 'Priority', value: t.priority }, { label: 'Due', value: ist(t.due_at) }]
  if (done) {
    if (!creator || !wants(creator)) return json({ skipped: 'creator opted out' })
    const r = await send('task_done', t.workspace, creator.email, `Task completed: ${t.title}`, {
      title: 'Task completed', greeting: `Dear ${first(creator.name)},`, workspace: t.workspace,
      intro: `${assignee?.name ?? 'The assignee'} has marked “${t.title}” as done.`, rows: [...rows, { label: 'Completed', value: ist(t.done_at) }],
      cta: { label: 'View tasks', href: `${APP}/tasks` }, footer: PREFS_FOOTER,
    })
    return json({ sent: r.ok })
  }
  if (!assignee || !wants(assignee)) return json({ skipped: 'assignee opted out' })
  const r = await send('task_assigned', t.workspace, assignee.email, `New task assigned: ${t.title}`, {
    title: 'A task has been assigned to you', greeting: `Dear ${first(assignee.name)},`, workspace: t.workspace,
    intro: `${creator?.name ?? 'Your team'} has assigned you a task in ${ws}.`, rows: [...rows, { label: 'Assigned by', value: creator?.name ?? '—' }],
    html: t.detail ? `<div style="margin:0 0 16px;padding:14px 16px;background:#F6F6F4;border-radius:12px;">${textToHtml(t.detail)}</div>` : '',
    cta: { label: 'Open task', href: `${APP}/tasks` }, after: t.due_at ? 'We will remind you a day before it is due.' : undefined, footer: PREFS_FOOTER,
  }, creator?.email)
  return json({ sent: r.ok })
}

/* ---------------- Reminders (cron, every 15 min) ---------------- */
async function reminders() {
  const now = Date.now(), iso = (ms: number) => new Date(ms).toISOString()
  let tasks = 0, events = 0, approvalsN = 0

  const { data: due } = await admin.from('tasks_oneos').select('*').eq('status', 'open').is('reminded_at', null).not('assignee_id', 'is', null)
    .not('due_at', 'is', null).lte('due_at', iso(now + 24 * 3600e3)).eq('is_sample', false).limit(50)
  for (const t of due ?? []) {
    await admin.from('tasks_oneos').update({ reminded_at: new Date().toISOString() }).eq('id', t.id)
    const [p] = await people([t.assignee_id])
    if (!p || !wants(p, 'reminders')) continue
    const overdue = new Date(t.due_at).getTime() < now
    const r = await send('reminder_task', t.workspace, p.email, `${overdue ? 'Overdue' : 'Due soon'}: ${t.title}`, {
      title: overdue ? 'A task is overdue' : 'A task is due soon', greeting: `Dear ${first(p.name)},`, workspace: t.workspace,
      intro: overdue ? `“${t.title}” was due ${ist(t.due_at)}.` : `This is a reminder that “${t.title}” is due ${ist(t.due_at)}.`,
      rows: [{ label: 'Business', value: NAME[t.workspace] ?? t.workspace }, { label: 'Priority', value: t.priority }, { label: 'Due', value: ist(t.due_at) }],
      cta: { label: 'Open task', href: `${APP}/tasks` }, footer: PREFS_FOOTER,
    })
    if (r.ok) tasks++
  }

  const { data: evs } = await admin.from('events_oneos').select('*').is('reminded_at', null).eq('is_sample', false)
    .gte('starts_at', iso(now + 5 * 60e3)).lte('starts_at', iso(now + 45 * 60e3)).limit(50)
  for (const e of evs ?? []) {
    await admin.from('events_oneos').update({ reminded_at: new Date().toISOString() }).eq('id', e.id)
    const [p] = await people([e.owner_id])
    if (!p || !wants(p, 'reminders')) continue
    const mins = Math.max(1, Math.round((new Date(e.starts_at).getTime() - now) / 60e3))
    const r = await send('reminder_event', e.workspace, p.email, `Starting in ${mins} min: ${e.title}`, {
      title: `Your meeting starts in ${mins} minutes`, greeting: `Dear ${first(p.name)},`, workspace: e.workspace === 'personal' ? undefined : e.workspace,
      intro: `This is a reminder for “${e.title}”.`,
      rows: [{ label: 'Starts', value: ist(e.starts_at) }, { label: 'Length', value: `${e.minutes} minutes` }, ...(e.location ? [{ label: 'Where', value: e.location }] : []), ...(e.people?.length ? [{ label: 'With', value: e.people.join(', ') }] : [])],
      cta: { label: 'Open calendar', href: `${APP}/calendar` }, footer: PREFS_FOOTER,
    })
    if (r.ok) events++
  }

  const { data: waiting } = await admin.from('approvals_oneos').select('*').eq('status', 'pending').eq('is_sample', false)
    .lte('created_at', iso(now - 24 * 3600e3)).or(`reminded_at.is.null,reminded_at.lte."${iso(now - 24 * 3600e3)}"`).limit(100)
  if (waiting?.length) {
    const byPerson = new Map<string, { p: Person; items: typeof waiting }>()
    for (const a of waiting) {
      for (const p of await deciders(a.workspace, a.requested_by)) {
        if (!wants(p, 'reminders')) continue
        const x = byPerson.get(p.id) ?? { p, items: [] as typeof waiting }; x.items.push(a); byPerson.set(p.id, x)
      }
    }
    await admin.from('approvals_oneos').update({ reminded_at: new Date().toISOString() }).in('id', waiting.map((a) => a.id))
    for (const { p, items } of byPerson.values()) {
      const n = items.length
      const r = await send('reminder_approval', null, p.email, `${n} approval${n === 1 ? '' : 's'} awaiting your decision`, {
        title: `${n} approval${n === 1 ? ' is' : 's are'} still waiting`, greeting: `Dear ${first(p.name)},`,
        intro: `The following request${n === 1 ? ' has' : 's have'} been waiting for more than a day.`,
        rows: items.slice(0, 10).map((a) => ({ label: `${NAME[a.workspace] ?? a.workspace} · ${a.kind}`, value: `${a.title}${a.amount_label ? ` (${a.amount_label})` : ''}` })),
        cta: { label: 'Review approvals', href: `${APP}/approvals` }, footer: PREFS_FOOTER,
      })
      if (r.ok) approvalsN++
    }
  }
  return json({ tasks, events, approvals: approvalsN })
}

/* ---------------- Invitations ---------------- */
async function invite(id: string) {
  const { data: i } = await admin.from('invites_oneos').select('*').eq('id', id).maybeSingle()
  if (!i || i.status !== 'pending') return json({ skipped: 'not open' })
  const ws = NAME[i.workspace] ?? i.workspace
  const [by] = i.invited_by ? await people([i.invited_by]) : []
  const greet = i.name ? `Dear ${first(i.name)},` : 'Hello,'
  const r = await send('invite', i.workspace, i.email, `${by?.name ?? 'Your founder'} invited you to join ${ws} on ONE OS`, {
    title: `You are invited to join ${ws}`, greeting: greet, workspace: i.workspace,
    intro: `${by?.name ?? 'The founder'} has invited you to join ${ws} on ONE OS, where the team shares tasks, approvals, calendar and messages.`,
    rows: [{ label: 'Business', value: ws }, { label: 'Your role', value: i.role }, { label: 'Invited by', value: by?.name ?? '—' }, { label: 'Valid until', value: ist(i.expires_at) }],
    cta: { label: 'Accept invitation', href: `${APP}/join/${i.token}` },
    after: 'You will choose your own password and confirm your email with a 6-digit code. If you already have a Jetsetterss studio account, sign in with it instead and the invitation is applied automatically.',
    footer: 'You are receiving this because someone invited this email address to ONE OS. If you were not expecting it, you can ignore this email.',
  }, by?.email)
  return json({ sent: r.ok })
}

/* ---------------- New Android app version ---------------- */
async function appUpdate(id: string) {
  const { data: r } = await admin.from('app_releases_oneos').select('*').eq('id', id).maybeSingle()
  if (!r) return json({ skipped: 'no release' })
  if (r.notified_at) return json({ skipped: 'already sent' })
  await admin.from('app_releases_oneos').update({ notified_at: new Date().toISOString() }).eq('id', id)
  const { data: mem } = await admin.from('members_oneos').select('user_id')
  const list = await people((mem ?? []).map((m) => m.user_id as string))
  const notes = String(r.notes ?? '').split('\n').map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)
  if (!String(r.apk_url).startsWith(`${APP}/`)) return json({ skipped: 'download link is not on the ONE OS site' })
  const apk = `${r.apk_url}?v=${r.version}`
  const size = r.size_bytes ? `${(Number(r.size_bytes) / 1048576).toFixed(1)} MB` : ''
  let sent = 0
  for (const p of list) {
    if (!wants(p, 'app_updates')) { await log('app_update', null, p.email, null, 'skipped', 'Turned off app update emails'); continue }
    const res = await send('app_update', null, p.email, `ONE OS ${r.version} for Android is ready to install`, {
      title: `ONE OS ${r.version} is available`, greeting: `Dear ${first(p.name)},`,
      intro: 'A new version of the ONE OS Android app is ready. Download it on your phone and install it over the current app — you stay signed in and nothing is lost.',
      html: notes.length ? `<p style="margin:0 0 8px;font-size:15px;font-weight:500;color:#1F1F1F;">What’s new</p><ul style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.65;color:#3A3A3A;">${notes.map((n) => `<li>${n.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))}</li>`).join('')}</ul>` : '',
      rows: [{ label: 'Version', value: r.version }, { label: 'Released', value: ist(r.created_at) }, ...(size ? [{ label: 'Download size', value: size }] : [])],
      cta: { label: 'Download the update', href: apk },
      text: notes.length ? `What’s new\n${notes.map((n) => `- ${n}`).join('\n')}` : undefined,
      after: `On your phone: tap the button, open the downloaded file and choose Update. If Android asks, allow installs from your browser. You can also get it any time at ${APP}/download.`,
      footer: 'You are receiving this because you are on a ONE OS team. You can turn off app update emails in ONE OS → Settings → Notifications.',
      apps: false,
    })
    if (res.ok) sent++
  }
  return json({ sent, of: list.length })
}

/* ---------------- Account emails ---------------- */
async function signinCode(emailRaw: string) {
  const email = emailRaw.trim().toLowerCase()
  const generic = json({ ok: true, message: 'If an account uses this email, a sign-in code is on its way.' })
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('Enter a valid email address')
  const since = (ms: number) => new Date(Date.now() - ms).toISOString()
  const { count: recent } = await admin.from('email_log_oneos').select('id', { count: 'exact', head: true }).eq('kind', 'signin_code').eq('recipient', email).gte('created_at', since(60e3))
  if ((recent ?? 0) > 0) return json({ ok: false, error: 'Please wait a minute before asking for another code.' })
  const { count: hour } = await admin.from('email_log_oneos').select('id', { count: 'exact', head: true }).eq('kind', 'signin_code').eq('recipient', email).gte('created_at', since(3600e3))
  if ((hour ?? 0) >= 5) return json({ ok: false, error: 'Too many codes requested. Try again in an hour.' })
  // Signed-out requests across all addresses: stops a script from mailing every account or filling the log.
  const { count: all } = await admin.from('email_log_oneos').select('id', { count: 'exact', head: true }).eq('kind', 'signin_code').gte('created_at', since(600e3))
  if ((all ?? 0) >= 40) return json({ ok: false, error: 'Lots of sign-in codes are being requested right now. Please try again in a few minutes.' })
  const { data: uid } = await admin.rpc('account_id_oneos', { p_email: email })
  if (!uid) { await log('signin_code', null, email, null, 'skipped', 'No account'); return generic }
  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email })
  const code = (data?.properties as { email_otp?: string } | undefined)?.email_otp
  if (error || !code) { await log('signin_code', null, email, null, 'failed', error?.message ?? 'No code generated'); return json({ ok: false, error: 'Couldn’t create a code. Try again.' }) }
  const [p] = await people([uid as string])
  await send('signin_code', null, email, `${code} is your ONE OS sign-in code`, {
    title: 'Your sign-in code', greeting: `Dear ${first(p?.name ?? email.split('@')[0])},`,
    intro: 'Enter this code in ONE OS to sign in. It expires in one hour and can be used once.', code,
    after: 'If you did not try to sign in, you can ignore this email — your account is safe. Someone may have typed your address by mistake.',
    footer: 'This code was requested from the ONE OS sign-in page.',
  })
  return generic
}

async function welcome(req: Request) {
  const u = await signedIn(req)
  if (!u?.email) return fail('Sign in first', 401)
  const { count } = await admin.from('email_log_oneos').select('id', { count: 'exact', head: true }).eq('kind', 'welcome').eq('recipient', u.email.toLowerCase()).eq('status', 'sent')
  if ((count ?? 0) > 0) return json({ skipped: 'already welcomed' })
  const name = (u.user_metadata?.name as string) || u.email.split('@')[0]
  const r = await send('welcome', 'hq', u.email, 'Welcome to ONE OS', {
    title: 'Welcome to ONE OS', greeting: `Dear ${first(name)},`,
    intro: 'Your ONE OS account has been created. One sign-in now opens every business you belong to — NivixPe, Jetsetterss, Vimex and Dine Space — with the right role in each.',
    rows: [{ label: 'Account', value: u.email }, { label: 'Created', value: ist(u.created_at) }],
    html: `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#3A3A3A;">Next steps:</p>
      <ol style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.7;color:#3A3A3A;"><li>Set up your workspaces (the first account becomes the founder).</li><li>Add your team in Settings → People and access.</li><li>Turn on the emails you want in Settings → Notifications.</li></ol>`,
    cta: { label: 'Open ONE OS', href: APP }, after: 'This account also works in the Jetsetterss studio.',
    footer: 'You are receiving this because an account was created with this email address.',
  })
  return json({ sent: r.ok })
}

async function signinAlert(req: Request, device: string) {
  const u = await signedIn(req)
  if (!u?.email) return fail('Sign in first', 401)
  const [p] = await people([u.id])
  if (p && p.prefs.signin_alerts === false) return json({ skipped: 'opted out' })
  const { count } = await admin.from('email_log_oneos').select('id', { count: 'exact', head: true }).eq('kind', 'signin_alert').eq('recipient', u.email.toLowerCase()).gte('created_at', new Date(Date.now() - 10 * 60e3).toISOString())
  if ((count ?? 0) > 0) return json({ skipped: 'recently alerted' })
  const r = await send('signin_alert', 'hq', u.email, 'New sign-in to your ONE OS account', {
    title: 'New sign-in to your account', greeting: `Dear ${first(p?.name ?? u.email.split('@')[0])},`,
    intro: 'Your ONE OS account was just signed in to.', rows: [{ label: 'When', value: ist(new Date().toISOString()) }, { label: 'Device', value: device.slice(0, 60) || 'Unknown device' }, { label: 'Account', value: u.email }],
    after: 'If this was you, no action is needed. If not, reset your password straight away and sign out of other devices from ONE OS → Profile → Security.',
    cta: { label: 'Review security', href: `${APP}/profile/security` },
    footer: 'Security alerts can be turned off in ONE OS → Settings → Notifications.',
  })
  return json({ sent: r.ok })
}

async function test(req: Request) {
  const u = await signedIn(req)
  if (!u) return fail('Sign in first', 401)
  const { data: f } = await admin.from('members_oneos').select('user_id').eq('user_id', u.id).eq('is_founder', true).maybeSingle()
  if (!f) return fail('Only the founder can send a test email', 403)
  if (!ready()) { await log('test', 'hq', u.email ?? null, 'Test', 'skipped', 'Email isn’t set up yet'); return json({ ok: false, error: 'Email isn’t set up yet. Add RESEND_API_KEY and EMAIL_FROM to the project’s function secrets.' }) }
  const r = await send('test', 'hq', u.email!, 'ONE OS email is working', {
    title: 'Email is working', greeting: 'Dear founder,', intro: 'This test confirms that ONE OS can send email from your domain. Replies, access, approvals, tasks and reminders will arrive in this format.',
    rows: [{ label: 'Sent', value: ist(new Date().toISOString()) }, { label: 'From', value: FROM }], cta: { label: 'Open ONE OS', href: APP },
    footer: 'You requested this test from ONE OS → Settings.',
  })
  return json(r.ok ? { ok: true, to: u.email } : { ok: false, error: r.error })
}

serve(async (req, body) => {
  const kind = String(body.kind ?? '') as Kind | 'reminders'
  if (kind === 'signin_code') return signinCode(String(body.email ?? ''))
  if (kind === 'test') return test(req)
  if (kind === 'welcome') return welcome(req)
  if (kind === 'signin_alert') return signinAlert(req, String(body.device ?? ''))
  if (!fromDatabase(req)) return fail('Not allowed', 401)
  switch (kind) {
    case 'reply': return reply(String(body.message_id ?? ''))
    case 'member_added': return memberAdded(String(body.user_id ?? ''), String(body.workspace ?? ''), String(body.role ?? 'Member'))
    case 'approval_requested': return approval(String(body.approval_id ?? ''), false)
    case 'approval_decided': return approval(String(body.approval_id ?? ''), true)
    case 'task_assigned': return task(String(body.task_id ?? ''), false)
    case 'task_done': return task(String(body.task_id ?? ''), true)
    case 'reminders': return reminders()
    case 'invite': return invite(String(body.invite_id ?? ''))
    case 'app_update': return appUpdate(String(body.release_id ?? ''))
    default: return fail('Unknown kind')
  }
})
