const C = {
  paper: '#faf8f5',
  surface: '#ffffff',
  border: '#e4dfd7',
  ink: '#1e212a',
  body: '#333845',
  muted: '#575b66',
  navy: '#272935',
  onNavy: '#faf8f5',
  accent: '#b83224',
  accentLight: '#ff9e92',
};

const SERIF = "Georgia, 'Times New Roman', Times, serif";
const MONO = "Menlo, Monaco, Consolas, 'Courier New', monospace";

const DARK_CSS = `
@media (prefers-color-scheme: dark) {
  .ek-paper { background:#181a22 !important; }
  .ek-surface { background:#20232e !important; border-color:#323748 !important; }
  .ek-ink { color:#f4f1ed !important; }
  .ek-body { color:#d4d0c8 !important; }
  .ek-muted { color:#9ca1b0 !important; }
  .ek-link { color:#ff9e92 !important; }
  .ek-btn { background:#da4939 !important; }
}
@media (max-width: 600px) {
  .ek-pad { padding-left:20px !important; padding-right:20px !important; }
  .ek-h1 { font-size:24px !important; line-height:30px !important; }
}`;

export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function emailButton(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;margin:24px 0 8px">
<tr><td class="ek-btn" bgcolor="${C.accent}" style="border-radius:4px;background:${C.accent}">
<a href="${esc(href)}" style="display:inline-block;padding:13px 22px;font-family:${MONO};font-size:14px;font-weight:600;line-height:18px;color:#ffffff;text-decoration:none;border-radius:4px">${esc(label)}</a>
</td></tr></table>`;
}

export function renderEmailLayout(opts: {
  title: string;
  preheader: string;
  eyebrow: string;
  bodyHtml: string;
  footerHtml: string;
}): string {
  const spacer = '&#8199;&#65279;&#847;'.repeat(60);
  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${esc(opts.title)}</title>
<style>${DARK_CSS}</style>
</head>
<body class="ek-paper" style="margin:0;padding:0;background:${C.paper};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${esc(opts.preheader)}${spacer}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="ek-paper" bgcolor="${C.paper}" style="background:${C.paper}">
<tr><td align="center" style="padding:28px 12px 44px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">
<tr><td class="ek-pad" bgcolor="${C.navy}" style="background:${C.navy};border-radius:8px 8px 0 0;padding:22px 32px">
  <div style="font-family:${MONO};font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:${C.accentLight};margin:0 0 4px">${esc(opts.eyebrow)}</div>
  <div style="font-family:${MONO};font-size:17px;font-weight:600;color:${C.onNavy};margin:0">eek.ro</div>
</td></tr>
<tr><td class="ek-surface ek-pad" bgcolor="${C.surface}" style="background:${C.surface};border:1px solid ${C.border};border-top:0;border-radius:0 0 8px 8px;padding:30px 32px">
  ${opts.bodyHtml}
</td></tr>
<tr><td class="ek-pad" style="padding:20px 32px 0">
  <p class="ek-muted" style="margin:0;font-family:${MONO};font-size:12px;line-height:20px;color:${C.muted}">${opts.footerHtml}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export function buildConfirmEmail(opts: {
  kind: 'confirm' | 'already';
  confirmUrl: string | null;
  unsubscribeUrl: string | null;
  siteUrl: string;
  replyTo: string;
  late?: boolean;
}): { subject: string; html: string; text: string } {
  const p = (inner: string) =>
    `<p class="ek-body" style="margin:0 0 16px;font-family:${SERIF};font-size:17px;line-height:28px;color:${C.body}">${inner}</p>`;
  const h1 = (text: string) =>
    `<h1 class="ek-ink ek-h1" style="margin:0 0 16px;font-family:${SERIF};font-size:26px;font-weight:600;line-height:33px;color:${C.ink}">${esc(text)}</h1>`;
  const small = (inner: string) =>
    `<p class="ek-muted" style="margin:20px 0 0;font-family:${MONO};font-size:13px;line-height:21px;color:${C.muted}">${inner}</p>`;

  const lateNote = 'Sorry for the delay: the first delivery attempt hit a temporary snag, so this confirmation went out from the retry queue.';

  if (opts.kind === 'confirm') {
    const subject = 'Confirm your subscription to eek.ro';
    const bodyHtml =
      h1('One more click to confirm') +
      (opts.late ? p(lateNote) : '') +
      p('Thanks for signing up for my blog newsletter. I only send an email when a new post or sci-fi part goes live: longer technical notes, AI experiments, and occasional fiction.') +
      emailButton(opts.confirmUrl!, 'Confirm subscription') +
      small("This link expires in 48 hours. If you didn't request this, ignore this email and your address will be deleted automatically.");

    const text = [
      'One more click to confirm.',
      opts.late ? `\n${lateNote}` : '',
      '\nThanks for signing up for my blog newsletter. I only send an email when a new post or sci-fi part goes live.',
      `\nConfirm subscription: ${opts.confirmUrl}`,
      "\nThis link expires in 48 hours. If you didn't request this, ignore this email and your address will be deleted automatically.",
      `\n--\nRadu-Sebastian Amarie (${opts.siteUrl}) · ${opts.replyTo}`,
    ].join('\n');

    return {
      subject,
      html: renderEmailLayout({
        title: subject,
        preheader: 'Confirm your email to get new posts and sci-fi stories from eek.ro.',
        eyebrow: 'Newsletter · Double Opt-In',
        bodyHtml,
        footerHtml: `You received this because someone entered this address on <a class="ek-link" href="${esc(opts.siteUrl)}" style="color:${C.accent}">${esc(opts.siteUrl)}</a>. Reply to <a class="ek-link" href="mailto:${esc(opts.replyTo)}" style="color:${C.accent}">${esc(opts.replyTo)}</a>.`,
      }),
      text,
    };
  }

  const subject = "You're already subscribed to eek.ro";
  const bodyHtml =
    h1("You're already on the list") +
    p('This email address is already confirmed for new posts and sci-fi stories from eek.ro. Nothing else to do.') +
    small(`Want to leave the list? You can <a class="ek-link" href="${esc(opts.unsubscribeUrl!)}" style="color:${C.accent}">unsubscribe in one click</a>.`);

  const text = [
    "You're already on the list.",
    '\nThis email address is already confirmed for new posts and sci-fi stories from eek.ro. Nothing else to do.',
    `\nUnsubscribe anytime: ${opts.unsubscribeUrl}`,
    `\n--\nRadu-Sebastian Amarie (${opts.siteUrl}) · ${opts.replyTo}`,
  ].join('\n');

  return {
    subject,
    html: renderEmailLayout({
      title: subject,
      preheader: "You're already confirmed — nothing else to do.",
      eyebrow: 'Newsletter',
      bodyHtml,
      footerHtml: `Radu-Sebastian Amarie · <a class="ek-link" href="${esc(opts.siteUrl)}" style="color:${C.accent}">${esc(opts.siteUrl)}</a> · <a class="ek-link" href="${esc(opts.unsubscribeUrl!)}" style="color:${C.accent}">Unsubscribe</a>`,
    }),
    text,
  };
}

const QUEUEABLE_CODES = new Set([
  'E_RATE_LIMIT_EXCEEDED',
  'E_DAILY_LIMIT_EXCEEDED',
  'E_DELIVERY_FAILED',
  'E_INTERNAL_SERVER_ERROR',
]);

export class EmailSendError extends Error {
  code: string;
  queueable: boolean;
  suppressed: boolean;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.queueable = QUEUEABLE_CODES.has(code);
    this.suppressed = code === 'E_RECIPIENT_SUPPRESSED';
  }
}

export async function sendEmail(
  env: Env,
  opts: {
    to: string;
    subject: string;
    html: string;
    text: string;
    headers?: Record<string, string>;
  },
): Promise<string> {
  try {
    const res = await env.EMAIL.send({
      to: opts.to,
      from: { email: env.FROM_EMAIL, name: env.FROM_NAME },
      replyTo: env.REPLY_TO,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
      ...(opts.headers ? { headers: opts.headers } : {}),
    });
    return res.messageId;
  } catch (err) {
    const e = err as { code?: unknown; message?: unknown };
    const code = typeof e?.code === 'string' ? e.code : 'E_UNKNOWN';
    const message = err instanceof Error ? err.message : String(err);
    throw new EmailSendError(code, message);
  }
}
