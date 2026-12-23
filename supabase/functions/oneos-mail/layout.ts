// ONE OS email layout — formal, table-based HTML with inline styles (Gmail, Outlook, phone apps).
import { esc } from '../_shared/layout.ts'

export const ACCENT: Record<string, string> = { hq: '#033A4C', nivixpe: '#3B4FC4', jetsetterss: '#055B75', vimex: '#9A6816', dine: '#BA5847', personal: '#537C5E' }
export const NAME: Record<string, string> = { hq: 'HQ', nivixpe: 'NivixPe', jetsetterss: 'Jetsetterss', vimex: 'Vimex', dine: 'Dine Space', personal: 'Personal' }

export type Row = { label: string; value: string }
export type Mail = {
  title: string            // headline in the email
  greeting?: string        // e.g. "Dear Sahith,"
  intro?: string           // first paragraph
  html?: string            // extra paragraphs (already safe HTML)
  text?: string            // plain-text version of html (the text-only email part)
  code?: string            // large one-time code
  rows?: Row[]             // details table
  cta?: { label: string; href: string }
  after?: string           // paragraph after the button
  workspace?: string       // accent colour and badge
  preheader?: string
  signoff?: string         // defaults to "Regards,\nONE OS"
  footer?: string          // why they got this email
  apps?: boolean           // "Get ONE OS" links (website + Android app); on unless false
}

const SITE = (Deno.env.get('ONEOS_URL') ?? 'https://one-os-gamma.vercel.app').replace(/\/$/, '')
export const LINKS = { web: SITE, apk: `${SITE}/downloads/ONE-OS.apk` }

const btn = (href: string, label: string, bg: string, fg: string, border: string) =>
  `<td style="padding:0 8px 8px 0;"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${bg};border:1px solid ${border};border-radius:10px;">
   <a href="${href}" style="display:inline-block;padding:10px 16px;font-size:14px;font-weight:500;color:${fg};text-decoration:none;">${label}</a></td></tr></table></td>`

function apps() {
  return `<tr><td style="padding:14px 0 0;">
   <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:18px;"><tr><td style="padding:20px 24px;">
    <div style="font-size:15px;font-weight:500;color:#1F1F1F;margin:0 0 4px;">Get ONE OS</div>
    <div style="font-size:13px;line-height:1.55;color:#6A6A6A;margin:0 0 12px;">Use it in any browser, or install the Android app and sign in with the same email.</div>
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
     ${btn(LINKS.web, 'Open ONE OS on the web', '#1F1F1F', '#FFFFFF', '#1F1F1F')}
     ${btn(LINKS.apk, 'Download the Android app', '#FFFFFF', '#1F1F1F', '#D6D6D2')}
    </tr></table>
    <div style="font-size:12px;line-height:1.55;color:#8C8C8C;margin-top:4px;">Website: <a href="${LINKS.web}" style="color:#5A5A5A;">${LINKS.web.replace(/^https?:\/\//, '')}</a><br>
     Android: open the download on your phone, then tap the file to install (allow installs from your browser if Android asks).</div>
   </td></tr></table>
  </td></tr>`
}

const p = (t: string, color = '#3A3A3A') => `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${color};">${t}</p>`

export function layout(o: Mail) {
  const accent = ACCENT[o.workspace ?? 'hq'] ?? ACCENT.hq
  const rows = (o.rows ?? []).map((r) => `<tr>
      <td style="padding:11px 0;border-top:1px solid #ECECEC;font-size:14px;color:#7A7A7A;width:42%;">${esc(r.label)}</td>
      <td style="padding:11px 0;border-top:1px solid #ECECEC;font-size:14px;color:#2B2B2B;text-align:right;font-weight:500;">${esc(r.value)}</td></tr>`).join('')
  const sign = (o.signoff ?? 'Regards,\nONE OS').split('\n').map(esc).join('<br>')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(o.title)}</title></head>
<body style="margin:0;padding:0;background:#F2F2F0;font-family:Outfit,'Segoe UI',Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
<span style="display:none!important;opacity:0;height:0;width:0;overflow:hidden;mso-hide:all;">${esc(o.preheader ?? o.intro ?? '')}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2F2F0;padding:28px 12px;"><tr><td align="center">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;">
  <tr><td style="padding:0 6px 18px;">
   <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
    <td style="vertical-align:middle;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
     <td style="width:38px;height:38px;border-radius:12px;background:#1F1F1F;color:#FFFFFF;font-size:17px;font-weight:600;text-align:center;vertical-align:middle;">1</td>
     <td style="padding-left:10px;font-size:19px;letter-spacing:-0.3px;color:#1F1F1F;font-weight:500;">ONE OS</td>
    </tr></table></td>
    ${o.workspace && o.workspace !== 'hq' ? `<td align="right" style="vertical-align:middle;"><span style="display:inline-block;padding:5px 12px;border-radius:999px;background:${accent};color:#FFFFFF;font-size:12px;letter-spacing:.2px;">${esc(NAME[o.workspace] ?? o.workspace)}</span></td>` : ''}
   </tr></table>
  </td></tr>
  <tr><td style="background:#FFFFFF;border-radius:22px;border-top:4px solid ${accent};padding:34px 32px 30px;">
   <h1 style="margin:0 0 18px;font-size:24px;line-height:1.25;letter-spacing:-0.5px;font-weight:500;color:#1F1F1F;">${esc(o.title)}</h1>
   ${o.greeting ? p(esc(o.greeting)) : ''}
   ${o.intro ? p(esc(o.intro)) : ''}
   ${o.code ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 22px;"><tr><td align="center" style="background:#F6F6F4;border:1px solid #E6E6E2;border-radius:16px;padding:20px 12px;">
      <div style="font-family:'SFMono-Regular',Menlo,Consolas,monospace;font-size:34px;letter-spacing:10px;color:#1F1F1F;font-weight:600;">${esc(o.code)}</div></td></tr></table>` : ''}
   ${o.html ?? ''}
   ${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 10px;">${rows}</table>` : ''}
   ${o.cta ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 6px;"><tr><td style="background:${accent};border-radius:12px;">
     <a href="${esc(o.cta.href)}" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:500;color:#FFFFFF;text-decoration:none;">${esc(o.cta.label)}</a></td></tr></table>` : ''}
   ${o.after ? `<div style="margin-top:18px;">${p(esc(o.after), '#5A5A5A')}</div>` : ''}
   <p style="margin:24px 0 0;font-size:15px;line-height:1.6;color:#3A3A3A;">${sign}</p>
  </td></tr>
  ${o.apps === false ? '' : apps()}
  <tr><td style="padding:18px 10px 0;font-size:12px;line-height:1.6;color:#8C8C8C;text-align:center;">
   ${o.footer ?? 'You are receiving this because you have a ONE OS account.'}<br>
   This is an automated message from ONE OS — NivixPe · Jetsetterss · Vimex · Dine Space. Please do not share codes or links from this email.
  </td></tr>
 </table>
</td></tr></table></body></html>`
}

export function plain(o: Mail) {
  return [o.title, o.greeting, o.intro, o.text, o.code ? `Code: ${o.code}` : '', ...(o.rows ?? []).map((r) => `${r.label}: ${r.value}`),
    o.cta ? `${o.cta.label}: ${o.cta.href}` : '', o.after, (o.signoff ?? 'Regards,\nONE OS'),
    o.apps === false ? '' : `Get ONE OS\nWebsite: ${LINKS.web}\nAndroid app (APK): ${LINKS.apk}`, '—\nThis is an automated message from ONE OS.']
    .filter(Boolean).join('\n\n')
}

/** "23 Dec 2026, 7:30 PM IST" */
export const ist = (iso: string | null | undefined) => iso
  ? new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' IST'
  : 'Not set'
