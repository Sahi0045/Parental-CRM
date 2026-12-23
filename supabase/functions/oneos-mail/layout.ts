// ONE OS email layout: table-based HTML with inline styles (Gmail, Outlook, phone apps).
import { esc } from '../_shared/layout.ts'

export const ACCENT: Record<string, string> = { hq: '#333333', nivixpe: '#3B4FC4', jetsetterss: '#055B75', vimex: '#9A6816', dine: '#BA5847', personal: '#537C5E' }
export const NAME: Record<string, string> = { hq: 'HQ', nivixpe: 'NivixPe', jetsetterss: 'Jetsetterss', vimex: 'Vimex', dine: 'Dine Space', personal: 'Personal' }

export type Row = { label: string; value: string }

export function layout(o: { title: string; preheader?: string; intro?: string; html?: string; rows?: Row[]; cta?: { label: string; href: string }; workspace?: string; footer?: string }) {
  const accent = ACCENT[o.workspace ?? 'hq'] ?? ACCENT.hq
  const rows = (o.rows ?? []).map((r) => `<tr>
      <td style="padding:10px 0;border-top:1px solid #EBEBEB;font-size:14px;color:#8A8A8A;">${esc(r.label)}</td>
      <td style="padding:10px 0;border-top:1px solid #EBEBEB;font-size:14px;color:#333333;text-align:right;">${esc(r.value)}</td></tr>`).join('')
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.title)}</title></head>
<body style="margin:0;padding:0;background:#F4F4F4;font-family:Outfit,'Segoe UI',Helvetica,Arial,sans-serif;">
<span style="display:none!important;opacity:0;height:0;width:0;overflow:hidden;">${esc(o.preheader ?? '')}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F4F4;padding:24px 12px;"><tr><td align="center">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
  <tr><td style="padding:0 4px 16px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
   <td style="width:40px;height:40px;border-radius:20px;background:#333333;color:#FFFFFF;font-size:18px;text-align:center;vertical-align:middle;">1</td>
   <td style="padding-left:10px;font-size:20px;letter-spacing:-0.5px;color:#333333;">ONE OS</td>
   ${o.workspace && o.workspace !== 'hq' ? `<td style="padding-left:10px;"><span style="display:inline-block;padding:4px 10px;border-radius:999px;background:${accent};color:#FFFFFF;font-size:12px;">${esc(NAME[o.workspace] ?? o.workspace)}</span></td>` : ''}
  </tr></table></td></tr>
  <tr><td style="background:#FFFFFF;border-radius:28px;padding:32px 28px;">
   <h1 style="margin:0 0 12px;font-size:26px;line-height:1.2;letter-spacing:-0.8px;font-weight:400;color:#333333;">${esc(o.title)}</h1>
   ${o.intro ? `<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#555555;">${esc(o.intro)}</p>` : ''}
   ${o.html ?? ''}
   ${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0;">${rows}</table>` : ''}
   ${o.cta ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:22px;"><tr><td style="background:${accent};border-radius:999px;">
     <a href="${esc(o.cta.href)}" style="display:inline-block;padding:14px 26px;font-size:15px;color:#FFFFFF;text-decoration:none;">${esc(o.cta.label)}</a></td></tr></table>` : ''}
  </td></tr>
  <tr><td style="padding:16px 8px;font-size:12px;line-height:1.5;color:#8A8A8A;text-align:center;">${o.footer ?? 'Sent by ONE OS · NivixPe · Jetsetterss · Vimex · Dine Space'}</td></tr>
 </table>
</td></tr></table></body></html>`
}

export function plain(o: { title: string; intro?: string; text?: string; rows?: Row[]; cta?: { label: string; href: string } }) {
  return [o.title, o.intro, o.text, ...(o.rows ?? []).map((r) => `${r.label}: ${r.value}`), o.cta ? `${o.cta.label}: ${o.cta.href}` : ''].filter(Boolean).join('\n\n')
}
