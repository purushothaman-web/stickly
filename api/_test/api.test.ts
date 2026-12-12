import { describe, expect, it, vi } from 'vitest';
import type { ApiErrorResponse, ResolveResponse } from '../_lib/types.js';
import {
  buildSignedMediaPath,
  handleMedia,
  handleResolve,
  isAllowedMediaUrl,
  MirrorNotFoundError,
  MirrorUpstreamError,
  normalizeFxTwitter,
  normalizeVxTwitter,
  parsePostUrl,
  verifySignedMediaParams,
  type MirrorAdapter,
} from '../_lib/index.js';
import {
  fxGifAndVideo,
  fxMultiPhoto,
  fxNotFound,
  fxSinglePhoto,
  fxTextOnly,
  vxVideo,
} from './fixtures/mirrors.js';

describe('parsePostUrl', () => {
  it('accepts x.com and twitter.com status links', () => {
    expect(parsePostUrl('https://x.com/jack/status/20')).toEqual({ user: 'jack', id: '20' });
    expect(parsePostUrl('https://mobile.twitter.com/user_1/status/1234567890123456789?s=20')).toEqual({
      user: 'user_1',
      id: '1234567890123456789',
    });
  });

  it('rejects non-X links and malformed paths', () => {
    expect(parsePostUrl('https://instagram.com/p/abc')).toBeNull();
    expect(parsePostUrl('https://x.com/jack')).toBeNull();
    expect(parsePostUrl('not a url')).toBeNull();
  });
});

describe('isAllowedMediaUrl', () => {
  const hosts = ['pbs.twimg.com', 'video.twimg.com'];

  it('allows exact allowed HTTPS hosts', () => {
    expect(isAllowedMediaUrl('https://pbs.twimg.com/media/a.jpg', hosts)?.hostname).toBe('pbs.twimg.com');
    expect(isAllowedMediaUrl('https://video.twimg.com/vid/a.mp4', hosts)?.hostname).toBe('video.twimg.com');
  });

  it('rejects SSRF tricks (http, IP, localhost, userinfo, non-443 port, evil host)', () => {
    expect(isAllowedMediaUrl('http://pbs.twimg.com/media/a.jpg', hosts)).toBeNull();
    expect(isAllowedMediaUrl('https://127.0.0.1/a.jpg', hosts)).toBeNull();
    expect(isAllowedMediaUrl('https://localhost/a.jpg', hosts)).toBeNull();
    expect(isAllowedMediaUrl('https://pbs.twimg.com@evil.com/a.jpg', hosts)).toBeNull();
    expect(isAllowedMediaUrl('https://pbs.twimg.com:8443/a.jpg', hosts)).toBeNull();
    expect(isAllowedMediaUrl('https://evil.com/a.jpg', hosts)).toBeNull();
  });
});

describe('HMAC media signing', () => {
  it('verifies valid signed URLs and rejects tampered/expired ones', async () => {
    const secret = 'test-secret-123';
    const path = await buildSignedMediaPath('https://pbs.twimg.com/media/a.jpg', secret, 60);
    const params = new URLSearchParams(path.split('?')[1]);

    const ok = await verifySignedMediaParams(params, secret);
    expect(ok).toEqual({ ok: true, url: 'https://pbs.twimg.com/media/a.jpg' });

    const tampered = new URLSearchParams(params);
    tampered.set('u', 'https://pbs.twimg.com/media/evil.jpg');
    expect(await verifySignedMediaParams(tampered, secret)).toEqual({
      ok: false,
      reason: 'INVALID_SIGNATURE',
    });

    const expired = new URLSearchParams(params);
    expired.set('exp', '1');
    expect(await verifySignedMediaParams(expired, secret)).toEqual({
      ok: false,
      reason: 'EXPIRED_SIGNATURE',
    });
  });
});

describe('mirror normalizers', () => {
  it('normalizes fxtwitter single, multi, gif, text-only, and 404', () => {
    expect(normalizeFxTwitter(fxSinglePhoto, 'a', '1').media).toHaveLength(1);
    expect(normalizeFxTwitter(fxMultiPhoto, 'b', '2').media).toHaveLength(2);
    expect(normalizeFxTwitter(fxGifAndVideo, 'c', '3').media[0]).toMatchObject({
      type: 'gif',
      durationSec: 3.5,
    });
    expect(normalizeFxTwitter(fxTextOnly, 'jack', '20').media).toEqual([]);
    expect(() => normalizeFxTwitter(fxNotFound, 'x', '9')).toThrow(MirrorNotFoundError);
  });

  it('normalizes vxtwitter video with duration_millis', () => {
    const res = normalizeVxTwitter(vxVideo, 'dave', '1004');
    expect(res.media[0]).toMatchObject({
      type: 'video',
      durationSec: 6.2,
      width: 720,
      height: 720,
    });
  });
});

describe('handleResolve', () => {
  it('returns 400 BAD_LINK for invalid url', async () => {
    const res = await handleResolve(new Request('https://app.test/api/resolve?url=https://google.com'));
    expect(res.status).toBe(400);
    const body = (await res.json()) as ApiErrorResponse;
    expect(body.error.code).toBe('BAD_LINK');
  });

  it('falls back to second mirror and signs media URLs', async () => {
    const failingPrimary: MirrorAdapter = {
      name: 'primary',
      async fetchPost() {
        throw new MirrorUpstreamError('down');
      },
    };
    const workingFallback: MirrorAdapter = {
      name: 'fallback',
      async fetchPost() {
        return normalizeVxTwitter(vxVideo, 'dave', '1004');
      },
    };

    const res = await handleResolve(
      new Request('https://app.test/api/resolve?url=https://x.com/dave/status/1004'),
      { adapters: [failingPrimary, workingFallback], signingSecret: 'sec' },
    );

    expect(res.status).toBe(200);
    const body = (await res.json()) as ResolveResponse;
    expect(body.post).toEqual({ id: '1004', author: 'dave' });
    expect(body.media[0]?.mediaUrl).toContain('/api/media?u=');
    expect(body.media[0]?.mediaUrl).toContain('&sig=');
  });

  it('returns 422 NO_MEDIA for text-only posts', async () => {
    const adapter: MirrorAdapter = {
      name: 'mock',
      async fetchPost() {
        return normalizeFxTwitter(fxTextOnly, 'jack', '20');
      },
    };
    const res = await handleResolve(
      new Request('https://app.test/api/resolve?url=https://x.com/jack/status/20'),
      { adapters: [adapter] },
    );
    expect(res.status).toBe(422);
    expect(((await res.json()) as ApiErrorResponse).error.code).toBe('NO_MEDIA');
  });

  it('returns 404 POST_NOT_FOUND when mirror reports missing/private post', async () => {
    const adapter: MirrorAdapter = {
      name: 'mock',
      async fetchPost() {
        throw new MirrorNotFoundError();
      },
    };
    const res = await handleResolve(
      new Request('https://app.test/api/resolve?url=https://x.com/jack/status/999'),
      { adapters: [adapter] },
    );
    expect(res.status).toBe(404);
    expect(((await res.json()) as ApiErrorResponse).error.code).toBe('POST_NOT_FOUND');
  });
});

describe('handleMedia', () => {
  it('enforces maxBytes mid-stream and allows valid image streams', async () => {
    const originalFetch = globalThis.fetch;
    try {
      const secret = 'sec';
      const path = await buildSignedMediaPath('https://pbs.twimg.com/media/test.jpg', secret);

      // Mock upstream returning 2 chunks of 6 bytes (12 bytes total)
      globalThis.fetch = vi.fn(async () => {
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new Uint8Array([1, 2, 3, 4, 5, 6]));
            controller.enqueue(new Uint8Array([7, 8, 9, 10, 11, 12]));
            controller.close();
          },
        });
        return new Response(stream, {
          status: 200,
          headers: { 'Content-Type': 'image/jpeg' },
        });
      }) as typeof fetch;

      // Under limit -> succeeds
      const okRes = await handleMedia(new Request(`https://app.test${path}`), {
        signingSecret: secret,
        maxBytes: 20,
      });
      expect(okRes.status).toBe(200);
      expect((await okRes.arrayBuffer()).byteLength).toBe(12);

      // Over limit mid-stream -> stream errors
      const tooBigRes = await handleMedia(new Request(`https://app.test${path}`), {
        signingSecret: secret,
        maxBytes: 8,
      });
      await expect(tooBigRes.arrayBuffer()).rejects.toThrow();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
