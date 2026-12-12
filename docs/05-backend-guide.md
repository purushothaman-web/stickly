# 05. Backend Guide

Target: Cloudflare Workers (TypeScript). The same logic ports to Vercel or Netlify functions with small changes.

## 1. Responsibilities
1. Validate and parse the X link.
2. Get media info from a mirror API, with a fallback.
3. Normalise into one response shape.
4. Proxy media bytes through an allow-list.
5. Rate limit and protect itself.

It stores no media, no user data, and no link history.

## 2. Request handling: `/api/resolve`
```
parse url  -> 400 BAD_LINK if no match
cache hit? -> return cached
try mirror A (timeout 6 s)
  fail -> try mirror B (timeout 6 s)
    fail -> 502 UPSTREAM_FAILED
normalise media[]
  none -> 422 NO_MEDIA
  post missing -> 404 POST_NOT_FOUND
build proxied URLs
cache 5 min, return 200
```
Link parsing (server side, never trust the client):
```ts
const RE = /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{1,25})(?:[/?#].*)?$/;
```
Only the extracted `user` and `id` are used to build the mirror URL. Never forward the raw user string.

## 3. Request handling: `/api/media` (the risky one)
This endpoint fetches arbitrary URLs on behalf of users, so it can be abused (SSRF, open proxy, bandwidth theft). Required controls:

1. **Host allow-list.** Parse the URL, require `https:`, require hostname in `ALLOWED_MEDIA_HOSTS` (exact match or `.twimg.com` suffix match, **VERIFY the real hostnames in mirror responses**). Reject IPs, `localhost`, ports other than 443, and credentials in the URL.
2. **Redirects.** Use `redirect: 'manual'`, re-validate each hop against the allow-list, max 3 hops.
3. **Size cap.** Reject on `Content-Length` over `MAX_MEDIA_BYTES`. Also count streamed bytes and abort past the limit.
4. **Content type.** Only `image/*` and `video/*`.
5. **Timeout.** 20 s total.
6. **No cookies or auth headers** forwarded in either direction.
7. **Optional signing.** Have `/api/resolve` sign each proxied URL with an HMAC (`u` + expiry + `sig`), and have `/api/media` verify it. This stops people using your proxy for arbitrary allow-listed URLs. Recommended once traffic grows.
8. **Rate limit** per IP, stricter than resolve.

Stream the response (`return new Response(upstream.body, { headers })`) rather than buffering.

## 4. Mirror adapters
Each adapter exports `fetchPost(user, id): Promise<NormalizedPost>`.
```ts
type NormalizedPost = {
  id: string; author: string;
  media: { type: 'photo'|'gif'|'video'; url: string; width?: number; height?: number; durationSec?: number }[];
};
```
- Set a custom `User-Agent` and a short timeout.
- Treat non-200 and malformed JSON as failure and move to the next mirror.
- Keep recorded fixtures in `test/fixtures/` for each case in doc 03 section 8.
- Log which mirror succeeded (counts only) so you can see when one degrades.

If both mirrors fail often, the next step is a first-party fetch of the public post page with a headless parser. That is more fragile and may conflict with X terms (see doc 10), so treat it as a last resort.

## 5. Rate limiting
Use Cloudflare rate limiting rules (or a Durable Object / KV counter keyed by IP). Return `429` with `Retry-After`. Keep limits in env vars so you can tune without a deploy.

## 6. Security headers (static site and API)
- `Strict-Transport-Security`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: no-referrer`
- `Content-Security-Policy` allowing your own origin, Google Fonts if used, and `blob:`/`data:` for image previews; add `worker-src blob:` for ffmpeg.
- Do not enable COOP/COEP unless you use the multi-thread ffmpeg core (see doc 02, section 7).

## 7. Logging and privacy
- Log: timestamp, endpoint, status code, mirror used, latency.
- Do not log: full links, media URLs, IP addresses (or hash them with a daily salt if abuse tracking needs them).
- Retention: 7 days.

## 8. Config
| Variable | Example | Purpose |
|---|---|---|
| `MIRROR_PRIMARY` | `https://api.fxtwitter.com` | First lookup |
| `MIRROR_FALLBACK` | `https://api.vxtwitter.com` | Second lookup |
| `ALLOWED_MEDIA_HOSTS` | `pbs.twimg.com,video.twimg.com` | Proxy allow-list |
| `MAX_MEDIA_BYTES` | `52428800` | 50 MB cap |
| `RATE_LIMIT_RESOLVE_PER_MIN` | `30` | Per IP |
| `RATE_LIMIT_MEDIA_PER_MIN` | `20` | Per IP |
| `SIGNING_SECRET` | (secret) | HMAC for proxied URLs |

## 9. Testing
- Unit: link parser (valid, trailing params, mobile host, wrong host, huge id), allow-list (IP hosts, userinfo tricks like `https://pbs.twimg.com@evil.com`, redirect to disallowed host).
- Integration: mock `fetch` for mirrors; test fallback ordering and timeouts.
- Load: confirm the size cap aborts mid-stream.

## 10. Deployment
1. `wrangler.toml` with routes for `/api/*`.
2. Deploy web to Cloudflare Pages and the Worker on the same domain, so no CORS is needed.
3. Set secrets with `wrangler secret put`.
4. Add uptime monitoring on `/api/health` and an alert if resolve success drops under a threshold.
