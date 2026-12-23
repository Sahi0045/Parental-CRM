// Branded email layout: table-based HTML with inline styles so it renders in Gmail, Outlook and phone apps.
import { env } from './core.ts'

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Plain text written in the app → safe HTML paragraphs, with links made clickable. */
export function textToHtml(text: string) {
  return text.trim().split(/\n{2,}/).map((para) => {
    const safe = esc(para).replace(/\n/g, '<br>')
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#055B75;">$1</a>')
    return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#333333;">${safe}</p>`
  }).join('')
}

export type Row = { label: string; value: string; href?: string }

export function layout(opts: { title: string; preheader?: string; intro?: string; html?: string; rows?: Row[]; cta?: { label: string; href: string }; footer?: string }) {
  const rows = (opts.rows ?? []).map((r) => `
    <tr>
      <td style="padding:10px 0;border-top:1px solid #EBEBEB;font-size:14px;color:#8A8A8A;">${esc(r.label)}</td>
      <td style="padding:10px 0;border-top:1px solid #EBEBEB;font-size:14px;color:#333333;text-align:right;">${r.href ? `<a href="${esc(r.href)}" style="color:#055B75;text-decoration:none;">${esc(r.value)}</a>` : esc(r.value)}</td>
    </tr>`).join('')
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(opts.title)}</title></head>
<body style="margin:0;padding:0;background:#F4F4F4;font-family:Outfit,'Segoe UI',Helvetica,Arial,sans-serif;">
<span style="display:none!important;opacity:0;height:0;width:0;overflow:hidden;">${esc(opts.preheader ?? '')}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F4F4;padding:24px 12px;"><tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
    <tr><td style="padding:0 4px 16px;">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td style="width:40px;height:40px;border-radius:20px;background:#333333;color:#FFFFFF;font-size:20px;text-align:center;vertical-align:middle;">j</td>
        <td style="padding-left:10px;font-size:20px;letter-spacing:-0.5px;color:#333333;">jetsetterss</td>
      </tr></table>
    </td></tr>
    <tr><td style="background:#FFFFFF;border-radius:28px;padding:32px 28px;">
      <h1 style="margin:0 0 12px;font-size:26px;line-height:1.2;letter-spacing:-0.8px;font-weight:400;color:#333333;">${esc(opts.title)}</h1>
      ${opts.intro ? `<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#555555;">${esc(opts.intro)}</p>` : ''}
      ${opts.html ?? ''}
      ${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 8px;">${rows}</table>` : ''}
      ${opts.cta ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:22px;"><tr><td style="background:#055B75;border-radius:999px;">
        <a href="${esc(opts.cta.href)}" style="display:inline-block;padding:14px 26px;font-size:15px;color:#FFFFFF;text-decoration:none;">${esc(opts.cta.label)}</a>
      </td></tr></table>` : ''}
    </td></tr>
    <tr><td style="padding:18px 8px;font-size:12px;line-height:1.5;color:#8A8A8A;text-align:center;">
      ${opts.footer ?? `Jetsetterss Advisor Studio · <a href="${env.appUrl}" style="color:#8A8A8A;">${env.appUrl.replace(/^https?:\/\//, '')}</a>`}
    </td></tr>
  </table>
</td></tr></table></body></html>`
}

/** Plain-text version of the same email. */
export function plain(opts: { title: string; intro?: string; text?: string; rows?: Row[]; cta?: { label: string; href: string } }) {
  return [opts.title, '', opts.intro ?? '', opts.text ?? '', ...(opts.rows ?? []).map((r) => `${r.label}: ${r.value}`), '', opts.cta ? `${opts.cta.label}: ${opts.cta.href}` : '', '', '— Jetsetterss']
    .filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n').trim()
}
