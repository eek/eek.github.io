import { buildConfirmEmail, EmailSendError, sendEmail } from './email';
import {
  base64url,
  corsHeaders,
  json,
  logError,
  randomToken,
  readSiteJson,
  secretEquals,
  sha256,
  verifyTurnstile,
} from './http';

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const CONFIRM_HOURS = 48;
const REPEAT_MINUTES = 10;
const MAX_PENDING = 500;
const QUEUE_HOURS = 72;
const BATCH_SIZE = 25;
const MAX_BODY_BYTES = 200_000;

type SubRow = {
  id: string;
  status: 'pending' | 'active';
  confirm_sent_at: string | null;
};

async function hmacKey(env: Env): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(env.SUBSCRIBE_KEY),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

async function createManageToken(env: Env, id: string): Promise<string> {
  const mac = await crypto.subtle.sign('HMAC', await hmacKey(env), new TextEncoder().encode(`unsub:${id}`));
  return `${id}.${base64url(mac)}`;
}

async function verifyManageToken(env: Env, token: unknown): Promise<string | null> {
  if (typeof token !== 'string' || token.length > 200) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [id, mac] = parts;
  if (!/^[0-9a-f-]{36}$/.test(id) || !/^[A-Za-z0-9_-]{43}$/.test(mac)) return null;
  const bytes = Uint8Array.from(atob(mac.replace(/-/g, '+').replace(/_/g, '/') + '='), (c) => c.charCodeAt(0));
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(env), bytes, new TextEncoder().encode(`unsub:${id}`));
  return ok ? id : null;
}

function unsubApiUrl(siteUrl: string, token: string): string {
  return `${siteUrl}/api/unsubscribe?t=${encodeURIComponent(token)}`;
}

function unsubPageUrl(siteUrl: string, token: string): string {
  return `${siteUrl}/newsletter/unsubscribe/#t=${encodeURIComponent(token)}`;
}

async function requireAdmin(request: Request, env: Env): Promise<boolean> {
  const auth = request.headers.get('authorization') ?? '';
  if (!env.NEWSLETTER_ADMIN_TOKEN || !auth.startsWith('Bearer ')) return false;
  return secretEquals(auth.slice(7), env.NEWSLETTER_ADMIN_TOKEN);
}

async function handleSubscribe(
  request: Request,
  env: Env,
  url: URL,
  headers: Record<string, string>,
): Promise<Response> {
  const ip = request.headers.get('cf-connecting-ip');
  const data = await readSiteJson(request, url, env.SITE_URL, 8_000, headers);
  if (data instanceof Response) return data;

  const { success: underLimit } = await env.SUBSCRIBE_LIMIT.limit({ key: ip ?? 'unknown' });
  if (!underLimit) return json({ error: 'rate_limited' }, 429, headers);

  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL_RE.test(email)) return json({ error: 'email' }, 400, headers);

  const captcha = data.token;
  if (typeof captcha !== 'string' || !captcha || captcha.length > 4096) {
    return json({ error: 'captcha' }, 400, headers);
  }
  if (!(await verifyTurnstile(env, captcha, ip))) {
    return json({ error: 'captcha' }, 403, headers);
  }

  const now = new Date();
  const nowIso = now.toISOString();
  await env.DB.prepare("DELETE FROM subscribers WHERE status = 'pending' AND confirm_expires < ?")
    .bind(nowIso)
    .run();

  const row = await env.DB.prepare('SELECT id, status, confirm_sent_at FROM subscribers WHERE email = ?')
    .bind(email)
    .first<SubRow>();

  // Quiet anti-repeat cooldown + anti-enumeration.
  if (row?.confirm_sent_at && now.getTime() - Date.parse(row.confirm_sent_at) < REPEAT_MINUTES * 60_000) {
    return json({ ok: true }, 200, headers);
  }

  if (row?.status === 'active') {
    await env.DB.prepare('UPDATE subscribers SET confirm_sent_at = ? WHERE id = ?').bind(nowIso, row.id).run();
    const unsubToken = await createManageToken(env, row.id);
    const mail = buildConfirmEmail({
      kind: 'already',
      confirmUrl: null,
      unsubscribeUrl: unsubPageUrl(env.SITE_URL, unsubToken),
      siteUrl: env.SITE_URL,
      replyTo: env.REPLY_TO,
    });
    try {
      await sendEmail(env, { to: email, ...mail });
    } catch (err) {
      logError('subscribe_already_mail_failed', err);
    }
    return json({ ok: true }, 200, headers);
  }

  if (!row) {
    const pending = await env.DB.prepare("SELECT COUNT(*) AS n FROM subscribers WHERE status = 'pending'").first<number>('n');
    if ((pending ?? 0) >= MAX_PENDING) return json({ error: 'busy' }, 503, headers);
  }

  const token = randomToken();
  const hash = await sha256(token);
  const expires = new Date(now.getTime() + CONFIRM_HOURS * 3_600_000).toISOString();
  const id = row?.id ?? crypto.randomUUID();

  if (!row) {
    await env.DB.prepare(
      'INSERT INTO subscribers (id, email, status, confirm_hash, confirm_expires, confirm_sent_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
      .bind(id, email, 'pending', hash, expires, nowIso, nowIso)
      .run();
  } else {
    await env.DB.prepare(
      'UPDATE subscribers SET confirm_hash = ?, confirm_expires = ?, confirm_sent_at = ?, confirm_queued_at = NULL WHERE id = ?',
    )
      .bind(hash, expires, nowIso, id)
      .run();
  }

  // Token goes in #t= fragment so email security link scanners and access logs never see or trigger it.
  const confirmUrl = `${env.SITE_URL}/newsletter/confirm/#t=${token}`;
  const mail = buildConfirmEmail({
    kind: 'confirm',
    confirmUrl,
    unsubscribeUrl: null,
    siteUrl: env.SITE_URL,
    replyTo: env.REPLY_TO,
  });

  try {
    await sendEmail(env, { to: email, ...mail });
  } catch (err) {
    logError('subscribe_mail_failed', err);
    if (err instanceof EmailSendError && err.queueable) {
      const until = new Date(now.getTime() + QUEUE_HOURS * 3_600_000).toISOString();
      await env.DB.prepare(
        'UPDATE subscribers SET confirm_sent_at = NULL, confirm_queued_at = ?, confirm_expires = ? WHERE id = ?',
      )
        .bind(nowIso, until, id)
        .run();
      return json({ ok: true, queued: true }, 200, headers);
    }
    if (!row) {
      await env.DB.prepare('DELETE FROM subscribers WHERE id = ?').bind(id).run();
    } else {
      await env.DB.prepare('UPDATE subscribers SET confirm_sent_at = NULL WHERE id = ?').bind(id).run();
    }
    return json({ error: 'mail' }, 502, headers);
  }

  return json({ ok: true }, 200, headers);
}

async function handleConfirm(
  request: Request,
  env: Env,
  url: URL,
  headers: Record<string, string>,
): Promise<Response> {
  const data = await readSiteJson(request, url, env.SITE_URL, 2_000, headers);
  if (data instanceof Response) return data;

  if (typeof data.token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(data.token)) {
    return json({ error: 'expired' }, 410, headers);
  }

  const nowIso = new Date().toISOString();
  const row = await env.DB.prepare('SELECT id, confirm_expires FROM subscribers WHERE confirm_hash = ?')
    .bind(await sha256(data.token))
    .first<{ id: string; confirm_expires: string }>();

  if (!row || row.confirm_expires < nowIso) return json({ error: 'expired' }, 410, headers);

  await env.DB.prepare(
    "UPDATE subscribers SET status = 'active', confirm_hash = NULL, confirm_expires = NULL, confirm_sent_at = NULL, confirm_queued_at = NULL, confirmed_at = COALESCE(confirmed_at, ?) WHERE id = ?",
  )
    .bind(nowIso, row.id)
    .run();

  const manageToken = await createManageToken(env, row.id);
  return json({ ok: true, unsubscribeUrl: unsubPageUrl(env.SITE_URL, manageToken) }, 200, headers);
}

// RFC 8058 One-Click Unsubscribe: POST deletes immediately; GET redirects to interactive confirmation page.
async function handleUnsubscribe(request: Request, env: Env, url: URL): Promise<Response> {
  const token = url.searchParams.get('t') ?? '';
  if (request.method === 'GET') {
    return Response.redirect(unsubPageUrl(env.SITE_URL, token), 303);
  }
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { allow: 'GET, POST' } });
  }
  const id = await verifyManageToken(env, token);
  if (id) {
    await env.DB.prepare('DELETE FROM subscribers WHERE id = ?').bind(id).run();
  }
  return new Response('You have been unsubscribed from eek.ro.', {
    status: 200,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
}

async function handleUnsubscribeConfirm(
  request: Request,
  env: Env,
  url: URL,
  headers: Record<string, string>,
): Promise<Response> {
  const data = await readSiteJson(request, url, env.SITE_URL, 2_000, headers);
  if (data instanceof Response) return data;
  const id = await verifyManageToken(env, data.token);
  if (!id) return json({ error: 'invalid' }, 404, headers);
  await env.DB.prepare('DELETE FROM subscribers WHERE id = ?').bind(id).run();
  return json({ ok: true }, 200, headers);
}

async function handleStats(request: Request, env: Env): Promise<Response> {
  if (!(await requireAdmin(request, env))) return json({ error: 'auth' }, 401);
  const counts = await env.DB.prepare(
    'SELECT status, COUNT(*) AS n, SUM(CASE WHEN confirm_queued_at IS NOT NULL THEN 1 ELSE 0 END) AS queued FROM subscribers GROUP BY status',
  ).all<{ status: string; n: number; queued: number }>();
  const editions = await env.DB.prepare(
    'SELECT e.slug, e.subject, e.created_at, COUNT(s.subscriber_id) AS delivered FROM editions e LEFT JOIN sent_log s ON s.edition_slug = e.slug GROUP BY e.slug ORDER BY e.created_at DESC LIMIT 10',
  ).all<{ slug: string; subject: string; created_at: string; delivered: number }>();
  return json({ ok: true, counts: counts.results, editions: editions.results });
}

async function handleSend(request: Request, env: Env): Promise<Response> {
  if (!(await requireAdmin(request, env))) return json({ error: 'auth' }, 401);

  let data: {
    slug?: unknown;
    subject?: unknown;
    html?: unknown;
    text?: unknown;
    testTo?: unknown;
  };
  try {
    data = await request.json();
  } catch {
    return json({ error: 'json' }, 400);
  }

  const slug = typeof data.slug === 'string' && /^[a-z0-9-]{2,120}$/.test(data.slug) ? data.slug : null;
  const subject =
    typeof data.subject === 'string' && data.subject.trim().length > 0 && data.subject.length <= 200
      ? data.subject.trim()
      : null;
  const html = typeof data.html === 'string' && data.html.length > 0 && data.html.length <= MAX_BODY_BYTES ? data.html : null;
  const text = typeof data.text === 'string' && data.text.length > 0 && data.text.length <= MAX_BODY_BYTES ? data.text : null;

  if (!slug || !subject || !html || !text) return json({ error: 'edition' }, 400);

  // Test mode: send once to a single address without saving edition or touching subscriber list.
  if (typeof data.testTo === 'string') {
    const testEmail = data.testTo.trim().toLowerCase();
    if (!EMAIL_RE.test(testEmail)) return json({ error: 'test_email' }, 400);
    const previewUnsub = `${env.SITE_URL}/newsletter/unsubscribe/`;
    const msgId = await sendEmail(env, {
      to: testEmail,
      subject: `[Test] ${subject}`,
      html: html.replaceAll('{{unsubscribe_url}}', previewUnsub),
      text: text.replaceAll('{{unsubscribe_url}}', previewUnsub),
    });
    return json({ ok: true, testTo: testEmail, messageId: msgId });
  }

  const nowIso = new Date().toISOString();
  await env.DB.prepare('INSERT OR IGNORE INTO editions (slug, subject, html, text, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(slug, subject, html, text, nowIso)
    .run();

  const stored = await env.DB.prepare('SELECT subject, html, text FROM editions WHERE slug = ?')
    .bind(slug)
    .first<{ subject: string; html: string; text: string }>();
  if (!stored) return json({ error: 'edition_missing' }, 500);

  const pendingSql = `FROM subscribers s WHERE s.status = 'active' AND NOT EXISTS (SELECT 1 FROM sent_log l WHERE l.edition_slug = ? AND l.subscriber_id = s.id)`;
  const { results: batch } = await env.DB.prepare(
    `SELECT s.id, s.email ${pendingSql} ORDER BY s.confirmed_at LIMIT ${BATCH_SIZE}`,
  )
    .bind(slug)
    .all<{ id: string; email: string }>();

  let sent = 0;
  let failed = 0;
  let suppressed = 0;
  let stopped: string | null = null;

  for (const sub of batch) {
    const token = await createManageToken(env, sub.id);
    const oneClickUrl = unsubApiUrl(env.SITE_URL, token);
    const pageUrl = unsubPageUrl(env.SITE_URL, token);

    try {
      await sendEmail(env, {
        to: sub.email,
        subject: stored.subject,
        html: stored.html.replaceAll('{{unsubscribe_url}}', pageUrl),
        text: stored.text.replaceAll('{{unsubscribe_url}}', pageUrl),
        headers: {
          'List-Unsubscribe': `<${oneClickUrl}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          'X-Campaign-ID': slug,
        },
      });
      await env.DB.prepare('INSERT OR IGNORE INTO sent_log (edition_slug, subscriber_id, sent_at) VALUES (?, ?, ?)')
        .bind(slug, sub.id, new Date().toISOString())
        .run();
      sent++;
    } catch (err) {
      logError('broadcast_send_failed', err);
      if (err instanceof EmailSendError && err.suppressed) {
        await env.DB.prepare('DELETE FROM subscribers WHERE id = ?').bind(sub.id).run();
        suppressed++;
        continue;
      }
      failed++;
      if (err instanceof EmailSendError && err.queueable) {
        stopped = err.code;
        break;
      }
    }
  }

  const remaining = await env.DB.prepare(`SELECT COUNT(*) AS n ${pendingSql}`).bind(slug).first<number>('n');
  return json({ ok: true, slug, sent, failed, suppressed, remaining: remaining ?? 0, stopped });
}

async function processQueuedConfirmations(env: Env): Promise<void> {
  const nowIso = new Date().toISOString();
  await env.DB.prepare("DELETE FROM subscribers WHERE status = 'pending' AND confirm_expires < ?")
    .bind(nowIso)
    .run();

  const { results } = await env.DB.prepare(
    "SELECT id, email FROM subscribers WHERE status = 'pending' AND confirm_queued_at <= ? AND confirm_expires > ? ORDER BY confirm_queued_at LIMIT 20",
  )
    .bind(nowIso, nowIso)
    .all<{ id: string; email: string }>();

  let sent = 0;
  for (const row of results) {
    const token = randomToken();
    const expires = new Date(Date.now() + CONFIRM_HOURS * 3_600_000).toISOString();
    await env.DB.prepare('UPDATE subscribers SET confirm_hash = ?, confirm_expires = ? WHERE id = ?')
      .bind(await sha256(token), expires, row.id)
      .run();

    const mail = buildConfirmEmail({
      kind: 'confirm',
      confirmUrl: `${env.SITE_URL}/newsletter/confirm/#t=${token}`,
      unsubscribeUrl: null,
      siteUrl: env.SITE_URL,
      replyTo: env.REPLY_TO,
      late: true,
    });

    try {
      await sendEmail(env, { to: row.email, ...mail });
      await env.DB.prepare('UPDATE subscribers SET confirm_sent_at = ?, confirm_queued_at = NULL WHERE id = ?')
        .bind(new Date().toISOString(), row.id)
        .run();
      sent++;
    } catch (err) {
      logError('queued_confirm_failed', err);
      if (err instanceof EmailSendError && err.queueable) break;
      await env.DB.prepare('UPDATE subscribers SET confirm_queued_at = NULL WHERE id = ?').bind(row.id).run();
    }
  }

  if (results.length > 0) {
    console.log(JSON.stringify({ event: 'queued_confirmations', sent, remaining: results.length - sent }));
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const headers = corsHeaders(request.headers.get('origin'), url, env.SITE_URL);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    try {
      if (url.pathname === '/api/health' && request.method === 'GET') {
        return json({ ok: true, service: 'eek-newsletter' }, 200, headers);
      }
      if (url.pathname === '/api/subscribe' && request.method === 'POST') {
        return await handleSubscribe(request, env, url, headers);
      }
      if (url.pathname === '/api/confirm' && request.method === 'POST') {
        return await handleConfirm(request, env, url, headers);
      }
      if (url.pathname === '/api/unsubscribe') {
        return await handleUnsubscribe(request, env, url);
      }
      if (url.pathname === '/api/unsubscribe-confirm' && request.method === 'POST') {
        return await handleUnsubscribeConfirm(request, env, url, headers);
      }
      if (url.pathname === '/api/stats' && request.method === 'GET') {
        return await handleStats(request, env);
      }
      if (url.pathname === '/api/send' && request.method === 'POST') {
        return await handleSend(request, env);
      }
      return json({ error: 'not_found' }, 404, headers);
    } catch (err) {
      logError('unhandled_error', err);
      return json({ error: 'internal' }, 500, headers);
    }
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(processQueuedConfirmations(env));
  },
} satisfies ExportedHandler<Env>;
