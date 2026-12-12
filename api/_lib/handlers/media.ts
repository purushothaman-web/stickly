import { jsonError } from '../lib/errors.js';
import {
  checkRateLimit,
  fetchWithAllowlistRedirects,
  getClientIp,
  isAllowedMediaUrl,
  parseAllowedHosts,
  verifySignedMediaParams,
} from '../lib/security.js';

export interface MediaDeps {
  signingSecret?: string;
  allowedHosts?: string[];
  maxBytes?: number;
  rateLimitPerMin?: number;
  timeoutMs?: number;
}

function createSizeLimitedStream(
  upstreamBody: ReadableStream<Uint8Array>,
  maxBytes: number,
  onLimitExceeded: () => void,
): ReadableStream<Uint8Array> {
  const reader = upstreamBody.getReader();
  let total = 0;

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        controller.close();
        return;
      }
      total += value.byteLength;
      if (total > maxBytes) {
        onLimitExceeded();
        await reader.cancel('MAX_MEDIA_BYTES exceeded');
        controller.error(new Error('MAX_MEDIA_BYTES exceeded'));
        return;
      }
      controller.enqueue(value);
    },
    async cancel(reason) {
      await reader.cancel(reason);
    },
  });
}

export async function handleMedia(request: Request, deps: MediaDeps = {}): Promise<Response> {
  if (request.method !== 'GET') {
    return jsonError(405, 'BAD_LINK', 'Method not allowed.');
  }

  const limit = deps.rateLimitPerMin ?? Number(process.env.RATE_LIMIT_MEDIA_PER_MIN || 20);
  const ip = getClientIp(request);
  const rl = checkRateLimit(`media:${ip}`, limit);
  if (!rl.allowed) {
    return jsonError(429, 'RATE_LIMITED', 'Too many requests. Try again in a minute.', {
      'Retry-After': String(rl.retryAfterSec),
    });
  }

  const reqUrl = new URL(request.url);
  const secret = deps.signingSecret ?? process.env.SIGNING_SECRET;
  const verified = await verifySignedMediaParams(reqUrl.searchParams, secret);
  if (!verified.ok) {
    return jsonError(400, 'BAD_LINK', 'Invalid or expired media link.');
  }

  const allowedHosts = deps.allowedHosts ?? parseAllowedHosts(process.env.ALLOWED_MEDIA_HOSTS);
  const targetUrl = isAllowedMediaUrl(verified.url, allowedHosts);
  if (!targetUrl) {
    return jsonError(400, 'BAD_LINK', 'Media host is not allowed.');
  }

  const maxBytes = deps.maxBytes ?? Number(process.env.MAX_MEDIA_BYTES || 52_428_800);
  const timeoutMs = deps.timeoutMs ?? 20_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const upstream = await fetchWithAllowlistRedirects(targetUrl, allowedHosts, controller.signal);
    if (!upstream.ok || !upstream.body) {
      return jsonError(502, 'UPSTREAM_FAILED', 'Could not fetch media from upstream.');
    }

    const contentType = upstream.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() || '';
    if (!contentType.startsWith('image/') && !contentType.startsWith('video/')) {
      return jsonError(415, 'UNSUPPORTED_MEDIA', 'Unsupported media type.');
    }

    const contentLengthHeader = upstream.headers.get('content-length');
    if (contentLengthHeader) {
      const declaredBytes = Number(contentLengthHeader);
      if (Number.isFinite(declaredBytes) && declaredBytes > maxBytes) {
        await upstream.body.cancel();
        return jsonError(413, 'TOO_LARGE', 'That file is too big to convert here.');
      }
    }

    const limitedStream = createSizeLimitedStream(upstream.body, maxBytes, () => controller.abort());

    const headers = new Headers({
      'Content-Type': contentType,
      'Cache-Control': 'private, max-age=300',
    });
    if (contentLengthHeader) {
      headers.set('Content-Length', contentLengthHeader);
    }

    return new Response(limitedStream, { status: 200, headers });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('REDIRECT_')) {
      return jsonError(400, 'BAD_LINK', 'Media redirect host is not allowed.');
    }
    return jsonError(502, 'UPSTREAM_FAILED', 'Could not fetch media from upstream.');
  } finally {
    clearTimeout(timer);
  }
}
