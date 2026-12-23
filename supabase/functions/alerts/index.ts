// Instant email for notifications that need a fast reply (a seat held on a squad page, an advisor application).
// Called by the database trigger on notifications (x-functions-secret). Goes to team members who turned on
// email notifications in their profile.
import { serve, json, fail, fromDatabase, env, emailReady, admin, log } from '../_shared/core.ts'
import { sendMany } from '../_shared/resend.ts'
import { layout, plain } from '../_shared/layout.ts'

serve(async (req, body) => {
  if (!fromDatabase(req)) return fail('Not allowed', 401)
  const id = String(body.notification_id ?? '')
  const { data: n } = await admin.from('notifications').select('*').eq('id', id).maybeSingle()
  if (!n) return fail('Notification not found', 404)

  const { data: people } = await admin.from('profiles').select('email, name').eq('role', 'team').eq('notify_email', true)
  const to = (people ?? []).filter((p) => p.email)
  if (!to.length) return json({ sent: 0, reason: 'Nobody on the team has email notifications on' })
  if (!emailReady()) { await log('alert', null, n.title, 'skipped', 'Email not set up'); return json({ sent: 0, reason: 'Email isn’t set up yet' }) }

  // The button always opens a page of the studio: anything that isn't a plain in-app path goes to the dashboard.
  const path = /^\/[A-Za-z0-9/_?=&.-]*$/.test(n.link ?? '') && !String(n.link).startsWith('//') ? n.link : '/'
  const content = { title: n.title, intro: n.sub, cta: { label: 'Open in the studio', href: env.appUrl + path } }
  const html = layout({ ...content, preheader: n.sub, footer: `You get these because email notifications are on in your profile. <a href="${env.appUrl}/profile" style="color:#8A8A8A;">Change this</a>` })
  const results = await sendMany(to.map((p) => ({ to: p.email, subject: n.title, html, text: plain(content) })))
  const failed = results.filter((r) => !r.ok)
  for (const p of to) await log('alert', p.email, n.title, failed.length ? 'failed' : 'sent', failed[0] && !failed[0].ok ? failed[0].error : undefined)
  return json({ sent: failed.length ? 0 : to.length })
})
