// Morning summary email, 9:00 IST, to everyone with email notifications on.
// Called by pg_cron (x-functions-secret) for everyone, or by a signed-in person to send their own now.
// Quiet days (nothing new, nothing due) send nothing.
import { serve, json, fail, fromDatabase, caller, env, emailReady, admin, log } from '../_shared/core.ts'
import { sendOne } from '../_shared/resend.ts'
import { layout, plain, type Row } from '../_shared/layout.ts'

type Profile = { id: string; email: string; name: string; role: string }
const inr = (n: number) => '₹' + n.toLocaleString('en-IN')
const EARLY = ['New enquiry', 'Contacted', 'Quote sent']

async function summaryFor(p: Profile, since: string) {
  const isTeam = p.role === 'team'
  let leadsQ = admin.from('leads').select('id, name, stage, value, created_at, advisor_id, next').eq('lost', false)
  if (!isTeam) leadsQ = leadsQ.eq('advisor_id', p.id)
  const { data: leads = [] } = await leadsQ
  let squadsQ = admin.from('squads').select('id, name, seats, status, host_id, dates, travellers(paid)').not('status', 'in', '(Travelled,Travelling)')
  if (!isTeam) squadsQ = squadsQ.eq('host_id', p.id)
  const { data: squads = [] } = await squadsQ
  const endOfToday = new Date(); endOfToday.setUTCHours(18, 29, 59, 999) // end of today in IST
  const { data: myTasks } = await admin.from('tasks').select('title, due_at').eq('assignee_id', p.id).neq('status', 'done')
  const tasksDue = (myTasks ?? []).filter((t) => t.due_at && t.due_at <= endOfToday.toISOString())
  const overdue = tasksDue.filter((t) => t.due_at! < new Date().toISOString())
  const apps = isTeam ? ((await admin.from('advisor_applications').select('id').gte('created_at', since)).data ?? []) : []

  const fresh = (leads ?? []).filter((l) => l.created_at >= since)
  const open = (leads ?? []).filter((l) => EARLY.includes(l.stage))
  const quoted = (leads ?? []).filter((l) => l.stage === 'Quote sent')
  const seatsLeft = (squads ?? []).reduce((a, s) => a + Math.max(s.seats - (s.travellers?.length ?? 0), 0), 0)
  const depositsDue = (squads ?? []).reduce((a, s) => a + (s.travellers ?? []).filter((t: { paid: boolean }) => !t.paid).length, 0)

  const rows: Row[] = [
    { label: 'Your tasks due today', value: `${tasksDue.length}${overdue.length ? ` · ${overdue.length} overdue` : ''}`, href: `${env.appUrl}${isTeam ? '/tasks' : '/app'}` },
    { label: 'New leads since yesterday', value: String(fresh.length), href: `${env.appUrl}${isTeam ? '/leads' : '/app/leads'}` },
    { label: 'Leads to follow up', value: String(open.length) },
    { label: 'Quotes waiting for a reply', value: `${quoted.length}${quoted.length ? ` · ${inr(quoted.reduce((a, l) => a + l.value, 0))}` : ''}` },
    { label: isTeam ? 'Seats left on open squads' : 'Seats left on your squads', value: String(seatsLeft), href: `${env.appUrl}${isTeam ? '/squads' : '/app/share'}` },
    { label: 'Deposits still due', value: String(depositsDue) },
    ...(isTeam ? [{ label: 'New advisor applications', value: String(apps.length), href: `${env.appUrl}/advisors` }] : []),
  ]
  const busy = fresh.length + open.length + depositsDue + apps.length + tasksDue.length > 0
  const names = fresh.slice(0, 5).map((l) => l.name).join(', ')
  const taskLine = tasksDue.length ? ` Due today: ${tasksDue.slice(0, 3).map((t) => t.title).join(', ')}${tasksDue.length > 3 ? '…' : ''}.` : ''
  return { busy, rows, intro: (fresh.length ? `New since yesterday: ${names}${fresh.length > 5 ? ` and ${fresh.length - 5} more` : ''}.` : 'Here’s where things stand this morning.') + taskLine }
}

serve(async (req) => {
  const db = fromDatabase(req)
  const me = db ? null : await caller(req)
  if (!db && !me) return fail('Not allowed', 401)

  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  const { data: people } = db
    ? await admin.from('profiles').select('id, email, name, role').eq('notify_email', true)
    : await admin.from('profiles').select('id, email, name, role').eq('id', me!.id)
  if (!emailReady()) { await log('summary', me?.email ?? null, 'Daily summary', 'skipped', 'Email not set up'); return json({ sent: 0, reason: 'Email isn’t set up yet' }) }

  const day = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })
  let sent = 0, quiet = 0
  for (const p of (people ?? []) as Profile[]) {
    if (!p.email) continue
    const s = await summaryFor(p, since)
    if (!s.busy && db) { quiet++; continue } // nothing to say: skip on the scheduled run
    const first = p.name.split(' ')[0] || 'there'
    const content = { title: `Good morning, ${first}`, intro: s.intro, rows: s.rows, cta: { label: 'Open the studio', href: env.appUrl + (p.role === 'team' ? '/' : '/app') } }
    const subject = `Your Jetsetterss day · ${day}`
    const r = await sendOne({ to: p.email, subject, html: layout({ ...content, preheader: s.intro, footer: `Sent every morning because email notifications are on. <a href="${env.appUrl}/profile" style="color:#8A8A8A;">Turn it off</a>` }), text: plain(content) })
    await log('summary', p.email, subject, r.ok ? 'sent' : 'failed', r.ok ? undefined : r.error)
    if (r.ok) sent++
  }
  return json({ sent, quiet })
})
