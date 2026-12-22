import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Icon, type IconName } from '../components/Icon'
import { Avatar, Chip, IconButton, PageHead, cx } from '../components/ui'
import { useToast } from '../components/overlay'
import { team } from '../data'
import { useStore } from '../store'
import { useAuth } from '../auth'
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

const roles = ['Owner', 'Admin', 'Sales', 'Operations'] as const
type Role = (typeof roles)[number]
type Member = { name: string; email: string; role: Role }

const initialTeam: Member[] = [
  { name: 'Jetsetterss', email: 'hello@jetsetterss.com', role: 'Owner' },
  ...team.map((n, i) => ({
    name: n,
    email: n.split(' ')[0].toLowerCase() + '@jetsetterss.com',
    role: (['Admin', 'Sales', 'Operations'] as Role[])[i % 3],
  })),
]

type Channel = { key: string; name: string; icon: IconName; detail: string; state: 'connected' | 'warming' | 'off' }
const initialChannels: Channel[] = [
  { key: 'whatsapp', name: 'WhatsApp Business', icon: 'message', detail: '+91 98100 42424', state: 'connected' },
  { key: 'instagram', name: 'Instagram', icon: 'camera', detail: '@jetsetterss · @jetsetterss.advisors', state: 'connected' },
  { key: 'email', name: 'Email', icon: 'mail', detail: 'trips@jetsetterss.com', state: 'warming' },
]

const notifyRows = [
  { key: 'leads', label: 'Leads', sub: 'New enquiries, replies and quotes due' },
  { key: 'payments', label: 'Payments', sub: 'Deposits, balances and refunds' },
  { key: 'advisors', label: 'Advisors', sub: 'Applications, Academy progress and payouts' },
  { key: 'content', label: 'Content', sub: 'Posts going live and reach milestones' },
] as const
type NotifyKey = (typeof notifyRows)[number]['key']

const ordinal = (n: number) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th')

/* Read a saved setting, falling back to the default when it is missing or the wrong shape. */
function saved<T>(settings: Record<string, unknown>, key: string, fallback: T): T {
  const v = settings[key]
  if (v === undefined || v === null) return fallback
  if (Array.isArray(fallback)) return (Array.isArray(v) ? v : fallback) as T
  if (typeof fallback === 'object') return (typeof v === 'object' && !Array.isArray(v) ? { ...fallback, ...(v as object) } : fallback) as T
  return (typeof v === typeof fallback ? v : fallback) as T
}

/* Remounts the form after "Reset sample data" so every field re-reads the store. */
export default function Settings() {
  const [gen, setGen] = useState(0)
  return <SettingsForm key={gen} onReset={() => setGen((g) => g + 1)} />
}

function SettingsForm({ onReset }: { onReset: () => void }) {
  const toast = useToast()
  const navigate = useNavigate()
  const { signOut, user } = useAuth()
  const { state, actions } = useStore()
  const st = state.settings
  const [dirty, setDirty] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const touch = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setDirty(true) }

  // business
  const [biz, setBiz] = useState(() => saved(st, 'biz', 'Jetsetterss'))
  const [waNumber, setWaNumber] = useState(() => saved(st, 'waNumber', '+91 98100 42424'))
  const [igMain, setIgMain] = useState(() => saved(st, 'igMain', '@jetsetterss'))
  const [igAdv, setIgAdv] = useState(() => saved(st, 'igAdv', '@jetsetterss.advisors'))

  // team
  const [members, setMembers] = useState<Member[]>(() => saved(st, 'members', initialTeam))
  const [inviting, setInviting] = useState(false)
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newRole, setNewRole] = useState<Role>('Sales')

  // programme
  const [shareMin, setShareMin] = useState(() => saved(st, 'shareMin', '70'))
  const [shareMax, setShareMax] = useState(() => saved(st, 'shareMax', '80'))
  const [seatBonus, setSeatBonus] = useState(() => saved(st, 'seatBonus', '1,000'))
  const [payoutDay, setPayoutDay] = useState(() => saved(st, 'payoutDay', 5))

  // squads
  const [deposit, setDeposit] = useState(() => saved(st, 'deposit', '9,750'))
  const [balanceDays, setBalanceDays] = useState(() => saved(st, 'balanceDays', '14'))

  // notifications
  const [notify, setNotify] = useState<Record<NotifyKey, boolean>>(() => saved(st, 'notify', { leads: true, payments: true, advisors: true, content: false }))

  // channels
  const [channels, setChannels] = useState<Channel[]>(() => saved(st, 'channels', initialChannels))

  const shareErr = (() => {
    const a = Number(shareMin), b = Number(shareMax)
    if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b > 100) return 'Use numbers between 0 and 100'
    if (a > b) return 'The lower share must be below the upper share'
    return ''
  })()

  const save = () => {
    if (shareErr) { toast('Check the advisor share before saving'); return }
    actions.saveSettings({ biz, waNumber, igMain, igAdv, members, shareMin, shareMax, seatBonus, payoutDay, deposit, balanceDays, notify, channels })
    setDirty(false)
    toast('Settings saved')
  }

  const cycleRole = (i: number) => {
    const pick: Role[] = roles.filter((r) => r !== 'Owner')
    setMembers((m) => m.map((x, j) => (j === i ? { ...x, role: pick[(pick.indexOf(x.role) + 1) % pick.length] } : x)))
    setDirty(true)
  }
  const removeMember = (i: number) => {
    const m = members[i]
    setMembers((all) => all.filter((_, j) => j !== i))
    setDirty(true)
    toast(`${m.name} removed from the team`)
  }
  const invite = (e: FormEvent) => {
    e.preventDefault()
    if (newName.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(newEmail.trim())) { toast('Add a name and a valid email'); return }
    setMembers((m) => [...m, { name: newName.trim(), email: newEmail.trim(), role: newRole }])
    toast(`Invite sent to ${newName.trim()}`)
    setNewName(''); setNewEmail(''); setNewRole('Sales'); setInviting(false); setDirty(true)
  }

  const toggleChannel = (key: string) => {
    const c = channels.find((x) => x.key === key)
    if (!c) return
    const next: Channel['state'] = c.state === 'off' ? (c.key === 'email' ? 'warming' : 'connected') : 'off'
    setChannels((cs) => cs.map((x) => (x.key === key ? { ...x, state: next } : x)))
    setDirty(true)
    toast(next === 'off' ? `${c.name} disconnected` : `${c.name} connected`)
  }

  return (
    <>
      <TopNav />
      <PageHead
        title="Settings"
        sub="Business profile, team, advisor programme and channels"
        actions={<>
          {dirty && <span className="t-caption muted" role="status">Unsaved changes</span>}
          <Chip icon="logout" onClick={() => { signOut(); toast('Signed out'); navigate('/sign-in', { replace: true }) }}>Sign out</Chip>
          <Chip variant="primary" icon="check" onClick={save}>Save changes</Chip>
        </>}
      />

      <div className="set-grid">
        <Section title="Business profile" sub="Shown on quotes, invoices and your public pages">
          <div className="set-fields">
            <TextField id="biz-name" label="Business name" value={biz} onChange={touch(setBiz)} />
            <TextField id="biz-wa" label="WhatsApp business number" value={waNumber} onChange={touch(setWaNumber)} inputMode="tel" />
            <TextField id="biz-ig" label="Instagram" value={igMain} onChange={touch(setIgMain)} />
            <TextField id="biz-ig-adv" label="Instagram for advisors" value={igAdv} onChange={touch(setIgAdv)} />
          </div>
        </Section>

        <Section title="Team" sub={`${members.length} people can sign in`}
          right={<Chip size="sm" variant="soft" icon={inviting ? 'close' : 'plus'} onClick={() => setInviting((v) => !v)}>{inviting ? 'Cancel' : 'Invite teammate'}</Chip>}>
          {inviting && (
            <form className="set-invite inner" onSubmit={invite}>
              <input className="input" placeholder="Name" aria-label="Teammate name" value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus />
              <input className="input" placeholder="Email" type="email" aria-label="Teammate email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
              <select className="input" aria-label="Role" value={newRole} onChange={(e) => setNewRole(e.target.value as Role)}>
                {roles.filter((r) => r !== 'Owner').map((r) => <option key={r}>{r}</option>)}
              </select>
              <Chip type="submit" variant="primary" icon="send">Send invite</Chip>
            </form>
          )}
          <ul className="set-list">
            {members.map((m, i) => (
              <li key={m.email} className="set-member">
                <Avatar name={m.name} size={40} ink={m.role === 'Owner'} />
                <span className="grow">
                  <span className="t-medium ellipsis" style={{ display: 'block' }}>{m.name}</span>
                  <span className="t-caption muted ellipsis" style={{ display: 'block' }}>{m.email}</span>
                </span>
                {m.role === 'Owner' ? (
                  <span className="chip sm active">Owner</span>
                ) : (
                  <>
                    <button type="button" className="chip sm soft" onClick={() => cycleRole(i)} title="Change role" aria-label={`${m.name}: ${m.role}. Change role`}>{m.role}</button>
                    <IconButton icon="close" size="xs" variant="soft" label={`Remove ${m.name}`} onClick={() => removeMember(i)} />
                  </>
                )}
              </li>
            ))}
          </ul>
        </Section>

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
            <TextField id="seat-bonus" label="Seat bonus" prefix="₹" value={seatBonus} onChange={touch(setSeatBonus)} inputMode="numeric" hint="For every Shimla seat an advisor fills" />
            <div className="field">
              <label htmlFor="payout-day">Payout day</label>
              <select id="payout-day" className="input" value={payoutDay} onChange={(e) => touch(setPayoutDay)(Number(e.target.value))}>
                {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{ordinal(d)} of the month</option>)}
              </select>
              <div className="t-caption muted">After the trip ends</div>
            </div>
          </div>
        </Section>

        <Section title="Squad defaults" sub="Used when you create a new Shimla Squad">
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

        <Section title="Connected channels" sub="Where messages are sent from">
          <ul className="set-list">
            {channels.map((c) => (
              <li key={c.key} className="set-row">
                <span className="icon-btn soft" aria-hidden="true"><Icon name={c.icon} /></span>
                <span className="grow">
                  <span style={{ display: 'block' }}>{c.name}</span>
                  <span className="t-caption muted ellipsis" style={{ display: 'block' }}>{c.detail}</span>
                </span>
                {c.state === 'connected' && <span className="tag teal">Connected</span>}
                {c.state === 'warming' && <span className="tag ember">Warming until 22 Dec</span>}
                {c.state === 'off' && <span className="tag">Not connected</span>}
                <Chip size="sm" variant="soft" onClick={() => toggleChannel(c.key)}>{c.state === 'off' ? 'Connect' : 'Disconnect'}</Chip>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Data" sub="Saved in this browser">
          {confirmReset ? (
            <div className="stack sm" role="alert">
              <p style={{ margin: 0 }}>Replace everything you’ve added or changed (leads, squads, posts, campaigns, invites, notifications and settings) with the sample data? This can’t be undone.</p>
              <div className="row wrap" style={{ gap: 8 }}>
                <Chip size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Chip>
                <Chip size="sm" variant="primary" onClick={() => { actions.reset(); toast('Sample data restored'); onReset() }}>Yes, reset</Chip>
              </div>
            </div>
          ) : (
            <div className="row between wrap" style={{ gap: 12 }}>
              <span className="t-caption muted">Start again from the sample leads, squads and posts.</span>
              <Chip size="sm" variant="soft" onClick={() => setConfirmReset(true)}>Reset sample data</Chip>
            </div>
          )}
        </Section>
      </div>

      <div className="row between wrap set-foot">
        <span className="t-caption muted">Signed in as {user?.name ?? '—'} · <Link to="/profile" className="teal">My profile</Link></span>
        <div className="row" style={{ gap: 8 }}>
          <Chip icon="logout" onClick={() => { signOut(); toast('Signed out'); navigate('/sign-in', { replace: true }) }}>Sign out</Chip>
          <Chip variant="primary" icon="check" onClick={save}>Save changes</Chip>
        </div>
      </div>
    </>
  )
}
