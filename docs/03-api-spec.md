# 03. API Specification

Base path: `/api`. All responses are JSON except `/api/media`. All endpoints are same-origin with the web app (no CORS needed). If you later split domains, add explicit CORS for your web origin only.

## 1. GET /api/resolve

Resolve an X post link to its media.

**Query**
| Param | Type | Notes |
|---|---|---|
| `url` | string | Full post link, `x.com` or `twitter.com`, path `/<user>/status/<id>` |

**200 OK**
```json
{
  "post": { "id": "1234567890", "author": "name" },
  "media": [
    {
      "index": 1,
      "type": "gif",
      "width": 480,
      "height": 270,
      "durationSec": 4.2,
      "mediaUrl": "/api/media?u=<signed-or-encoded-url>",
      "thumbUrl": "/api/media?u=<...>"
    }
  ]
}
```
`type` is one of `photo`, `gif`, `video`. `durationSec` is omitted for photos.

**Errors** (see section 4)

## 2. GET /api/media

Allow-listed proxy that streams one media file so the browser can read it without CORS errors.

**Query**
| Param | Type | Notes |
|---|---|---|
| `u` | string | The upstream media URL, URL-encoded. Must be on an allowed host. |

**Behaviour**
- Only `https`.
- Host must be in `ALLOWED_MEDIA_HOSTS` (for example `pbs.twimg.com`, `video.twimg.com`). Re-check after any redirect.
- Reject if `Content-Length` exceeds `MAX_MEDIA_BYTES` (suggested 50 MB), and abort streaming if the byte count exceeds it.
- Only pass through `image/*` and `video/*` content types.
- Timeout 20 s.
- Response headers: upstream `Content-Type`, `Cache-Control: private, max-age=300`.

**Errors:** same JSON error shape, with the status codes below.

## 3. GET /api/health
Returns `{ "ok": true }`. Used by uptime checks.

## 4. Error format and codes
```json
{ "error": { "code": "NO_MEDIA", "message": "This post has no image, GIF or video." } }
```
| HTTP | code | Meaning | UI behaviour |
|---|---|---|---|
| 400 | `BAD_LINK` | Not an X status link | Inline error under input |
| 404 | `POST_NOT_FOUND` | Deleted, private or invalid id | Explain, ask for another link |
| 422 | `NO_MEDIA` | Post has no photo, gif or video | Explain |
| 413 | `TOO_LARGE` | Media over cap | Suggest a shorter clip |
| 415 | `UNSUPPORTED_MEDIA` | Not image or video | Explain |
| 429 | `RATE_LIMITED` | Too many requests | Show retry time (`Retry-After`) |
| 502 | `UPSTREAM_FAILED` | Mirror or media host failed on all fallbacks | Offer retry and manual upload |
| 500 | `INTERNAL` | Unexpected | Generic retry message |

## 5. Mirror API mapping

Primary: fxtwitter. `GET https://api.fxtwitter.com/<user>/status/<id>`.
Expected shape (**VERIFY against live responses before coding**): `tweet.media.all[]` with `type` (`photo`, `video`, `gif`), `url`, `width`, `height`, and `duration` for video.

Fallback: vxtwitter. `GET https://api.vxtwitter.com/<user>/status/<id>`.
Expected shape (**VERIFY**): `media_extended[]` with `type` (`image`, `video`, `gif`), `url`, `size`.

Normalise both into the `media[]` shape above inside `mirrors/*.ts`, so the rest of the backend never sees mirror-specific fields. Both are unofficial third-party services and can change or disappear without notice.

## 6. Rate limits
Suggested defaults: 30 `resolve` calls and 20 `media` calls per IP per minute. Use the platform feature (Cloudflare rate limiting rules, or a KV counter).

## 7. Caching
- Cache successful `resolve` results by post id for 5 minutes in edge cache.
- Do not cache errors for longer than 30 seconds.
- Do not cache media bodies on the server beyond normal edge caching.

## 8. Contract tests
Write tests with recorded mirror fixtures for: single photo, multi-photo, gif, video, text-only post, deleted post, private account.
