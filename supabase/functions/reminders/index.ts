// Follow-up reminders: leads whose follow-up time has come. pg_cron calls this every 5 minutes.
// Goes to the assigned person, or to the person who set it up when nobody is assigned.
import { serve, json, fail, fromDatabase, env, emailReady, admin, log } from '../_shared/core.ts'
import { sendOne } from '../_shared/resend.ts'
import { layout, plain } from '../_shared/layout.ts'

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })

serve(async (req) => {
  if (!fromDatabase(req)) return fail('Not allowed', 401)
  const { data: due } = await admin.from('leads').select('*')
    .lte('follow_up_at', new Date().toISOString()).is('reminded_at', null).eq('lost', false).limit(50)
  let sent = 0
  for (const l of due ?? []) {
    // mark first so a slow send can't make the next run send it twice
    await admin.from('leads').update({ reminded_at: new Date().toISOString() }).eq('id', l.id)
    const toId = l.advisor_id ?? l.created_by
    const { data: p } = toId ? await admin.from('profiles').select('email, name, role, notify_email').eq('id', toId).maybeSingle() : { data: null }
    const subject = `Reminder: follow up with ${l.name}`
    if (!p?.email) continue
    if (!p.notify_email) { await log('reminder', p.email, subject, 'skipped', 'Email notifications are off'); continue }
    if (!emailReady()) { await log('reminder', p.email, subject, 'skipped', 'Email not set up'); continue }
    const content = {
      title: `Time to follow up with ${l.name}`,
      intro: l.follow_up_note || `You asked to be reminded at ${when(l.follow_up_at)}.`,
      rows: [
        { label: 'Stage', value: l.stage },
        { label: 'Next step', value: l.next },
        ...(l.phone ? [{ label: 'WhatsApp', value: l.phone, href: `https://wa.me/${String(l.phone).replace(/\D/g, '')}` }] : []),
      ],
      cta: { label: 'Open the lead', href: env.appUrl + (p.role === 'advisor' ? '/app/leads' : `/leads/${l.id}`) },
    }
    const r = await sendOne({ to: p.email, subject, html: layout({ ...content, preheader: content.intro }), text: plain(content) })
    await log('reminder', p.email, subject, r.ok ? 'sent' : 'failed', r.ok ? undefined : r.error)
    if (r.ok) sent++
    // the team also sees it in the app
    await admin.from('notifications').insert({ kind: 'Leads', icon: 'calendar', tone: 'white', title: `Follow up with ${l.name}`, sub: l.follow_up_note || l.next, link: `/leads/${l.id}`, recipient_id: toId })
  }
  // Tasks whose due time has come
  const { data: tasks } = await admin.from('tasks').select('*, leads(name), squads(name)')
    .lte('due_at', new Date().toISOString()).is('reminded_at', null).neq('status', 'done').limit(50)
  for (const t of tasks ?? []) {
    await admin.from('tasks').update({ reminded_at: new Date().toISOString() }).eq('id', t.id)
    const toId = t.assignee_id ?? t.created_by
    const { data: p } = toId ? await admin.from('profiles').select('email, role, notify_email').eq('id', toId).maybeSingle() : { data: null }
    const subject = `Due now: ${t.title}`
    if (toId) await admin.from('notifications').insert({ kind: 'Other', icon: 'check', tone: 'white', title: `Task due: ${t.title}`, sub: t.notes || (t.leads?.name ? `Lead · ${t.leads.name}` : 'Open your tasks'), link: '/tasks', recipient_id: toId })
    if (!p?.email) continue
    if (!p.notify_email) { await log('reminder', p.email, subject, 'skipped', 'Email notifications are off'); continue }
    if (!emailReady()) { await log('reminder', p.email, subject, 'skipped', 'Email not set up'); continue }
    const content = {
      title: `Due now: ${t.title}`,
      intro: t.notes || 'This task is due. Mark it done when it’s finished so the team can see.',
      rows: [
        { label: 'Priority', value: t.priority === 'high' ? 'High' : t.priority === 'low' ? 'Low' : 'Normal' },
        ...(t.leads?.name ? [{ label: 'Lead', value: t.leads.name }] : []),
        ...(t.squads?.name ? [{ label: 'Squad', value: t.squads.name }] : []),
      ],
      cta: { label: 'Open my tasks', href: env.appUrl + (p.role === 'advisor' ? '/app' : '/tasks') },
    }
    const r = await sendOne({ to: p.email, subject, html: layout({ ...content, preheader: content.intro }), text: plain(content) })
    await log('reminder', p.email, subject, r.ok ? 'sent' : 'failed', r.ok ? undefined : r.error)
    if (r.ok) sent++
  }
  return json({ due: (due?.length ?? 0) + (tasks?.length ?? 0), sent })
})
