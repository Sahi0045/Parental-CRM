import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Modal, useToast } from '../components/overlay'
import { Avatar, Chip, Field, IconButton, cx } from '../components/ui'
import { Icon } from '../components/Icon'
import { inr } from '../data'
import { useStore, depositOf } from '../store'
import { useAuth } from '../auth'

export default function CollectDeposits({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const { state, actions } = useStore()
  const { user } = useAuth()
  const DEPOSIT = depositOf(state)
  const { pathname } = useLocation()
  // The modal opens on /squads/:id?modal=collect-deposits.
  const urlId = /^\/squads\/([^/]+)/.exec(pathname)?.[1]
  const squad = state.squads.find((q) => q.id === urlId)
  // No payment provider is connected yet: the link is the squad's own page; payment details go in the message.
  const LINK = squad ? `${window.location.origin}/s/${squad.slug}` : ''
  const due = (squad?.roster ?? []).filter((t) => !t.paid)
  const [picked, setPicked] = useState<string[]>(() => due.map((t) => t.id))
  const signOff = (squad?.host || user?.name || '').split(' ')[0]
  const [message, setMessage] = useState(() => (
    squad
      ? `Hi {name}, your seat on the ${squad.name} (${squad.to}, ${squad.dates}) is held. To confirm it, please pay the {deposit} deposit. I’ll share the payment details here. Trip details: {link}\n\nAny questions, just reply here.${signOff ? ` – ${signOff}` : ''}`
      : ''
  ).replaceAll('{deposit}', inr(DEPOSIT)))
  const [copied, setCopied] = useState(false)

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  const selected = due.filter((t) => picked.includes(t.id))
  const preview = message.replaceAll('{name}', selected[0]?.short ?? due[0]?.short ?? 'there').replaceAll('{link}', LINK.replace('https://', '')).replaceAll('{deposit}', inr(DEPOSIT))

  const copy = async () => {
    try { await navigator.clipboard.writeText(LINK) } catch { /* clipboard blocked: still confirm */ }
    setCopied(true)
    toast('Squad page link copied')
    setTimeout(() => setCopied(false), 2000)
  }
  const send = () => {
    if (!selected.length || !squad) return
    actions.sendDepositLinks(squad.id, selected.map((t) => t.id))
    const names = selected.map((t) => t.short)
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]
    toast(`Deposit links sent to ${list} on WhatsApp`)
    onClose()
  }

  return (
    <Modal
      title="Collect deposits"
      sub={squad ? `${squad.name} · ${due.length} deposit${due.length === 1 ? '' : 's'} due · ${inr(DEPOSIT)} each` : 'Open a squad to collect its deposits'}
      onClose={onClose}
      footer={<>
        <Chip variant="soft" onClick={onClose}>Cancel</Chip>
        <Chip variant="primary" icon="send" onClick={send} disabled={!selected.length}>Send deposit links on WhatsApp</Chip>
      </>}
    >
      <div className="stack" style={{ gap: 22 }}>
        <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
          <legend className="t-caption muted" style={{ marginBottom: 8 }}>Travellers with a deposit due</legend>
          <div className="stack sm">
            {due.length === 0 && <p className="t-caption muted">{!squad ? 'Open a squad first, then collect its deposits from there.' : squad.roster.length ? 'No deposits due on this squad.' : 'No travellers on this squad yet. Add them on the squad page first.'}</p>}
            {due.map((t) => {
              const on = picked.includes(t.id)
              return (
                <label key={t.id} className="inner row" style={{ position: 'relative', gap: 14, cursor: 'pointer', padding: '10px 18px 10px 10px', outline: on ? '2px solid var(--teal)' : '2px solid transparent', background: on ? '#fff' : undefined }}>
                  <input type="checkbox" checked={on} onChange={() => toggle(t.id)}
                    style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }} />
                  <span aria-hidden="true" className={cx('icon-btn xs', on ? 'primary' : '')} style={{ border: on ? 0 : '1.5px solid #cfcfcf' }}>
                    {on && <Icon name="check" size={14} />}
                  </span>
                  <Avatar name={t.name} size={40} />
                  <span className="grow">
                    <span className="t-medium" style={{ display: 'block' }}>{t.name}</span>
                    <span className="t-caption ember">{t.linkSentAt ? 'Deposit due · link sent' : 'Deposit due'}</span>
                  </span>
                  <span className="t-medium num">{inr(DEPOSIT)}</span>
                </label>
              )
            })}
          </div>
          <div className="row between t-caption" style={{ marginTop: 10, padding: '0 6px' }}>
            <span className="muted">{selected.length} of {due.length} selected</span>
            <span className="t-medium">{inr(selected.length * DEPOSIT)} to collect</span>
          </div>
        </fieldset>

        {squad && due.length > 0 && <>
        <Field label="Message" hint={<>Use <code>{'{name}'}</code> and <code>{'{link}'}</code>; each traveller gets their own name.</>}>
          <textarea className="input" value={message} onChange={(e) => setMessage(e.target.value)} rows={4} />
        </Field>

        <div>
          <div className="t-caption muted" style={{ marginBottom: 8 }}>Preview for {selected[0]?.short ?? due[0]?.short ?? 'traveller'}</div>
          <div style={{ background: '#e7f2f5', borderRadius: '20px 20px 20px 6px', padding: '14px 18px', whiteSpace: 'pre-wrap', maxWidth: 520 }}>{preview}</div>
        </div>

        <Field label="Squad page link" hint="Online payments aren’t connected yet, so share how to pay in the message">
          <div className="row" style={{ gap: 8 }}>
            <input className="input" value={LINK} readOnly onFocus={(e) => e.currentTarget.select()} aria-label="Squad page link" />
            <IconButton icon={copied ? 'check' : 'copy'} label={copied ? 'Copied' : 'Copy squad page link'} variant={copied ? 'primary' : 'soft'} onClick={copy} />
          </div>
        </Field>
        </>}
      </div>
    </Modal>
  )
}
