import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Card, Chip, Hero, Tile } from '../components/ui'
import { useStore } from '../store'

type Msg = { me: boolean; text: string; links?: [string, string][] }
const ANSWERS: [RegExp, Msg][] = [
  [/cash|runway|burn|finance/i, { me: false, text: 'Group cash is ₹86Cr with a net burn of ₹3.9Cr a month, so about 22 months of runway. NivixPe is 61% of the burn; Vimex and Jetsetterss are cash-positive.', links: [['Open finance', '/finance']] }],
  [/aurora|investor|series|term/i, { me: false, text: 'Aurora is at term sheet v3: ₹45Cr of the ₹120Cr round at ₹480Cr pre. Open points: 1× preference and the 8% ESOP top-up. Diligence is 72% done; regulatory is the slowest track.', links: [['Open Aurora', '/nivixpe/investors/aurora-ventures']] }],
  [/trip|fleet|vimex|driver/i, { me: false, text: 'Vimex has 1,284 trips today at 87% utilisation. VX-2280 is running 22 minutes late; TS09 EA 4412 is 3 days past service and idles 58 minutes a day.', links: [['Open Vimex', '/vimex'], ['Fuel', '/vimex/fuel']] }],
  [/dine|restaurant|nye|new year/i, { me: false, text: 'Dec 31 bookings are 2.4× last year. I’d open waitlists at the top 40 restaurants. That change is waiting in Approvals.', links: [['Approvals', '/approvals']] }],
  [/campaign|jetsetterss|booking|commission/i, { me: false, text: 'Monsoon Escapes leads at 5.2× ROI. The December commission run is ₹14.2L across 214 advisors; one payout is disputed.', links: [['Campaign', '/jetsetterss/campaigns/monsoon-escapes'], ['Commissions', '/jetsetterss/commissions']] }],
]
const FALLBACK: Msg = { me: false, text: 'In this demo I answer from the sample data. Try asking about runway, Aurora, Vimex trips, New Year’s Eve at Dine Space, or Jetsetterss campaigns.' }
const SUGGEST = ['What’s our runway?', 'Where is Aurora at?', 'Any Vimex issues today?', 'Plan for NYE at Dine Space']

export function Ai() {
  const [msgs, setMsgs] = useState<Msg[]>([{ me: false, text: 'Good to see you. I read across all four businesses and your calendar. I draft and summarise; you approve anything that sends money, messages or access.' }])
  const [q, setQ] = useState('')
  const [typing, setTyping] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { const p = sessionStorage.getItem('one.ask'); if (p) { sessionStorage.removeItem('one.ask'); ask(p) } }, [])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs, typing])
  const ask = (text: string) => {
    if (!text.trim()) return
    setMsgs(m => [...m, { me: true, text }]); setQ(''); setTyping(true)
    setTimeout(() => { setTyping(false); setMsgs(m => [...m, ANSWERS.find(([re]) => re.test(text))?.[1] ?? FALLBACK]) }, 700)
  }
  return (
    <>
      <Hero title="ONE AI" sub="Powered by Gemini on your Pixel · drafts only, you approve"><Link className="chip" to="/voice"><Icon name="mic" size={18} />Talk</Link><Link className="chip" to="/settings">Permissions</Link></Hero>
      <Card style={{ minHeight: 'min(640px, 70dvh)' }}>
        <div className="msgs" aria-live="polite">
          {msgs.map((m, i) => m.me ? <div key={i} className="bubble-me">{m.text}</div> : (
            <div key={i} className="bubble-ai"><Tile tone="jetsetterss" size={36} round><Icon name="sparkle" size={18} /></Tile>
              <div className="body"><span>{m.text}</span>{m.links && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{m.links.map(([l, to]) => <Link key={to} className="chip" style={{ height: 38 }} to={to}>{l}</Link>)}</div>}</div></div>
          ))}
          {typing && <div className="bubble-ai"><Tile tone="jetsetterss" size={36} round><Icon name="sparkle" size={18} /></Tile><div className="body"><span className="skel" style={{ width: 120, height: 12 }} /></div></div>}
          <div ref={end} />
        </div>
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>{SUGGEST.map(s => <Chip key={s} kind="soft" onClick={() => ask(s)}>{s}</Chip>)}</div>
        <form className="composer" onSubmit={e => { e.preventDefault(); ask(q) }}>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Ask about any business…" aria-label="Message ONE AI" />
          <Link className="iconbtn" to="/voice" aria-label="Voice"><Icon name="mic" /></Link>
          <button className="iconbtn" style={{ background: 'var(--one-text)', color: 'var(--one-on-primary)' }} aria-label="Send"><Icon name="send" /></button>
        </form>
      </Card>
    </>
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
