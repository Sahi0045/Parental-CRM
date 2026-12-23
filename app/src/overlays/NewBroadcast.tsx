import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Modal, useToast } from '../components/overlay'
import { Chip, Field } from '../components/ui'
import { useStore, audienceCount, callFunction, type Audience, type Broadcast } from '../store'
import { useAuth } from '../auth'
import { audienceLabel } from '../screens/Broadcasts'
import '../screens/Broadcasts.css'

const audiences: Audience[] = ['advisors', 'clients', 'team']
const firstName = (n: string) => n.split(' ')[0] || 'there'
const localNow = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16) }

/* Compose, test and send a broadcast. Opened with ?modal=new-broadcast (&b=<id> to open a saved one). */
export default function NewBroadcast({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const { user } = useAuth()
  const { state, actions } = useStore()
  const [params] = useSearchParams()
  const existing = state.broadcasts.find((b) => b.id === params.get('b'))
  const locked = !!existing && !['draft', 'failed'].includes(existing.status)
  const [audience, setAudience] = useState<Audience>(existing?.audience ?? 'advisors')
  const [subject, setSubject] = useState(existing?.subject ?? '')
  const [preheader, setPreheader] = useState(existing?.preheader ?? '')
  const [body, setBody] = useState(existing?.body ?? 'Hi {first_name},\n\n')
  const [schedule, setSchedule] = useState(() => { if (!existing?.scheduledAt) return ''; const d = new Date(existing.scheduledAt); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16) })
  const [busy, setBusy] = useState<'' | 'save' | 'test' | 'send'>('')
  const [error, setError] = useState('')
  const [emailOn, setEmailOn] = useState<boolean | null>(null)
  const [confirm, setConfirm] = useState(false)

  useEffect(() => { callFunction<{ configured: boolean }>('email-status').then((r) => setEmailOn(r.error ? null : r.configured)) }, [])

  const reach = audienceCount(state, audience)
  const valid = subject.trim().length > 0 && body.trim().length > 10
  const preview = useMemo(() => body.replaceAll('{first_name}', firstName(user?.name ?? '')).trim().split(/\n{2,}/), [body, user?.name])
  const scheduledIso = schedule ? new Date(schedule).toISOString() : undefined

  const save = async (): Promise<Broadcast | null> => {
    if (!valid) { setError('Add a subject and a message'); return null }
    setError('')
    return actions.saveBroadcast({ id: existing?.id, audience, subject: subject.trim(), preheader: preheader.trim(), body: body.trim(), scheduledAt: scheduledIso })
  }
  const saveDraft = async () => { setBusy('save'); const b = await save(); setBusy(''); if (b) { toast('Draft saved'); onClose() } }
  const test = async () => {
    setBusy('test'); const b = await save()
    if (!b) { setBusy(''); return }
    const r = await callFunction('broadcast', { broadcast_id: b.id, test: true }); setBusy('')
    if (r.error) setError(r.error); else toast(`Test sent to ${user?.email}`)
  }
  const send = async () => {
    setBusy('send'); const b = await save()
    if (!b) { setBusy(''); return }
    const r = await callFunction<{ sent: number; scheduled: boolean }>('broadcast', { broadcast_id: b.id }); setBusy(''); setConfirm(false)
    if (r.error) { setError(r.error); return }
    toast(r.scheduled ? `Scheduled for ${r.sent} people` : `Sent to ${r.sent} people`); onClose()
  }

  return (
    <Modal title={existing ? (locked ? existing.subject : 'Edit broadcast') : 'New email broadcast'}
      sub={locked ? `${audienceLabel[existing!.audience]} · ${existing!.status}` : 'Goes out from your Resend account with an unsubscribe link'}
      onClose={onClose} wide
      footer={locked ? <Chip onClick={onClose}>Close</Chip> : <>
        {existing && <Chip onClick={() => { actions.deleteBroadcast(existing.id); toast('Broadcast deleted'); onClose() }}>Delete</Chip>}
        <Chip onClick={saveDraft} disabled={!!busy}>{busy === 'save' ? 'Saving…' : 'Save draft'}</Chip>
        <Chip variant="soft" icon="mail" onClick={test} disabled={!!busy || !valid || emailOn === false}>{busy === 'test' ? 'Sending…' : 'Send test to me'}</Chip>
        {confirm
          ? <Chip variant="primary" icon="send" onClick={send} disabled={!!busy}>{busy === 'send' ? 'Sending…' : `Yes, ${schedule ? 'schedule' : 'send'} to ${reach}`}</Chip>
          : <Chip variant="primary" icon="send" onClick={() => { if (!valid) { setError('Add a subject and a message'); return } setConfirm(true) }} disabled={!!busy || reach === 0 || emailOn === false}>
              {schedule ? `Schedule for ${reach}` : `Send to ${reach}`}
            </Chip>}
      </>}>
      <div className="stack" style={{ gap: 18 }}>
        {emailOn === false && (
          <p className="bc-note ember" style={{ margin: 0 }}>Email isn’t set up yet. Add your Resend key with <code>bash supabase/setup-email.sh</code>; drafts save meanwhile.</p>
        )}
        {locked ? (
          <div className="bc-preview">
            <p className="bc-sub">{existing!.subject}</p>
            {existing!.body.split(/\n{2,}/).map((p, i) => <p key={i} style={{ whiteSpace: 'pre-line' }}>{p}</p>)}
          </div>
        ) : (
          <>
            <Field label="Send to">
              <div className="bc-aud" role="radiogroup" aria-label="Send to">
                {audiences.map((a) => {
                  const n = audienceCount(state, a)
                  return (
                    <button key={a} type="button" role="radio" aria-checked={a === audience} onClick={() => { setAudience(a); setConfirm(false) }}>
                      <span className="t-medium">{audienceLabel[a]}</span>
                      <span className="t-caption muted">{n} {n === 1 ? 'person' : 'people'}{a === 'clients' && n === 0 ? ' · add emails on Clients' : ''}</span>
                    </button>
                  )
                })}
              </div>
            </Field>
            <Field label="Subject">
              <input className="input" value={subject} maxLength={200} onChange={(e) => { setSubject(e.target.value); setError('') }} placeholder="e.g. New Holi Squad to Manali: 8 seats" />
            </Field>
            <Field label="Preview text" hint="Shown next to the subject in most inboxes">
              <input className="input" value={preheader} maxLength={140} onChange={(e) => setPreheader(e.target.value)} placeholder="Optional" />
            </Field>
            <Field label="Message" hint={<>Blank lines make paragraphs. <code>{'{first_name}'}</code> becomes each person’s first name; links are clickable.</>}>
              <textarea className="input bc-body" value={body} onChange={(e) => { setBody(e.target.value); setError(''); setConfirm(false) }} />
            </Field>
            <Field label="Send later" hint="Leave empty to send now">
              <input className="input" type="datetime-local" value={schedule} min={localNow()} onChange={(e) => { setSchedule(e.target.value); setConfirm(false) }} />
            </Field>
            <div>
              <div className="t-caption muted" style={{ marginBottom: 8 }}>Preview</div>
              <div className="bc-preview" aria-label="Email preview">
                <p className="bc-sub">{subject || 'Subject'}</p>
                {preview.map((p, i) => <p key={i} style={{ whiteSpace: 'pre-line' }}>{p}</p>)}
              </div>
            </div>
          </>
        )}
        {existing?.status === 'failed' && existing.error && <p className="bc-note ember" style={{ margin: 0 }}>Last try failed: {existing.error}</p>}
        {confirm && <p className="bc-note" style={{ margin: 0 }}>This emails {reach} {reach === 1 ? 'person' : 'people'} ({audienceLabel[audience].toLowerCase()}){schedule ? ` on ${new Date(schedule).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ' now'}. It can’t be unsent.</p>}
        {error && <p className="t-caption ember" role="alert" style={{ margin: 0 }}>{error}</p>}
      </div>
    </Modal>
  )
}
