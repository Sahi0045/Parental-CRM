// "Assigned to you" email: a lead given to someone, or a squad given a host. Called by database triggers.
import { serve, json, fail, fromDatabase, env, emailReady, admin, log } from '../_shared/core.ts'
import { sendOne } from '../_shared/resend.ts'
import { layout, plain, type Row } from '../_shared/layout.ts'

const inr = (n: number) => '₹' + n.toLocaleString('en-IN')

serve(async (req, body) => {
  if (!fromDatabase(req)) return fail('Not allowed', 401)
  const kind = String(body.kind ?? ''), id = String(body.id ?? '')
  const by = body.by ? (await admin.from('profiles').select('name').eq('id', String(body.by)).maybeSingle()).data?.name : null

  let toId: string | null = null, subject = '', content: { title: string; intro: string; rows: Row[]; cta: { label: string; href: string } }
  if (kind === 'lead') {
    const { data: l } = await admin.from('leads').select('*').eq('id', id).maybeSingle()
    if (!l) return fail('Lead not found', 404)
    toId = l.advisor_id
    subject = `New lead for you: ${l.name}`
    content = {
      title: `${l.name} is yours to follow up`,
      intro: `${by ? `${by} assigned` : 'You were assigned'} a new lead${l.source ? ` from ${l.source}` : ''}. Reply quickly: groups book with whoever answers first.`,
      rows: [
        { label: 'Trip', value: [l.kind, l.destination, l.dates].filter(Boolean).join(' · ') || l.kind },
        { label: 'Group', value: `${l.seats} ${l.seats === 1 ? 'person' : 'people'}` },
        ...(l.value ? [{ label: 'Value', value: inr(l.value) }] : []),
        ...(l.phone ? [{ label: 'WhatsApp', value: l.phone, href: `https://wa.me/${String(l.phone).replace(/\D/g, '')}` }] : []),
        { label: 'Next step', value: l.next },
      ],
      cta: { label: 'Open the lead', href: `${env.appUrl}/leads/${l.id}` },
    }
  } else if (kind === 'squad') {
    const { data: s } = await admin.from('squads').select('*, travellers(id)').eq('id', id).maybeSingle()
    if (!s) return fail('Squad not found', 404)
    toId = s.host_id
    subject = `You’re hosting ${s.name}`
    content = {
      title: `You’re the host of ${s.name}`,
      intro: `${by ? `${by} made you` : 'You are now'} the host of this squad. Share its page to fill the seats and keep travellers updated on WhatsApp.`,
      rows: [
        { label: 'Route', value: `${s.from_city} → ${s.to_city}` },
        { label: 'Dates', value: s.dates },
        { label: 'Seats', value: `${s.travellers?.length ?? 0} of ${s.seats} taken` },
        ...(s.price ? [{ label: 'Price', value: `${inr(s.price)} per person` }] : []),
        { label: 'Squad page', value: `${env.appUrl.replace(/^https?:\/\//, '')}/s/${s.slug}`, href: `${env.appUrl}/s/${s.slug}` },
      ],
      cta: { label: 'Open the squad', href: `${env.appUrl}/squads/${s.id}` },
    }
  } else if (kind === 'task') {
    const { data: t } = await admin.from('tasks').select('*, leads(name), squads(name)').eq('id', id).maybeSingle()
    if (!t) return fail('Task not found', 404)
    toId = t.assignee_id
    const due = t.due_at ? new Date(t.due_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : null
    subject = `${t.priority === 'high' ? 'Urgent task' : 'New task'} for you: ${t.title}`
    content = {
      title: t.title,
      intro: `${by ? `${by} assigned` : 'You were assigned'} this task${due ? `, due ${due}` : ''}.${t.notes ? ` ${t.notes}` : ''}`,
      rows: [
        ...(due ? [{ label: 'Due', value: due }] : []),
        { label: 'Priority', value: t.priority === 'high' ? 'High' : t.priority === 'low' ? 'Low' : 'Normal' },
        ...(t.leads?.name ? [{ label: 'Lead', value: t.leads.name, href: `${env.appUrl}/leads/${t.lead_id}` }] : []),
        ...(t.squads?.name ? [{ label: 'Squad', value: t.squads.name, href: `${env.appUrl}/squads/${t.squad_id}` }] : []),
      ],
      cta: { label: 'Open my tasks', href: `${env.appUrl}/tasks` },
    }
  } else return fail('Unknown assignment', 400)

  if (!toId) return json({ sent: false, reason: 'Nobody assigned' })
  const { data: p } = await admin.from('profiles').select('email, name, role, notify_email').eq('id', toId).maybeSingle()
  if (!p?.email) return json({ sent: false, reason: 'No email for the assignee' })
  if (!p.notify_email) { await log('assignment', p.email, subject, 'skipped', 'Email notifications are off'); return json({ sent: false }) }
  if (!emailReady()) { await log('assignment', p.email, subject, 'skipped', 'Email not set up'); return json({ sent: false }) }
  // Advisors open leads in their app
  if (p.role === 'advisor' && kind === 'lead') content.cta.href = `${env.appUrl}/app/leads`
  if (p.role === 'advisor' && kind === 'task') content.cta.href = `${env.appUrl}/app`
  const r = await sendOne({ to: p.email, subject, html: layout({ ...content, preheader: content.intro }), text: plain(content) })
  await log('assignment', p.email, subject, r.ok ? 'sent' : 'failed', r.ok ? undefined : r.error)
  return json({ sent: r.ok })
})
