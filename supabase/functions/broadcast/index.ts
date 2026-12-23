// Send a broadcast (Campaigns → Email broadcast) as a Resend Broadcast, or a test copy to yourself.
// Each audience (advisors, clients, team) is a Resend segment; recipients are synced into it before sending,
// and Resend adds the unsubscribe link and honours unsubscribes.
import { serve, json, fail, caller, isTeam, env, emailReady, admin, log } from '../_shared/core.ts'
import { addToSegment, createBroadcast, ensureSegment, sendOne } from '../_shared/resend.ts'
import { layout, textToHtml } from '../_shared/layout.ts'

type Audience = 'advisors' | 'clients' | 'team'
const AUD_NAME: Record<Audience, string> = { advisors: 'Jetsetterss · Advisors', clients: 'Jetsetterss · Clients', team: 'Jetsetterss · Team' }

async function recipients(aud: Audience): Promise<{ email: string; name: string }[]> {
  if (aud === 'clients') {
    const { data } = await admin.from('clients').select('email, name').not('email', 'is', null)
    return (data ?? []).filter((c) => c.email) as { email: string; name: string }[]
  }
  const { data } = await admin.from('profiles').select('email, name').eq('role', aud === 'team' ? 'team' : 'advisor')
  return (data ?? []).filter((p) => p.email)
}
const setting = async (key: string) => (await admin.from('app_settings').select('value').eq('key', key).maybeSingle()).data?.value
const saveSetting = (key: string, value: unknown) => admin.from('app_settings').upsert({ key, value, updated_at: new Date().toISOString() })

serve(async (req, body) => {
  const me = await caller(req)
  if (!isTeam(me)) return fail('Team only', 403)
  const { data: b } = await admin.from('broadcasts').select('*').eq('id', String(body.broadcast_id ?? '')).maybeSingle()
  if (!b) return fail('Broadcast not found', 404)
  if (!emailReady()) return fail('Email isn’t set up yet: add RESEND_API_KEY and EMAIL_FROM to the Supabase secrets', 412)

  const first = (name: string) => name.split(' ')[0] || 'there'
  const render = (firstName: string, unsubscribe: string) => {
    const bodyHtml = textToHtml(String(b.body).replaceAll('{first_name}', firstName))
    return layout({ title: b.subject, preheader: b.preheader ?? '', html: bodyHtml,
      footer: `You’re getting this from Jetsetterss. ${unsubscribe ? `<a href="${unsubscribe}" style="color:#8A8A8A;">Unsubscribe</a>` : ''}` })
  }

  // A test copy to the person pressing the button.
  if (body.test) {
    const r = await sendOne({ to: me!.email, subject: `[Test] ${b.subject}`, html: render(first(me!.name), ''), text: String(b.body).replaceAll('{first_name}', first(me!.name)) })
    await log('test', me!.email, b.subject, r.ok ? 'sent' : 'failed', r.ok ? undefined : r.error)
    return r.ok ? json({ sent: 1, test: true }) : fail(r.error, 502)
  }

  if (!['draft', 'failed'].includes(b.status)) return fail('This broadcast was already sent', 409)
  const aud = b.audience as Audience
  const people = await recipients(aud)
  if (!people.length) return fail(aud === 'clients' ? 'No clients have an email address yet' : `No ${aud} to send to yet`, 422)
  await admin.from('broadcasts').update({ status: 'sending', error: null, recipients: people.length }).eq('id', b.id)

  try {
    // 1. the audience's segment (created once, id kept in settings)
    const seg = await ensureSegment(AUD_NAME[aud], (await setting(`resend_segment_${aud}`)) as string | null)
    if (!seg.ok) throw new Error(seg.error)
    await saveSetting(`resend_segment_${aud}`, seg.data.id)
    // 2. sync recipients into it (skipping ones already synced)
    const synced = new Set(((await setting(`resend_synced_${aud}`)) as string[] | null) ?? [])
    for (const p of people) {
      const e = p.email.toLowerCase()
      if (synced.has(e)) continue
      const r = await addToSegment(seg.data.id, e, first(p.name))
      if (r.ok) synced.add(e)
      else console.warn('contact sync failed', e, r.error)
    }
    await saveSetting(`resend_synced_${aud}`, [...synced])
    // 3. create and send (or schedule) the broadcast
    const sent = await createBroadcast({
      segmentId: seg.data.id, subject: b.subject, name: `${b.subject} · ${new Date().toISOString().slice(0, 10)}`,
      html: render('{{{contact.first_name|there}}}', '{{{RESEND_UNSUBSCRIBE_URL}}}'),
      text: `${String(b.body).replaceAll('{first_name}', '{{{contact.first_name|there}}}')}\n\nUnsubscribe: {{{RESEND_UNSUBSCRIBE_URL}}}`,
      scheduledAt: b.scheduled_at,
    })
    if (!sent.ok) throw new Error(sent.error)
    const scheduled = !!b.scheduled_at && new Date(b.scheduled_at) > new Date()
    await admin.from('broadcasts').update({ status: scheduled ? 'scheduled' : 'sent', resend_id: sent.data.id, sent_at: scheduled ? null : new Date().toISOString(), recipients: synced.size || people.length }).eq('id', b.id)
    await log('broadcast', `${AUD_NAME[aud]} (${people.length})`, b.subject, 'sent')
    return json({ sent: people.length, scheduled })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Sending failed'
    await admin.from('broadcasts').update({ status: 'failed', error: msg }).eq('id', b.id)
    await log('broadcast', AUD_NAME[aud], b.subject, 'failed', msg)
    return fail(msg, 502)
  }
})
