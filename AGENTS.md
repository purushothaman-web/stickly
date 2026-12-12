# Stickly — Agent & Contributor Guide

## Repository Conventions
- **Two-workspace layout:** `api/` (Vercel Serverless Functions + backend logic) and `client/` (Vite + React + TypeScript). There is no `apps/` or `packages/` directory.
- **Vercel `_` prefix rule:** Inside `api/`, only top-level `.ts` files (`health.ts`, `resolve.ts`, `media.ts`) are deployed as HTTP endpoints. All internal modules and tests **must** live under underscore-prefixed directories (`api/_lib/`, `api/_test/`).
- **TypeScript strictness:** Both workspaces extend `tsconfig.base.json` (`strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`). Optional properties that may be assigned `undefined` explicitly require `| undefined` in their type.
- **No Python:** All runtime code and tooling in the app is TypeScript/JavaScript.

## Known Gotchas
1. **Web Share transient activation:** `navigator.share({ files })` requires transient user activation. Always build the WebP `File` *before* the user taps **Send on WhatsApp** (the editor uses a two-step `Build sticker` → `Send on WhatsApp` flow so the share call runs synchronously on tap).
2. **Safari `canvas.toBlob('image/webp')`:** Browsers that do not support WebP canvas encoding silently return `image/png`. `client/src/features/export/static.ts` always checks `blob.type === 'image/webp'` and falls back to `@jsquash/webp`.
3. **Single-thread `@ffmpeg/core`:** `client/src/features/export/ffmpeg-loader.ts` intentionally loads single-thread `@ffmpeg/core@0.12.6` so `SharedArrayBuffer` / COOP / COEP headers are not needed (which would otherwise block Google Fonts). Do not switch to `@ffmpeg/core-mt` without updating `vercel.json` headers and testing third-party font loading.
4. **Vite `optimizeDeps.exclude`:** `@ffmpeg/ffmpeg` and `@ffmpeg/util` must remain excluded in `client/vite.config.ts` so Vite does not break worker bundling.
5. **Security headers:** `vercel.json` sets a strict `Content-Security-Policy` allowing `blob:` workers/images and `https://unpkg.com` for lazy-loaded ffmpeg core assets.

## Verification Checklist
Before committing changes:
```bash
pnpm typecheck
pnpm test
pnpm build
```
