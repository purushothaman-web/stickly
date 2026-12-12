# ADR-003: Dual X Mirror Fallback & HMAC-Signed Media Proxy

## Status
Accepted

## Date
2026-12-12

## Context
Browsers cannot fetch X post metadata or `pbs.twimg.com` / `video.twimg.com` media directly due to lack of an official free public API and CORS restrictions on `<canvas>` / `fetch`. Proxying arbitrary URLs from a serverless function also introduces SSRF and open-proxy abuse risks.

## Decision
1. **Use unofficial X mirrors with automatic fallback:** Primary `api.fxtwitter.com` (6s timeout), falling back to `api.vxtwitter.com` (6s timeout), normalized into a single `ResolveResponse` shape inside `api/_lib/mirrors/`.
2. **Harden `/api/media` as an allow-listed, HMAC-signed streaming proxy:**
   - Enforce `https:` only, reject IPs/localhost/userinfo/non-443 ports, allow only `ALLOWED_MEDIA_HOSTS`, and re-validate redirects manually (max 3 hops).
   - Sign proxied URLs with HMAC-SHA256 (`u`, `exp`, `sig`) when `SIGNING_SECRET` is configured.
   - Stream responses with a byte-counting `ReadableStream` that aborts if `MAX_MEDIA_BYTES` (50 MB) is exceeded.

## Alternatives Considered

### First-party headless scraping of `x.com`
- **Pros:** No dependency on third-party mirrors.
- **Cons:** Fragile DOM changes, heavy headless browser runtime, cannot run cleanly in lightweight serverless functions.
- **Rejected.**

### Unsigned open media proxy
- **Pros:** Simpler URLs without `SIGNING_SECRET`.
- **Cons:** Allows anyone to use the deployment's bandwidth to proxy arbitrary `twimg.com` assets.
- **Rejected for production:** Signing is optional in local dev (when `SIGNING_SECRET` is unset) and recommended in production.

## Consequences
- Mirror APIs are unofficial and can rate-limit or change schemas (observed during development: `vxtwitter` may present Cloudflare challenges to non-browser User-Agents). The normalizer layer isolates mirror-specific fields from the rest of the app.
- Production deployments should set `SIGNING_SECRET` in Vercel Environment Variables.
