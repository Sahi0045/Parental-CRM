// New Android app version: email everyone (who has email on) and drop an alert in their app, once per version.
// Called by announce_app_release() in the database. { version, test_to? } — test_to sends one copy there and nothing else.
import { serve, json, fail, fromDatabase, caller, isAdmin, env, emailReady, admin, log } from '../_shared/core.ts'
import { sendMany, sendOne, type Mail } from '../_shared/resend.ts'
import { layout, plain, esc, type Row } from '../_shared/layout.ts'

serve(async (req, body) => {
  if (!fromDatabase(req) && !isAdmin(await caller(req))) return fail('Not allowed', 401)
  const version = String(body.version ?? '')
  const { data: rel } = await admin.from('app_releases').select('*').eq('version', version).maybeSingle()
  if (!rel) return fail(`No release ${version}`, 404)

  const getApp = `${env.appUrl}/get-app`
  const apk = `${env.appUrl}/downloads/jetsetterss.apk`
  const notes = String(rel.notes ?? '').split('\n').map((s) => s.trim()).filter(Boolean)
  const subject = `Jetsetterss app ${rel.version} is ready`
  const rows: Row[] = [
    { label: 'Version', value: `${rel.version}${rel.size ? ` · ${rel.size}` : ''}` },
    { label: 'Direct download', value: 'jetsetterss.apk', href: apk },
  ]
  const intro = 'A new version of the Android app is out. Download it from the website and install it over the old one: you stay signed in.'
  const notesHtml = notes.length
    ? `<p style="margin:0 0 8px;font-size:13px;color:#8A8A8A;">What’s new</p><ul style="margin:0 0 18px;padding-left:20px;font-size:15px;line-height:1.6;color:#333333;">${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`
    : ''
  const steps = `<p style="margin:0 0 8px;font-size:13px;color:#8A8A8A;">How to update</p><ol style="margin:0 0 8px;padding-left:20px;font-size:15px;line-height:1.6;color:#333333;"><li>Open this email on your Android phone and tap <b>Download the update</b>.</li><li>Open the downloaded file and tap <b>Update</b>. If Android asks, allow your browser to install apps.</li><li>Open Jetsetterss as usual.</li></ol>`
  const cta = { label: 'Download the update', href: getApp }
  const mail = (to: string, first: string): Mail => ({
    to, subject,
    html: layout({ title: `Hi ${first}, the app has an update`, preheader: notes[0] ?? `Version ${rel.version} is ready to install`, intro, html: notesHtml + steps, rows, cta }),
    text: plain({ title: `Hi ${first}, the app has an update`, intro, text: (notes.length ? `What’s new:\n${notes.map((n) => `- ${n}`).join('\n')}\n\n` : '') + 'Install it over the old one: you stay signed in.', rows: rows.map((r) => ({ ...r, value: r.href ?? r.value })), cta }),
  })

  // One test copy, nothing recorded as announced.
  if (body.test_to) {
    if (!emailReady()) return fail('Email is not set up')
    const r = await sendOne(mail(String(body.test_to), 'there'))
    await log('app-update', String(body.test_to), `[test] ${subject}`, r.ok ? 'sent' : 'failed', r.ok ? 'Test copy' : r.error)
    return json({ ok: r.ok, test: true })
  }

  if (rel.notified_at) return json({ ok: true, skipped: 'Already announced' })
  // Claim it first so a second call can't send twice.
  const { data: claimed } = await admin.from('app_releases').update({ notified_at: new Date().toISOString() })
    .eq('version', version).is('notified_at', null).select('version')
  if (!claimed?.length) return json({ ok: true, skipped: 'Already announced' })

  const { data: people } = await admin.from('profiles').select('id, email, name, notify_email')
  const everyone = (people ?? []).filter((p) => p.email)
  // In-app alert for everyone, email only for those who have it on.
  await admin.from('notifications').insert(everyone.map((p) => ({
    recipient_id: p.id, kind: 'Other', icon: 'phone', tone: 'white', title: `App ${rel.version} is ready`,
    sub: notes[0] ?? 'Download the update from the website', link: '/get-app', email_alert: false,
  })))
  const toEmail = everyone.filter((p) => p.notify_email)
  for (const p of everyone.filter((p) => !p.notify_email)) await log('app-update', p.email, subject, 'skipped', 'Email notifications are off')
  let sent = 0
  if (!emailReady()) { for (const p of toEmail) await log('app-update', p.email, subject, 'skipped', 'Email not set up') }
  else {
    const mails = toEmail.map((p) => mail(p.email, String(p.name || 'there').split(' ')[0]))
    const results = await sendMany(mails)
    for (const [i, r] of results.entries()) {
      const chunk = toEmail.slice(i * 100, i * 100 + 100)
      if (r.ok) sent += chunk.length
      for (const p of chunk) await log('app-update', p.email, subject, r.ok ? 'sent' : 'failed', r.ok ? undefined : r.error)
    }
  }
  await admin.from('app_releases').update({ notified_count: sent }).eq('version', version)
  return json({ ok: true, emailed: sent, alerted: everyone.length })
})
