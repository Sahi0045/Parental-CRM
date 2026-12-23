// Welcome email when an account's address is confirmed. Called by the database (x-functions-secret).
import { serve, json, fail, fromDatabase, env, emailReady, admin, log } from '../_shared/core.ts'
import { sendOne } from '../_shared/resend.ts'
import { layout, plain } from '../_shared/layout.ts'

serve(async (req, body) => {
  if (!fromDatabase(req)) return fail('Not allowed', 401)
  const id = String(body.user_id ?? '')
  // The profile is written in the same transaction as the account; give it a moment if needed.
  let p = null
  for (let i = 0; i < 3 && !p; i++) {
    p = (await admin.from('profiles').select('email, name, role, team_role').eq('id', id).maybeSingle()).data
    if (!p) await new Promise((r) => setTimeout(r, 800))
  }
  if (!p?.email) return fail('Profile not found', 404)
  const subject = 'Welcome to Jetsetterss'
  if (!emailReady()) { await log('welcome', p.email, subject, 'skipped', 'Email not set up'); return json({ sent: false }) }

  const first = p.name.split(' ')[0] || 'there'
  const team = p.role === 'team'
  const content = {
    title: `Welcome, ${first}`,
    intro: team
      ? `Your Jetsetterss Advisor Studio account is ready${p.team_role ? ` (${p.team_role})` : ''}. Leads, Shimla Squads, advisors, campaigns and payouts are all in one place.`
      : 'Your advisor account is ready. Share Shimla Squads with your people, follow up on leads and earn a seat bonus for every seat you fill.',
    rows: team
      ? [{ label: 'Start with', value: 'Add a squad, then share its page' }, { label: 'Bring your team', value: 'Settings → Team → Invite' }, { label: 'Your morning email', value: 'Daily summary at 9:00' }]
      : [{ label: 'Start with', value: 'Share a squad from the app' }, { label: 'Your leads', value: 'My leads in the app' }, { label: 'Get paid', value: 'Add your UPI ID under Me' }],
    footerNote: 'The same email and password also sign you in to ONE OS, once you’ve been added to a workspace there.',
    cta: { label: team ? 'Open the studio' : 'Open the advisor app', href: env.appUrl + (team ? '/' : '/app') },
  }
  const html = layout({ ...content, preheader: 'Your account is ready', html: `<p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#8A8A8A;">${content.footerNote}</p>` })
  const r = await sendOne({ to: p.email, subject, html, text: plain({ ...content, text: content.footerNote }) })
  await log('welcome', p.email, subject, r.ok ? 'sent' : 'failed', r.ok ? undefined : r.error)
  return json({ sent: r.ok })
})
