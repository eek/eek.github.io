export const TURNSTILE_ACTION = 'turnstile-spin-v2';

const BASE_JSON_HEADERS: Record<string, string> = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

export function isLocalUrl(url: URL): boolean {
  return url.hostname === '127.0.0.1' || url.hostname === 'localhost';
}

export function isAllowedOrigin(origin: string | null, url: URL, siteUrl: string): boolean {
  if (!origin) return false;
  if (origin === url.origin || origin === siteUrl || origin === 'https://www.eek.ro') return true;
  if (isLocalUrl(url) && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)) return true;
  return false;
}

export function corsHeaders(origin: string | null, url: URL, siteUrl: string): Record<string, string> {
  if (!origin || !isAllowedOrigin(origin, url, siteUrl)) return {};
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, authorization',
    vary: 'Origin',
  };
}

export function json(body: Record<string, unknown>, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...BASE_JSON_HEADERS, ...extraHeaders },
  });
}

export async function readSiteJson(
  request: Request,
  url: URL,
  siteUrl: string,
  maxBytes: number,
  extraHeaders: Record<string, string>,
): Promise<Record<string, unknown> | Response> {
  const origin = request.headers.get('origin');
  if (!isAllowedOrigin(origin, url, siteUrl)) return json({ error: 'origin' }, 403, extraHeaders);
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return json({ error: 'content_type' }, 415, extraHeaders);
  }
  const length = Number(request.headers.get('content-length'));
  if (!length || length > maxBytes) return json({ error: 'size' }, 413, extraHeaders);
  try {
    const data = await request.json();
    return data && typeof data === 'object' && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : json({ error: 'json' }, 400, extraHeaders);
  } catch {
    return json({ error: 'json' }, 400, extraHeaders);
  }
}

export async function verifyTurnstile(env: Env, token: string, ip: string | null): Promise<boolean> {
  const body = new URLSearchParams({
    secret: env.TURNSTILE_SECRET,
    response: token,
  });
  if (ip) body.set('remoteip', ip);

  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!r.ok) return false;
  const result = await r.json<{
    success: boolean;
    action?: string;
    metadata?: { result_with_testing_key?: boolean };
  }>();
  return (
    result.success === true &&
    (result.action === TURNSTILE_ACTION || result.metadata?.result_with_testing_key === true)
  );
}

export function base64url(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (const b of view) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function randomToken(): string {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256(text: string): Promise<string> {
  return base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

export async function secretEquals(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(da, db);
}

export function logError(event: string, err: unknown): void {
  const e = err as { code?: unknown; message?: unknown };
  console.error(
    JSON.stringify({
      event,
      code: typeof e?.code === 'string' ? e.code : undefined,
      message: err instanceof Error ? err.message : String(err),
    }),
  );
}
