import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Icon, type IconName } from '../components/Icon'
import { Avatar, Chip, IconButton, PageHead, cx } from '../components/ui'
import { useToast } from '../components/overlay'
import { callFunction, teamOf, useStore } from '../store'
import { emailOk, useAuth } from '../auth'
import './Settings.css'

/* ---------- local Toggle switch ---------- */
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label}
      className={cx('set-toggle', checked && 'on')} onClick={() => onChange(!checked)}>
      <span />
    </button>
  )
}

export function Section({ title, sub, children, className, right }: { title: string; sub?: string; children: ReactNode; className?: string; right?: ReactNode }) {
  const id = 'set-' + title.toLowerCase().replace(/\W+/g, '-')
  return (
    <section className={cx('card set-card', className)} aria-labelledby={id}>
      <div className="row between top" style={{ gap: 16 }}>
        <div>
          <h2 className="t-title" id={id}>{title}</h2>
          {sub && <div className="t-caption muted" style={{ marginTop: 4 }}>{sub}</div>}
        </div>
        {right}
      </div>
      <div className="set-body">{children}</div>
    </section>
  )
}

export function TextField({ id, label, value, onChange, prefix, suffix, type = 'text', hint, inputMode }: {
  id: string; label: string; value: string; onChange: (v: string) => void; prefix?: string; suffix?: string
  type?: string; hint?: string; inputMode?: 'numeric' | 'tel' | 'text'
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={cx('set-input', prefix && 'has-prefix', suffix && 'has-suffix')}>
        {prefix && <span className="set-affix muted">{prefix}</span>}
        <input id={id} className="input" type={type} value={value} inputMode={inputMode} onChange={(e) => onChange(e.target.value)} />
        {suffix && <span className="set-affix end muted">{suffix}</span>}
      </div>
      {hint && <div className="t-caption muted">{hint}</div>}
    </div>
  )
}

const assignable = ['Admin', 'Sales', 'Operations'] as const
type Assignable = (typeof assignable)[number]

type ChannelKey = 'whatsapp' | 'instagram' | 'email'
type ChannelState = 'connected' | 'warming' | 'off'
const channelRows: { key: ChannelKey; name: string; icon: IconName }[] = [
  { key: 'whatsapp', name: 'WhatsApp Business', icon: 'message' },
  { key: 'instagram', name: 'Instagram', icon: 'camera' },
  { key: 'email', name: 'Email', icon: 'mail' },
]

const notifyRows = [
  { key: 'leads', label: 'Leads', sub: 'New enquiries, replies and quotes due' },
  { key: 'payments', label: 'Payments', sub: 'Deposits, balances and refunds' },
  { key: 'advisors', label: 'Advisors', sub: 'Applications and new advisors' },
  { key: 'content', label: 'Content', sub: 'Posts going live' },
] as const
type NotifyKey = (typeof notifyRows)[number]['key']

const ordinal = (n: number) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th')

/* A saved number or text setting as text (numbers may come back from the server as either). */
const savedText = (settings: Record<string, unknown>, key: string, fallback: string) => {
  const v = settings[key]
  return typeof v === 'string' || typeof v === 'number' ? String(v) : fallback
}

/* Read a saved setting, falling back to the default when it is missing or the wrong shape. */
function saved<T>(settings: Record<string, unknown>, key: string, fallback: T): T {
  const v = settings[key]
  if (v === undefined || v === null) return fallback
  if (Array.isArray(fallback)) return (Array.isArray(v) ? v : fallback) as T
  if (typeof fallback === 'object') return (typeof v === 'object' && !Array.isArray(v) ? { ...fallback, ...(v as object) } : fallback) as T
  return (typeof v === typeof fallback ? v : fallback) as T
}

/* The form reads saved settings once, so it remounts when the first load from the server finishes. */
export default function Settings() {
  const { state } = useStore()
  return <SettingsForm key={state.loaded ? 'ready' : 'loading'} />
}

type EmailStatus = { configured: boolean; missing: string[]; from: string | null; replyTo: string | null; recent: { kind: string; recipient: string | null; subject: string | null; status: string; detail: string | null; created_at: string }[] }

/* Email (Resend): is it set up, who it sends as, the latest sends, and test buttons. */
function EmailSection() {
  const toast = useToast()
  const { user } = useAuth()
  const [st, setSt] = useState<EmailStatus | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const load = () => callFunction<EmailStatus>('email-status').then((r) => (r.error ? setErr(r.error) : setSt(r)))
  useEffect(() => { load() }, [])
  const testSummary = async () => {
    setBusy(true)
    const r = await callFunction<{ sent: number; reason?: string }>('daily-summary')
    setBusy(false); load()
    toast(r.error || r.reason || (r.sent ? `Summary sent to ${user?.email}` : 'Nothing was sent'))
  }
  const admin = user?.teamRole === 'Owner' || user?.teamRole === 'Admin'
  return (
    <Section title="Email" sub="Invites, alerts, the 9:00 daily summary and broadcasts, sent through Resend">
      {err && <p className="t-caption ember" style={{ margin: 0 }}>Couldn’t check email: {err}</p>}
      {!st && !err && <p className="t-caption muted" style={{ margin: 0 }}>Checking…</p>}
      {st && (
        <div className="stack" style={{ gap: 12 }}>
          <div className="set-row">
            <span className="icon-btn soft sm" aria-hidden="true"><Icon name="mail" size={18} /></span>
            <div className="grow">
              <div className="t-medium">{st.configured ? 'Email is on' : 'Email isn’t set up yet'}</div>
              <div className="t-caption muted">{st.configured ? `Sends as ${st.from}${st.replyTo ? ` · replies to ${st.replyTo}` : ''}` : `Missing ${st.missing.join(' and ')}. Run bash supabase/setup-email.sh with your Resend key.`}</div>
            </div>
            <span className={cx('tag', st.configured ? 'teal' : 'ember')}>{st.configured ? 'On' : 'Off'}</span>
          </div>
          {st.configured && (
            <div className="row wrap" style={{ gap: 8 }}>
              <Chip size="sm" variant="soft" icon="mail" onClick={testSummary} disabled={busy}>{busy ? 'Sending…' : 'Send me today’s summary'}</Chip>
            </div>
          )}
          {admin && st.recent.length > 0 && (
            <ul className="set-list" aria-label="Recent emails">
              {st.recent.slice(0, 6).map((r, i) => (
                <li key={i} className="set-row">
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="ellipsis">{r.subject ?? r.kind}</div>
                    <div className="t-caption muted ellipsis">{r.kind} · {r.recipient ?? '—'} · {new Date(r.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}{r.detail ? ` · ${r.detail}` : ''}</div>
                  </div>
                  <span className={cx('tag', r.status === 'sent' ? 'teal' : r.status === 'failed' ? 'ember' : undefined)}>{r.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Section>
  )
}

function TeamSection() {
  const toast = useToast()
  const { user } = useAuth()
  const { state, actions } = useStore()
  const canManage = user?.role === 'team' && (user.teamRole === 'Owner' || user.teamRole === 'Admin')
  const members = teamOf(state)
  const pending = state.teamInvites
  const [inviting, setInviting] = useState(false)
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newRole, setNewRole] = useState<Assignable>('Sales')
  const [removing, setRemoving] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const invite = async (e: FormEvent) => {
    e.preventDefault()
    if (newName.trim().length < 2 || !emailOk(newEmail)) { toast('Add a name and a valid email'); return }
    const email = newEmail.trim().toLowerCase()
    if (state.people.some((p) => p.email.toLowerCase() === email && p.role === 'team')) { toast('That email is already on the team'); return }
    setBusy(true)
    const ok = await actions.inviteTeammate(email, newName.trim(), newRole)
    setBusy(false)
    if (!ok) return
    // Email them the invite (Resend); the invite works either way when they sign up with this email.
    const sent = await callFunction<{ sent: boolean; reason?: string }>('team-invite', { email })
    toast(sent.sent ? `Invite emailed to ${email}` : `${newName.trim()} invited. ${sent.error || sent.reason || 'Email isn’t set up yet'}: share the sign-up link with them.`)
    setNewName(''); setNewEmail(''); setNewRole('Sales'); setInviting(false)
  }
  const changeRole = async (id: string, name: string, role: Assignable) => {
    if (await actions.setTeamRole(id, role)) toast(`${name} is now ${role}`)
  }
  const remove = async (id: string, name: string) => {
    setRemoving(null)
    if (await actions.setTeamRole(id, null)) toast(`${name} removed from the team`)
  }

  const sub = !state.loaded ? 'Loading the team' : `${members.length} ${members.length === 1 ? 'person' : 'people'} on the team${pending.length ? ` · ${pending.length} invited` : ''}`

  return (
    <Section title="Team" sub={sub}
      right={canManage ? <Chip size="sm" variant="soft" icon={inviting ? 'close' : 'plus'} onClick={() => setInviting((v) => !v)}>{inviting ? 'Cancel' : 'Invite teammate'}</Chip> : undefined}>
      {canManage && inviting && (
        <form className="set-invite inner" onSubmit={invite}>
          <input className="input" placeholder="Name" aria-label="Teammate name" value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus />
          <input className="input" placeholder="Email" type="email" aria-label="Teammate email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
          <select className="input" aria-label="Role" value={newRole} onChange={(e) => setNewRole(e.target.value as Assignable)}>
            {assignable.map((r) => <option key={r}>{r}</option>)}
          </select>
          <Chip type="submit" variant="primary" icon="send" disabled={busy}>{busy ? 'Saving' : 'Invite'}</Chip>
          <p className="t-caption muted" style={{ margin: 0, gridColumn: '1 / -1' }}>They get team access when they sign up with this email.</p>
        </form>
      )}
      <ul className="set-list">
        {members.map((m) => {
          const me = m.id === user?.id
          const editable = canManage && !me && m.teamRole !== 'Owner'
          return (
            <li key={m.id} className="set-member">
              <Avatar name={m.name} size={40} ink={m.teamRole === 'Owner'} />
              <span className="grow">
                <span className="t-medium ellipsis" style={{ display: 'block' }}>{m.name}{me ? ' (you)' : ''}</span>
                <span className="t-caption muted ellipsis" style={{ display: 'block' }}>{m.email}</span>
              </span>
              {removing === m.id ? (
                <>
                  <span className="t-caption">Remove from team?</span>
                  <Chip size="sm" variant="ghost" onClick={() => setRemoving(null)}>No</Chip>
                  <Chip size="sm" variant="primary" onClick={() => remove(m.id, m.name)}>Yes, remove</Chip>
                </>
              ) : editable ? (
                <>
                  <select className="input set-role" aria-label={`Role for ${m.name}`} value={m.teamRole ?? 'Sales'}
                    onChange={(e) => changeRole(m.id, m.name, e.target.value as Assignable)}>
                    {assignable.map((r) => <option key={r}>{r}</option>)}
                  </select>
                  <IconButton icon="close" size="xs" variant="soft" label={`Remove ${m.name} from the team`} onClick={() => setRemoving(m.id)} />
                </>
              ) : (
                <span className={cx('chip sm', m.teamRole === 'Owner' ? 'active' : 'soft')}>{m.teamRole ?? 'Team'}</span>
              )}
            </li>
          )
        })}
        {pending.map((t) => (
          <li key={t.email} className="set-member">
            <Avatar name={t.name || t.email} size={40} />
            <span className="grow">
              <span className="t-medium ellipsis" style={{ display: 'block' }}>{t.name || t.email}</span>
              <span className="t-caption muted ellipsis" style={{ display: 'block' }}>{t.email} · invited, not signed up yet</span>
            </span>
            <span className="chip sm soft">{t.teamRole}</span>
            {canManage && <IconButton icon="close" size="xs" variant="soft" label={`Cancel invite for ${t.email}`}
              onClick={() => { actions.cancelTeamInvite(t.email); toast(`Invite for ${t.email} cancelled`) }} />}
          </li>
        ))}
      </ul>
      {!canManage && state.loaded && <p className="t-caption muted" style={{ margin: '8px 0 0' }}>Only owners and admins can change the team.</p>}
    </Section>
  )
}

function SettingsForm() {
  const toast = useToast()
  const navigate = useNavigate()
  const { signOut, user } = useAuth()
  const { state, actions } = useStore()
  const st = state.settings
  const [dirty, setDirty] = useState(false)
  const touch = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setDirty(true) }

  // business
  const [biz, setBiz] = useState(() => saved(st, 'biz', 'Jetsetterss'))
  const [waNumber, setWaNumber] = useState(() => saved(st, 'waNumber', ''))
  const [igMain, setIgMain] = useState(() => saved(st, 'igMain', '@jetsetterss'))
  const [igAdv, setIgAdv] = useState(() => saved(st, 'igAdv', '@jetsetterss.advisors'))
  const [bizEmail, setBizEmail] = useState(() => saved(st, 'bizEmail', ''))

  // programme (marginMin / marginMax / seatBonus are read by the rest of the app)
  const [shareMin, setShareMin] = useState(() => savedText(st, 'marginMin', '70'))
  const [shareMax, setShareMax] = useState(() => savedText(st, 'marginMax', '80'))
  const [seatBonus, setSeatBonus] = useState(() => savedText(st, 'seatBonus', '1,000'))
  const [payoutDay, setPayoutDay] = useState(() => saved(st, 'payoutDay', 5))

  // squads
  const [deposit, setDeposit] = useState(() => savedText(st, 'deposit', '9,750'))
  const [balanceDays, setBalanceDays] = useState(() => savedText(st, 'balanceDays', '14'))

  // notifications
  const [notify, setNotify] = useState<Record<NotifyKey, boolean>>(() => saved(st, 'notify', { leads: true, payments: true, advisors: true, content: false }))

  // channels: whether each one is set up (details come from the business profile)
  const [channels, setChannels] = useState<Record<ChannelKey, ChannelState>>(() => saved(st, 'channelState', { whatsapp: 'off', instagram: 'off', email: 'off' }))
  const channelDetail = (k: ChannelKey) =>
    k === 'whatsapp' ? waNumber || 'Add your WhatsApp number in the business profile'
      : k === 'instagram' ? [igMain, igAdv].filter(Boolean).join(' · ') || 'Add your handles in the business profile'
      : bizEmail || 'Add your business email in the business profile'

  const shareErr = (() => {
    const a = Number(shareMin), b = Number(shareMax)
    if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b > 100) return 'Use numbers between 0 and 100'
    if (a > b) return 'The lower share must be below the upper share'
    return ''
  })()

  const save = () => {
    if (shareErr) { toast('Check the advisor share before saving'); return }
    if (bizEmail.trim() && !emailOk(bizEmail)) { toast('Check the business email before saving'); return }
    actions.saveSettings({
      biz, waNumber, igMain, igAdv, bizEmail: bizEmail.trim(), marginMin: shareMin, marginMax: shareMax, seatBonus, payoutDay,
      deposit, balanceDays, notify, channelState: channels,
    })
    setDirty(false)
    toast('Settings saved')
  }

  const toggleChannel = (key: ChannelKey) => {
    const c = channelRows.find((x) => x.key === key)!
    const next: ChannelState = channels[key] === 'off' ? (key === 'email' ? 'warming' : 'connected') : 'off'
    setChannels((cs) => ({ ...cs, [key]: next }))
    setDirty(true)
    toast(next === 'off' ? `${c.name} marked as not connected` : `${c.name} marked as connected. Save to keep it.`)
  }

  const doSignOut = async () => {
    await signOut()
    toast('Signed out')
    navigate('/sign-in', { replace: true })
  }

  return (
    <>
      <TopNav />
      <PageHead
        title="Settings"
        sub="Business profile, team, advisor programme and channels"
        actions={<>
          {dirty && <span className="t-caption muted" role="status">Unsaved changes</span>}
          <Chip icon="logout" onClick={doSignOut}>Sign out</Chip>
          <Chip variant="primary" icon="check" onClick={save} disabled={!state.loaded}>Save changes</Chip>
        </>}
      />

      <div className="set-grid">
        <Section title="Business profile" sub="Shown on quotes, invoices and your public pages">
          <div className="set-fields">
            <TextField id="biz-name" label="Business name" value={biz} onChange={touch(setBiz)} />
            <TextField id="biz-wa" label="WhatsApp business number" value={waNumber} onChange={touch(setWaNumber)} inputMode="tel" />
            <TextField id="biz-email" label="Business email" value={bizEmail} onChange={touch(setBizEmail)} type="email" />
            <TextField id="biz-ig" label="Instagram" value={igMain} onChange={touch(setIgMain)} />
            <TextField id="biz-ig-adv" label="Instagram for advisors" value={igAdv} onChange={touch(setIgAdv)} />
          </div>
        </Section>

        <TeamSection />
        <Section title="Advisor programme" sub="What advisors earn and when they’re paid">
          <div className="set-fields">
            <div className="field">
              <label htmlFor="share-min">Margin share</label>
              <div className="row" style={{ gap: 8 }}>
                <div className="set-input has-suffix grow">
                  <input id="share-min" className="input" inputMode="numeric" value={shareMin} onChange={(e) => touch(setShareMin)(e.target.value)} aria-label="Lowest margin share" aria-invalid={!!shareErr} />
                  <span className="set-affix end muted">%</span>
                </div>
                <span className="muted">to</span>
                <div className="set-input has-suffix grow">
                  <input className="input" inputMode="numeric" value={shareMax} onChange={(e) => touch(setShareMax)(e.target.value)} aria-label="Highest margin share" aria-invalid={!!shareErr} />
                  <span className="set-affix end muted">%</span>
                </div>
              </div>
              <div className={cx('t-caption', shareErr ? 'ember' : 'muted')}>{shareErr || `Advisors keep ${shareMin}–${shareMax}% of the margin`}</div>
            </div>
            <TextField id="seat-bonus" label="Seat bonus" prefix="₹" value={seatBonus} onChange={touch(setSeatBonus)} inputMode="numeric" hint="For every seat an advisor fills" />
            <div className="field">
              <label htmlFor="payout-day">Payout day</label>
              <select id="payout-day" className="input" value={payoutDay} onChange={(e) => touch(setPayoutDay)(Number(e.target.value))}>
                {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{ordinal(d)} of the month</option>)}
              </select>
              <div className="t-caption muted">After the trip ends</div>
            </div>
          </div>
        </Section>

        <Section title="Squad defaults" sub="Used when you create a new squad">
          <div className="set-fields">
            <TextField id="deposit" label="Deposit per seat" prefix="₹" value={deposit} onChange={touch(setDeposit)} inputMode="numeric" />
            <TextField id="balance-days" label="Balance due" suffix="days before travel" value={balanceDays} onChange={touch(setBalanceDays)} inputMode="numeric" />
          </div>
        </Section>

        <Section title="Notifications" sub="What pings you on WhatsApp and in the app">
          <ul className="set-list">
            {notifyRows.map((n) => (
              <li key={n.key} className="set-row">
                <span className="grow">
                  <span style={{ display: 'block' }}>{n.label}</span>
                  <span className="t-caption muted">{n.sub}</span>
                </span>
                <Toggle label={`${n.label} notifications`} checked={notify[n.key]} onChange={(v) => { setNotify((s) => ({ ...s, [n.key]: v })); setDirty(true) }} />
              </li>
            ))}
          </ul>
        </Section>

        <EmailSection />

        <Section title="Connected channels" sub="Where messages are sent from">
          <ul className="set-list">
            {channelRows.map((c) => (
              <li key={c.key} className="set-row">
                <span className="icon-btn soft" aria-hidden="true"><Icon name={c.icon} /></span>
                <span className="grow">
                  <span style={{ display: 'block' }}>{c.name}</span>
                  <span className="t-caption muted ellipsis" style={{ display: 'block' }}>{channelDetail(c.key)}</span>
                </span>
                {channels[c.key] === 'connected' && <span className="tag teal">Connected</span>}
                {channels[c.key] === 'warming' && <span className="tag ember">Warming up</span>}
                {channels[c.key] === 'off' && <span className="tag">Not connected</span>}
                <Chip size="sm" variant="soft" onClick={() => toggleChannel(c.key)}>{channels[c.key] === 'off' ? 'Mark connected' : 'Disconnect'}</Chip>
              </li>
            ))}
          </ul>
        </Section>

      </div>

      <div className="row between wrap set-foot">
        <span className="t-caption muted">Signed in as {user?.name ?? '—'} · <Link to="/profile" className="teal">My profile</Link></span>
        <div className="row" style={{ gap: 8 }}>
          <Chip icon="logout" onClick={doSignOut}>Sign out</Chip>
          <Chip variant="primary" icon="check" onClick={save} disabled={!state.loaded}>Save changes</Chip>
        </div>
      </div>
    </>
  )
}
