# Changelog

All notable changes to Stickly are documented in this file.

## [0.1.0] - 2026-12-12

### Added
- **Project setup:** `pnpm` workspace (`api/` and `client/`), strict TypeScript config, and Vercel deployment configuration (`vercel.json`, `.env.example`).
- **Share test page:** Standalone `/share-test/` page (`client/public/share-test/index.html`) for verifying `canvas.toBlob('image/webp')`, `navigator.canShare({ files })`, and `navigator.share({ files })` on real devices.
- **Backend API (`api/`):**
  - `GET /api/health` uptime check.
  - `GET /api/resolve` with `fxtwitter` primary + `vxtwitter` fallback, 5-minute edge cache headers, and structured error codes.
  - `GET /api/media` streaming proxy with HTTPS host allow-list, manual redirect re-validation, HMAC-SHA256 URL signing, `image/*`/`video/*` check, 20s timeout, and mid-stream `MAX_MEDIA_BYTES` abort.
  - Vitest suite (`api/_test/api.test.ts`, 12 tests).
- **Frontend (`client/`):**
  - Neo-brutalist UI matching light/dark themes and `prefers-reduced-motion`.
  - State machine reducer (`client/src/app/state.ts`) across Home, Picker, Editor, Fallback, Done, and Legal modal screens.
  - 512×512 canvas crop/pan/zoom editor with 1-line outline text overlay and 10s trim slider.
  - Static WebP exporter (100 KB quality ladder + `@jsquash/webp` fallback) and lazy-loaded `ffmpeg.wasm` animated WebP exporter (500 KB ladder).
  - Vitest unit tests (`client/test/web.test.ts`, 9 tests) and Playwright E2E spec (`client/e2e/stickly.spec.ts`).
