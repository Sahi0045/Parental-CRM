import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Modal, useToast } from '../components/overlay'
import { Avatar, Chip, Field, IconButton, cx } from '../components/ui'
import { Icon } from '../components/Icon'
import { inr } from '../data'
import { useStore, depositOf } from '../store'

const RD = 'republic-day-squad'
const RD_MESSAGE = 'Hi {name}, your seat on the Republic Day Squad (Shimla, 24–27 Jan) is held. Please pay the {deposit} deposit here to confirm it: {link}\n\nBalance is due by 10 Jan. Any questions, just reply here. – Meera'

export default function CollectDeposits({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const { state, actions } = useStore()
  const DEPOSIT = depositOf(state)
  const { pathname } = useLocation()
  // The modal opens on /squads/:id?modal=collect-deposits; fall back to the Republic Day Squad.
  const urlId = /^\/squads\/([^/]+)/.exec(pathname)?.[1]
  const squad = state.squads.find((q) => q.id === urlId) ?? state.squads.find((q) => q.id === RD)
  const squadId = squad?.id ?? RD
  const LINK = `https://jetsetterss.com/pay/${squad?.ref ?? 'JS-SHM-0124'}`
  const due = (squad?.roster ?? []).filter((t) => !t.paid)
  const [picked, setPicked] = useState<string[]>(due.map((t) => t.name))
  const [message, setMessage] = useState(() => (
    squadId === RD || !squad ? RD_MESSAGE
      : `Hi {name}, your seat on the ${squad.name} (${squad.to}, ${squad.dates}) is held. Please pay the {deposit} deposit here to confirm it: {link}\n\nAny questions, just reply here. – ${squad.host.split(' ')[0]}`
  ).replaceAll('{deposit}', inr(DEPOSIT)))
  const [copied, setCopied] = useState(false)

  const toggle = (n: string) => setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]))
  const selected = due.filter((t) => picked.includes(t.name))
  const preview = message.replaceAll('{name}', selected[0]?.short ?? due[0]?.short ?? 'there').replaceAll('{link}', LINK.replace('https://', '')).replaceAll('{deposit}', inr(DEPOSIT))

  const copy = async () => {
    try { await navigator.clipboard.writeText(LINK) } catch { /* clipboard blocked: still confirm */ }
    setCopied(true)
    toast('Payment link copied')
    setTimeout(() => setCopied(false), 2000)
  }
  const send = () => {
    if (!selected.length) return
    actions.sendDepositLinks(squadId, selected.map((t) => t.name))
    const names = selected.map((t) => t.short)
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]
    toast(`Deposit links sent to ${list} on WhatsApp`)
    onClose()
  }

  return (
    <Modal
      title="Collect deposits"
      sub={`${squad?.name ?? 'Republic Day Squad'} · ${due.length} deposits due · ${inr(DEPOSIT)} each`}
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
            {due.length === 0 && <p className="t-caption muted">No deposits due on this squad.</p>}
            {due.map((t) => {
              const on = picked.includes(t.name)
              return (
                <label key={t.name} className="inner row" style={{ position: 'relative', gap: 14, cursor: 'pointer', padding: '10px 18px 10px 10px', outline: on ? '2px solid var(--teal)' : '2px solid transparent', background: on ? '#fff' : undefined }}>
                  <input type="checkbox" checked={on} onChange={() => toggle(t.name)}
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

        <Field label="Message" hint={<>Use <code>{'{name}'}</code> and <code>{'{link}'}</code>; each traveller gets their own name.</>}>
          <textarea className="input" value={message} onChange={(e) => setMessage(e.target.value)} rows={4} />
        </Field>

        <div>
          <div className="t-caption muted" style={{ marginBottom: 8 }}>Preview for {selected[0]?.short ?? due[0]?.short ?? 'traveller'}</div>
          <div style={{ background: '#e7f2f5', borderRadius: '20px 20px 20px 6px', padding: '14px 18px', whiteSpace: 'pre-wrap', maxWidth: 520 }}>{preview}</div>
        </div>

        <Field label="Payment link">
          <div className="row" style={{ gap: 8 }}>
            <input className="input" value={LINK} readOnly onFocus={(e) => e.currentTarget.select()} aria-label="Payment link" />
            <IconButton icon={copied ? 'check' : 'copy'} label={copied ? 'Copied' : 'Copy payment link'} variant={copied ? 'primary' : 'soft'} onClick={copy} />
          </div>
        </Field>
      </div>
    </Modal>
  )
}
