// Is email set up? Used by Settings to show "Email is on" or what is missing. Team only; the recent-email list
// (who was emailed what) is for owners and admins, matching the email_log table's own rule.
import { serve, json, fail, caller, isTeam, isAdmin, env, emailReady, admin } from '../_shared/core.ts'

serve(async (req) => {
  const me = await caller(req)
  if (!isTeam(me)) return fail('Team only', 403)
  const { data: recent } = !isAdmin(me) ? { data: [] } : await admin.from('email_log').select('kind, recipient, subject, status, detail, created_at').order('created_at', { ascending: false }).limit(20)
  return json({
    configured: emailReady(),
    missing: [!env.resendKey && 'RESEND_API_KEY', !env.from && 'EMAIL_FROM'].filter(Boolean),
    from: env.from || null,
    replyTo: env.replyTo || null,
    appUrl: env.appUrl,
    recent: recent ?? [],
  })
})
