import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Card, Hero } from '../components/ui'
import { toneVars } from '../data/workspaces'
import { tap } from '../native'
import { supabase, fire } from '../lib/supabase'
import { useStore } from '../store'

type Msg = { id: number; me: boolean; text: string; at: number; links?: [string, string][] }
type Reply = Omit<Msg, 'id' | 'me' | 'at'>
const ANSWERS: [RegExp, Reply][] = [
  [/prep|meeting|call/i, { text: 'Here’s your prep:\n• Goal: agree the two open points and a signing date.\n• Their position: keep 1× non-participating preference.\n• Your ask: 8% ESOP top-up post-money.\n• Suggested close: accept 1× if ESOP lands at 8%.', links: [['Open Aurora', '/nivixpe/investors/aurora-ventures'], ['Calendar', '/calendar']] }],
  [/cash|runway|burn|finance/i, { text: 'Group cash is ₹86Cr with a net burn of ₹3.9Cr a month — about 22 months of runway.\n• NivixPe is 61% of the burn.\n• Vimex and Jetsetterss are cash-positive.\n• Payables of ₹2.1Cr are due in the next 7 days.', links: [['Open finance', '/finance']] }],
  [/aurora|investor|series|term/i, { text: 'Aurora is at term sheet v3: ₹45Cr of the ₹120Cr round at ₹480Cr pre-money.\n• Open points: 1× preference and the 8% ESOP top-up.\n• Diligence is 72% done; regulatory is the slowest track.', links: [['Open Aurora', '/nivixpe/investors/aurora-ventures']] }],
  [/trip|fleet|vimex|driver|fuel/i, { text: 'Vimex today: 1,284 trips at 87% utilisation.\n• VX-2280 is running 22 minutes late.\n• TS09 EA 4412 is 3 days past service and idles 58 min/day.\n• Fuel spend is 8% over plan this week.', links: [['Open Vimex', '/vimex'], ['Fuel', '/vimex/fuel']] }],
  [/dine|restaurant|nye|new year/i, { text: 'Dec 31 bookings are 2.4× last year. My suggestion:\n• Open waitlists at the top 40 restaurants.\n• Push the NYE early-bird offer to repeat diners.\n• Staff two extra support agents on the night.\nThe waitlist change is waiting in Approvals.', links: [['Approvals', '/approvals'], ['Offers', '/dine/offers']] }],
  [/campaign|jetsetterss|booking|commission|marketing/i, { text: 'Monsoon Escapes leads at 5.2× ROI.\n• December commission run: ₹14.2L across 214 advisors.\n• One payout (Zoya F.) is disputed.\n• STAFF50 coupon is leaking on two sites.', links: [['Campaign', '/jetsetterss/campaigns/monsoon-escapes'], ['Commissions', '/jetsetterss/commissions']] }],
  [/today|day|schedule|agenda/i, { text: 'You have 6 things today:\n• 10:30 Board prep with CFO\n• 11:30 Creative review\n• 14:00 Aurora diligence call\n• 16:30 Fleet ops check-in\n• 18:30 Evening run\nYour longest free block is 12:30–14:00.', links: [['Open calendar', '/calendar']] }],
]
const FALLBACK: Reply = { text: 'In this demo I answer from the sample data. Try asking about your day, runway, Aurora, Vimex, New Year’s Eve at Dine Space or Jetsetterss campaigns.' }
const SUGGEST: [string, string, string, 'nivixpe' | 'jetsetterss' | 'vimex' | 'dine'][] = [
  ['bank', 'Where is Aurora at?', 'Series A status', 'nivixpe'], ['cal', 'What does my day look like?', 'Schedule and free time', 'jetsetterss'],
  ['truck', 'Any Vimex issues today?', 'Trips, fleet, fuel', 'vimex'], ['utensils', 'Plan NYE at Dine Space', 'Bookings and offers', 'dine'],
]
const LIVE_SUGGEST: typeof SUGGEST = [
  ['checksq', 'What needs my approval?', 'Waiting across all businesses', 'nivixpe'], ['cal', 'What’s on today?', 'Your meetings', 'jetsetterss'],
  ['inbox', 'Any unread messages?', 'Email and WhatsApp', 'vimex'], ['sparkle', 'Give me a quick summary', 'Everything at once', 'dine'],
]
const timeOf = (t: number) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

function Rich({ text }: { text: string }) {
  const lines = text.split('\n'), out: React.ReactNode[] = []
  let list: string[] = []
  const flush = () => { if (list.length) { out.push(<ul key={out.length}>{list.map((l, i) => <li key={i}>{l}</li>)}</ul>); list = [] } }
  lines.forEach(l => { if (l.startsWith('• ')) list.push(l.slice(2)); else { flush(); out.push(<p key={out.length}>{l}</p>) } })
  flush()
  return <>{out}</>
}

/** Signed in: answer from the real data (no model connected yet). */
async function liveAnswer(): Promise<Reply> {
  const d = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const [a, e, t] = await Promise.all([
    supabase.from('approvals_oneos').select('title, workspace').eq('status', 'pending').limit(5),
    supabase.from('events_oneos').select('title, starts_at').gte('starts_at', `${d}T00:00:00+05:30`).lte('starts_at', `${d}T23:59:59+05:30`).order('starts_at').limit(6),
    supabase.from('threads_oneos').select('contact_name').eq('unread', true).limit(5),
  ])
  const time = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
  const lines = ['A language model isn’t connected to ONE AI yet, so here’s what I can see in your data right now:']
  lines.push(`• ${a.data?.length ?? 0} approval${a.data?.length === 1 ? '' : 's'} waiting${a.data?.length ? ': ' + a.data.map(x => x.title).join('; ') : ''}`)
  lines.push(`• ${e.data?.length ?? 0} meeting${e.data?.length === 1 ? '' : 's'} today${e.data?.length ? ': ' + e.data.map(x => `${time(x.starts_at)} ${x.title}`).join('; ') : ''}`)
  lines.push(`• ${t.data?.length ?? 0} unread conversation${t.data?.length === 1 ? '' : 's'}${t.data?.length ? ': ' + t.data.map(x => x.contact_name).join(', ') : ''}`)
  return { text: lines.join('\n'), links: [['Approvals', '/approvals'], ['Calendar', '/calendar'], ['Inbox', '/inbox']] }
}

export function Ai() {
  const { profile, toast, live, session } = useStore()
  const SUG = live ? LIVE_SUGGEST : SUGGEST
  const [msgs, setMsgs] = useState<Msg[]>(() => { if (live) return []; try { return JSON.parse(sessionStorage.getItem('one.chat') || '[]') } catch { return [] } })
  useEffect(() => {
    if (!live) return
    supabase.from('chat_messages_oneos').select('*').order('created_at', { ascending: false }).limit(40).then(({ data }) => {
      if (data) setMsgs(m => m.length ? m : data.reverse().map((r, i) => ({ id: Date.parse(r.created_at) + i, me: r.role === 'user', text: r.body, at: Date.parse(r.created_at), links: r.links?.length ? r.links : undefined })))
    })
  }, [live])
  const save = (role: 'user' | 'assistant', body: string, links?: [string, string][]) => { if (live) fire(supabase.from('chat_messages_oneos').insert({ role, body, links: links ?? [] })) }
  const [q, setQ] = useState('')
  const [typing, setTyping] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { if (!live) try { sessionStorage.setItem('one.chat', JSON.stringify(msgs.slice(-40))) } catch { /* ignore */ } }, [msgs, live])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs, typing])
  const ask = (text: string) => {
    const t = text.trim(); if (!t || typing) return
    tap()
    setMsgs(m => [...m, { id: Date.now(), me: true, text: t, at: Date.now() }]); setQ(''); setTyping(true); save('user', t)
    if (input.current) input.current.style.height = ''
    const reply = (r: Reply) => { setTyping(false); setMsgs(m => [...m, { id: Date.now() + 1, me: false, at: Date.now(), ...r }]); save('assistant', r.text, r.links) }
    if (live) { void liveAnswer().then(reply, () => reply({ text: 'I couldn’t read your data just now. Check your connection and try again.' })); return }
    setTimeout(() => reply(ANSWERS.find(([re]) => re.test(t))?.[1] ?? FALLBACK), 900)
  }
  useEffect(() => { const p = sessionStorage.getItem('one.ask'); if (p) { sessionStorage.removeItem('one.ask'); ask(p) } }, [])
  const copy = (t: string) => { navigator.clipboard?.writeText(t.replace(/• /g, '- ')).then(() => toast('Copied'), () => toast('Couldn’t copy')) }

  return (
    <div className="ch-wrap">
      <section className="ch-main">
        <header className="ch-head">
          <span className="gtile" style={{ ...toneVars('jetsetterss'), ['--sz' as string]: '44px' }}><Icon name="sparkle" size={24} duo /></span>
          <span className="txt"><b>ONE AI</b><span className="t-cap muted"><i className="ch-online" />Online · drafts only</span></span>
          <Link className="iconbtn" to="/voice" aria-label="Talk"><Icon name="mic" /></Link>
          <button className="iconbtn" aria-label="New chat" onClick={() => { setMsgs([]); if (live && session?.userId) fire(supabase.from('chat_messages_oneos').delete().eq('user_id', session.userId)); toast('New chat') }} disabled={!msgs.length}><Icon name="plus" /></button>
        </header>

        <div className="ch-msgs" aria-live="polite">
          {msgs.length === 0 ? (
            <div className="ch-welcome">
              <span className="gtile" style={{ ...toneVars('jetsetterss'), ['--sz' as string]: '72px' }}><Icon name="sparkle" size={38} duo /></span>
              <h1 className="t-heading">How can I help, {profile.name}?</h1>
              <p className="muted">{live ? 'Ask about your approvals, today’s meetings or unread messages. I answer from your real data; a language model connects later.' : 'I read across all four businesses and your calendar. I draft and summarise — you approve anything that sends money, messages or access.'}</p>
              <div className="ch-suggest">
                {SUG.map(([i, t, sub, tone]) => (
                  <button key={t} onClick={() => ask(t)}><span className="gtile" style={{ ...toneVars(tone), ['--sz' as string]: '40px' }}><Icon name={i} size={22} duo /></span><b>{t}</b><span className="t-cap muted">{sub}</span></button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="ch-divider"><span>Today</span></div>
              {msgs.map(m => m.me ? (
                <div key={m.id} className="ch-row me"><div className="ch-bubble me">{m.text}</div><span className="ch-time">{timeOf(m.at)}</span></div>
              ) : (
                <div key={m.id} className="ch-row ai">
                  <span className="gtile ch-av" style={{ ...toneVars('jetsetterss'), ['--sz' as string]: '30px' }}><Icon name="sparkle" size={16} duo /></span>
                  <div className="ch-col">
                    <div className="ch-bubble ai"><Rich text={m.text} />
                      {m.links && <div className="ch-links">{m.links.map(([l, to]) => <Link key={to} className="chip" to={to}>{l}<Icon name="arrow" size={16} /></Link>)}</div>}
                    </div>
                    <span className="ch-time">ONE AI · {timeOf(m.at)}<button onClick={() => copy(m.text)} aria-label="Copy answer"><Icon name="file" size={14} />Copy</button></span>
                  </div>
                </div>
              ))}
              {typing && <div className="ch-row ai"><span className="gtile ch-av" style={{ ...toneVars('jetsetterss'), ['--sz' as string]: '30px' }}><Icon name="sparkle" size={16} duo /></span><div className="ch-bubble ai ch-typing" aria-label="ONE AI is typing"><i /><i /><i /></div></div>}
              {!typing && <div className="ch-quick">{SUG.filter(s => !msgs.some(m => m.text === s[1])).slice(0, 3).map(s => <button key={s[1]} className="chip soft" onClick={() => ask(s[1])}>{s[1]}</button>)}</div>}
            </>
          )}
          <div ref={end} />
        </div>

        <form className="ch-composer" onSubmit={e => { e.preventDefault(); ask(q) }}>
          <Link className="ch-btn" to="/scan" aria-label="Scan a document"><Icon name="camera" /></Link>
          <textarea ref={input} rows={1} value={q} placeholder="Message ONE AI…" aria-label="Message ONE AI"
            onChange={e => { setQ(e.target.value); e.target.style.height = ''; e.target.style.height = Math.min(120, e.target.scrollHeight) + 'px' }}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(q) } }} />
          {q.trim() ? <button className="ch-send" aria-label="Send"><Icon name="send" weight="fill" size={20} /></button>
            : <Link className="ch-btn" to="/voice" aria-label="Voice"><Icon name="mic" /></Link>}
        </form>
      </section>

      <aside className="ch-side">
        <Card><h2 className="t-title">Try asking</h2>
          {(live ? LIVE_SUGGEST.map(x => x[1]) : ['What does my day look like?', 'What’s our runway?', 'Where is Aurora at?', 'Any Vimex issues today?', 'How are Jetsetterss campaigns doing?']).map(t => (
            <button key={t} className="row" style={{ width: '100%' }} onClick={() => ask(t)}><span className="ic"><Icon name="sparkle" size={20} duo /></span><span className="txt"><span className="t-strong">{t}</span></span></button>
          ))}
        </Card>
        <Card><h2 className="t-title">What ONE AI can do</h2>
          {([['check', 'Read business data', 'good'], ['check', 'Draft replies and briefs', 'good'], ['lock', 'Send messages — only with your OK', 'warning'], ['x', 'Move money — never', 'critical'], ['x', 'Read Personal — off', 'critical']] as const).map(([i, t, tone]) => (
            <div key={t} className="row"><span className="ic" style={toneVars(tone)}><Icon name={i} size={18} weight="bold" /></span><span className="txt"><span className="t-strong">{t}</span></span></div>
          ))}
          <Link className="chip" to="/settings">Change permissions</Link>
        </Card>
      </aside>
    </div>
  )
}

type SR = { start: () => void; stop: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; interimResults: boolean; lang: string }
export function Voice() {
  const nav = useNavigate()
  const [state, setState] = useState<'idle' | 'listening' | 'done'>('idle')
  const [text, setText] = useState('')
  const rec = useRef<SR | null>(null)
  const Ctor = (window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition
  const start = () => {
    setText(''); setState('listening')
    if (Ctor) {
      const r = new Ctor(); r.lang = 'en-IN'; r.interimResults = true
      r.onresult = e => setText(Array.from(e.results).map(x => x[0].transcript).join(' '))
      r.onend = () => setState('done'); rec.current = r
      try { r.start(); return } catch { /* fall through to sample */ }
    }
    const sample = 'Any Vimex issues today?'; let i = 0
    const t = setInterval(() => { i++; setText(sample.slice(0, i)); if (i >= sample.length) { clearInterval(t); setState('done') } }, 45)
  }
  return (
    <>
      <Hero title="Voice" sub={Ctor ? 'Speak naturally. Say “Hey Google, ask ONE OS…” on your Pixel.' : 'Microphone isn’t available here, so this plays a sample question.'} />
      <Card kind="deep" className="state" style={{ minHeight: 460 }}>
        <button className={`fp ${state === 'listening' ? 'busy' : ''}`} style={{ width: 132, height: 132, background: 'var(--one-card)', color: 'var(--one-text)' }} onClick={() => state === 'listening' ? rec.current?.stop() : start()} aria-label={state === 'listening' ? 'Stop listening' : 'Start listening'}>
          <Icon name="mic" size={52} />
        </button>
        <h2 className="t-title">{state === 'listening' ? 'Listening…' : state === 'done' ? 'Got it' : 'Tap to talk'}</h2>
        <p style={{ margin: 0, minHeight: 24, opacity: .9 }}>{text || 'Ask about any business, your day or an approval.'}</p>
        {state === 'done' && text && <button className="chip soft" onClick={() => { sessionStorage.setItem('one.ask', text); nav('/ai') }}>Ask ONE AI</button>}
      </Card>
    </>
  )
}

export function Scan() {
  const { toast } = useStore()
  const [img, setImg] = useState<string | null>(null)
  return (
    <>
      <Hero title="Scan" sub="Receipts, invoices and business cards" />
      <div className="grid cols-2" style={{ ['--cols' as string]: 'minmax(0,1fr) minmax(0,1fr)' }}>
        <div className="col">
          <Card kind="fixed" className="state" style={{ minHeight: 380, overflow: 'hidden' }}>
            {img ? <img src={img} alt="Scanned document" style={{ maxHeight: 320, borderRadius: 16 }} /> : <><Icon name="camera" size={52} /><p style={{ margin: 0, opacity: .85 }}>Point the camera at a receipt or invoice.</p></>}
            <label className="chip soft" style={{ cursor: 'pointer' }}>
              <Icon name="camera" size={18} />{img ? 'Retake' : 'Open camera'}
              <input type="file" accept="image/*" capture="environment" hidden onChange={e => { const f = e.target.files?.[0]; if (f) setImg(URL.createObjectURL(f)) }} />
            </label>
          </Card>
        </div>
        <div className="col">
          <Card>
            <h2 className="t-title">{img ? 'Detected (sample reading)' : 'What happens next'}</h2>
            {img ? <>
              {[['Type', 'Fuel receipt'], ['Amount', '₹4,860'], ['Vendor', 'HP Petrol, Madhapur'], ['Suggested', 'Vimex · Fuel · TS09 EB 7781']].map(([k, v]) => <div className="field" key={k}><span className="muted">{k}</span><b>{v}</b></div>)}
              <button className="btn" onClick={() => { toast('Saved to Vimex fuel log (demo)'); setImg(null) }}>Save to Vimex</button>
            </> : <p className="muted" style={{ margin: 0 }}>ONE AI reads the amount, vendor and date, suggests the right business and category, and waits for you to confirm before saving.</p>}
          </Card>
        </div>
      </div>
    </>
  )
}
