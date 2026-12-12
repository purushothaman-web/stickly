# API Reference

All endpoints are served from `/api/*` on the same origin as the frontend (`client/`), using Web Standard `Request` / `Response` handlers in Vercel Functions (`api/`).

## Endpoints

### `GET /api/health`
Uptime check.

**Response (`200 OK`):**
```json
{ "ok": true }
```

---

### `GET /api/resolve`
Resolves an X (`x.com` or `twitter.com`) status URL to normalized media items.

**Query Parameters:**
| Name | Required | Description |
|---|---|---|
| `url` | Yes | Full post URL matching `/<user>/status/<id>` |

**Response (`200 OK`):**
`Cache-Control: public, max-age=60, s-maxage=300`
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
      "mediaUrl": "/api/media?u=...&exp=...&sig=...",
      "thumbUrl": "/api/media?u=...&exp=...&sig=..."
    }
  ]
}
```
- `type` is `"photo"`, `"gif"`, or `"video"`.
- `durationSec` is omitted for `"photo"`.
- Mirror order: `MIRROR_PRIMARY` (`api.fxtwitter.com`, 6s timeout) → `MIRROR_FALLBACK` (`api.vxtwitter.com`, 6s timeout).

---

### `GET /api/media`
Allow-listed streaming proxy for X media assets so the browser canvas is not tainted by CORS.

**Query Parameters:**
| Name | Required | Description |
|---|---|---|
| `u` | Yes | URL-encoded upstream `https://` media URL |
| `exp` | When `SIGNING_SECRET` is set | Unix expiration timestamp (seconds) |
| `sig` | When `SIGNING_SECRET` is set | HMAC-SHA256 hex signature over `${u}\|${exp}` |

**Security Controls (`api/_lib/lib/security.ts`, `api/_lib/handlers/media.ts`):**
- **HTTPS & Host Allow-List:** Requires `https:`, rejects IPv4/IPv6 literals, `localhost`, non-443 ports, and userinfo (`user@host`). Hostname must match `ALLOWED_MEDIA_HOSTS` (default: `pbs.twimg.com,video.twimg.com`).
- **Redirect Re-validation:** Uses `redirect: 'manual'` and validates every `Location` hop against the allow-list (max 3 hops).
- **Content-Type:** Allows only `image/*` and `video/*` (returns `415 UNSUPPORTED_MEDIA` otherwise).
- **Size Cap:** Rejects `Content-Length > MAX_MEDIA_BYTES` (default 50 MB) with `413 TOO_LARGE`, and aborts mid-stream if streamed bytes exceed `MAX_MEDIA_BYTES`.
- **Timeout:** 20 seconds total.
- **Caching:** `Cache-Control: private, max-age=300`.

---

## Error Format & Codes

All errors return JSON:
```json
{
  "error": {
    "code": "NO_MEDIA",
    "message": "This post has no photo, GIF or video."
  }
}
```

| HTTP | Code | Cause |
|---|---|---|
| `400` | `BAD_LINK` | Invalid X post URL, invalid/expired media signature, or disallowed media host |
| `404` | `POST_NOT_FOUND` | Deleted, private, or non-existent post |
| `413` | `TOO_LARGE` | Upstream media exceeds `MAX_MEDIA_BYTES` |
| `415` | `UNSUPPORTED_MEDIA` | Upstream response is not `image/*` or `video/*` |
| `422` | `NO_MEDIA` | Post has no photo, GIF, or video |
| `429` | `RATE_LIMITED` | Per-IP rate limit exceeded (includes `Retry-After` header) |
| `502` | `UPSTREAM_FAILED` | All mirrors or upstream media fetch failed |
| `500` | `INTERNAL` | Unexpected server error |
