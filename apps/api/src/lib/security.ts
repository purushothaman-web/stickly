const IPV4_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;

export function parseAllowedHosts(raw: string | undefined): string[] {
  const value = raw?.trim() || 'pbs.twimg.com,video.twimg.com';
  return value
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowedMediaUrl(rawUrl: string, allowedHosts: string[]): URL | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  if (url.port && url.port !== '443') return null;

  const host = url.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.startsWith('[') || IPV4_RE.test(host)) {
    return null;
  }

  const allowed = allowedHosts.some((entry) =>
    entry.startsWith('.') ? host.endsWith(entry) : host === entry || host.endsWith(`.${entry}`),
  );

  return allowed ? url : null;
}

export async function fetchWithAllowlistRedirects(
  initialUrl: URL,
  allowedHosts: string[],
  signal: AbortSignal,
  maxHops = 3,
): Promise<Response> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxHops; hop++) {
    const res = await fetch(currentUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal,
      headers: {
        'User-Agent': 'SticklyMediaProxy/1.0',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        throw new Error('REDIRECT_MISSING_LOCATION');
      }
      let resolved: string;
      try {
        resolved = new URL(location, currentUrl).toString();
      } catch {
        throw new Error('REDIRECT_INVALID_URL');
      }
      const nextUrl = isAllowedMediaUrl(resolved, allowedHosts);
      if (!nextUrl) {
        throw new Error('REDIRECT_DISALLOWED_HOST');
      }
      currentUrl = nextUrl;
      continue;
    }

    return res;
  }

  throw new Error('TOO_MANY_REDIRECTS');
}

const encoder = new TextEncoder();

async function hmacHex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function buildSignedMediaPath(
  upstreamUrl: string,
  secret: string | undefined,
  ttlSec = 900,
): Promise<string> {
  const params = new URLSearchParams({ u: upstreamUrl });
  if (secret) {
    const exp = String(Math.floor(Date.now() / 1000) + ttlSec);
    const sig = await hmacHex(secret, `${upstreamUrl}|${exp}`);
    params.set('exp', exp);
    params.set('sig', sig);
  }
  return `/api/media?${params.toString()}`;
}

export async function verifySignedMediaParams(
  params: URLSearchParams,
  secret: string | undefined,
): Promise<{ ok: true; url: string } | { ok: false; reason: string }> {
  const rawUrl = params.get('u');
  if (!rawUrl) {
    return { ok: false, reason: 'MISSING_URL' };
  }
  if (!secret) {
    return { ok: true, url: rawUrl };
  }

  const exp = params.get('exp');
  const sig = params.get('sig');
  if (!exp || !sig) {
    return { ok: false, reason: 'MISSING_SIGNATURE' };
  }

  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || expNum < Math.floor(Date.now() / 1000)) {
    return { ok: false, reason: 'EXPIRED_SIGNATURE' };
  }

  const expected = await hmacHex(secret, `${rawUrl}|${exp}`);
  if (!timingSafeEqualHex(sig.toLowerCase(), expected.toLowerCase())) {
    return { ok: false, reason: 'INVALID_SIGNATURE' };
  }

  return { ok: true, url: rawUrl };
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

export function checkRateLimit(
  key: string,
  limitPerMin: number,
  now = Date.now(),
): { allowed: boolean; retryAfterSec: number } {
  const windowMs = 60_000;
  const existing = rateBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= limitPerMin) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}
