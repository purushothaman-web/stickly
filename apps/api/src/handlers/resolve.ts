import type { MediaItem, ResolveResponse } from '@stickly/shared';
import { jsonError } from '../lib/errors.js';
import { buildSignedMediaPath, checkRateLimit, getClientIp } from '../lib/security.js';
import { parsePostUrl } from '../lib/url-parser.js';
import {
  MirrorNotFoundError,
  resolveFromMirrors,
  type MirrorAdapter,
} from '../mirrors/index.js';

export interface ResolveDeps {
  adapters?: MirrorAdapter[];
  signingSecret?: string;
  rateLimitPerMin?: number;
}

export async function handleResolve(request: Request, deps: ResolveDeps = {}): Promise<Response> {
  if (request.method !== 'GET') {
    return jsonError(405, 'BAD_LINK', 'Method not allowed.');
  }

  const limit = deps.rateLimitPerMin ?? Number(process.env.RATE_LIMIT_RESOLVE_PER_MIN || 30);
  const ip = getClientIp(request);
  const rl = checkRateLimit(`resolve:${ip}`, limit);
  if (!rl.allowed) {
    return jsonError(429, 'RATE_LIMITED', 'Too many requests. Try again in a minute.', {
      'Retry-After': String(rl.retryAfterSec),
    });
  }

  const reqUrl = new URL(request.url);
  const rawPostUrl = reqUrl.searchParams.get('url') ?? '';
  const parsed = parsePostUrl(rawPostUrl);
  if (!parsed) {
    return jsonError(400, 'BAD_LINK', 'That is not an X post link. Paste a link like x.com/name/status/123.');
  }

  try {
    const { post } = await resolveFromMirrors(parsed.user, parsed.id, deps.adapters);

    if (post.media.length === 0) {
      return jsonError(422, 'NO_MEDIA', 'This post has no photo, GIF or video.');
    }

    const secret = deps.signingSecret ?? process.env.SIGNING_SECRET;
    const media: MediaItem[] = await Promise.all(
      post.media.map(async (item, idx) => {
        const mediaUrl = await buildSignedMediaPath(item.url, secret);
        const thumbUrl = await buildSignedMediaPath(item.thumbUrl, secret);
        const out: MediaItem = {
          index: idx + 1,
          type: item.type,
          width: item.width,
          height: item.height,
          mediaUrl,
          thumbUrl,
        };
        if (item.durationSec !== undefined) {
          out.durationSec = item.durationSec;
        }
        return out;
      }),
    );

    const payload: ResolveResponse = {
      post: { id: post.id, author: post.author },
      media,
    };

    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=60, s-maxage=300',
      },
    });
  } catch (err) {
    if (err instanceof MirrorNotFoundError) {
      return jsonError(404, 'POST_NOT_FOUND', 'We could not open that post. It may be deleted or private.');
    }
    return jsonError(502, 'UPSTREAM_FAILED', 'We could not reach X right now.');
  }
}
