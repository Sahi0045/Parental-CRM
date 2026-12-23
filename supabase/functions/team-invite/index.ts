// Email a team invite. Called by an owner or admin right after they add the invite in Settings → Team.
import { serve, json, fail, caller, isAdmin, env, emailReady, admin, log } from '../_shared/core.ts'
import { sendOne } from '../_shared/resend.ts'
import { layout, plain } from '../_shared/layout.ts'

serve(async (req, body) => {
  const me = await caller(req)
  if (!isAdmin(me)) return fail('Only a team owner or admin can send invites', 403)
  const email = String(body.email ?? '').trim().toLowerCase()
  const { data: invite } = await admin.from('team_invites').select('email, name, team_role').eq('email', email).maybeSingle()
  if (!invite) return fail('No pending invite for that email', 404)

  const subject = `${me!.name} invited you to the Jetsetterss team`
  if (!emailReady()) { await log('invite', email, subject, 'skipped', 'Email not set up'); return json({ sent: false, reason: 'Email isn’t set up yet' }) }

  const link = `${env.appUrl}/sign-up?email=${encodeURIComponent(email)}`
  const first = (invite.name || '').split(' ')[0]
  const content = {
    title: first ? `Hi ${first}, you’re invited` : 'You’re invited to the team',
    intro: `${me!.name} added you to Jetsetterss Advisor Studio as ${invite.team_role}. Create your account with this email address (${email}) and you’ll get the team dashboard straight away.`,
    cta: { label: 'Create my account', href: link },
  }
  const r = await sendOne({ to: email, subject, html: layout({ ...content, preheader: 'Leads, Shimla Squads, advisors and campaigns in one place' }), text: plain(content) })
  await log('invite', email, subject, r.ok ? 'sent' : 'failed', r.ok ? undefined : r.error)
  return r.ok ? json({ sent: true }) : fail(r.error, 502)
})
