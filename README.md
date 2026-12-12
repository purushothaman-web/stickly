# Stickly

Stickly is a mobile-first web app that turns an X (`x.com` or `twitter.com`) post link into a WhatsApp-compliant `512×512` WebP sticker directly in the browser and sends it via the device's Web Share sheet (`navigator.share({ files })`).

No accounts, no database, and no server-side media storage.

## Quick Start

1. **Install dependencies:**
   ```bash
   pnpm install
   ```
2. **Configure environment (optional for local dev):**
   ```bash
   cp .env.example .env
   ```
   See [Environment Variables](#environment-variables) below. When `SIGNING_SECRET` is unset locally, `/api/media` skips HMAC signature checks while still enforcing the host allow-list.
3. **Run the frontend dev server:**
   ```bash
   pnpm dev:client
   ```
   *(To run both the Vite frontend and `/api/*` Vercel Functions together locally, use `npx vercel dev`.)*

## Commands

| Command | Description |
|---|---|
| `pnpm dev:client` | Start the Vite dev server (`http://localhost:5173`) |
| `pnpm typecheck` | Run strict TypeScript checks across `api` and `client` |
| `pnpm test` | Run Vitest unit and integration tests in `api` and `client` |
| `pnpm build` | Build the production `client/dist` bundle and typecheck `api` |
| `pnpm --filter @stickly/client test:e2e` | Run Playwright E2E tests against mocked `/api/*` routes |

## Project Structure

```text
stickly/
├── api/                    # Vercel Serverless Functions + backend logic
│   ├── health.ts           # GET /api/health
│   ├── resolve.ts          # GET /api/resolve
│   ├── media.ts            # GET /api/media
│   ├── _lib/               # Backend handlers, mirrors, security, types (ignored as endpoints by Vercel)
│   └── _test/              # Vitest suite & recorded mirror fixtures
├── client/                 # Vite + React + TypeScript frontend
│   ├── public/share-test/  # Standalone Web Share & Safari WebP diagnostic page (/share-test/)
│   ├── src/
│   │   ├── app/            # App shell and reducer state machine
│   │   ├── screens/        # Home, Picker, Editor, Fallback, Done, LegalModal
│   │   ├── features/       # resolve client, canvas crop, static & animated exporters, Web Share
│   │   ├── lib/            # API error message mapping
│   │   ├── styles/         # Design tokens & neo-brutalist styles
│   │   └── types/          # Client API types & URL parser
│   ├── test/               # Vitest unit tests
│   └── e2e/                # Playwright E2E specs
├── docs/                   # Architecture, API spec, and ADRs
├── vercel.json             # Build, security headers, and routing config
└── .env.example            # Backend environment variable template
```

## Architecture & Decisions

- [Architecture Overview](docs/architecture.md) — Data flow, sticker limits, client-side conversion pipeline, and verification status.
- [API Reference](docs/api.md) — Endpoints, error codes, mirror normalization, and proxy security controls.
- Architecture Decision Records:
  - [ADR-001: Browser-Side Conversion & Single-Thread ffmpeg.wasm](docs/decisions/ADR-001-browser-conversion-and-single-thread-ffmpeg.md)
  - [ADR-002: Vercel Single-Project `api/` + `client/` Layout](docs/decisions/ADR-002-vercel-two-folder-layout.md)
  - [ADR-003: Dual X Mirror Fallback & HMAC-Signed Media Proxy](docs/decisions/ADR-003-dual-mirror-fallback-and-signed-proxy.md)

## Environment Variables

| Variable | Default | Purpose |
|---|---|---|
| `MIRROR_PRIMARY` | `https://api.fxtwitter.com` | Primary X post resolver |
| `MIRROR_FALLBACK` | `https://api.vxtwitter.com` | Fallback X post resolver |
| `ALLOWED_MEDIA_HOSTS` | `pbs.twimg.com,video.twimg.com` | Comma-separated HTTPS host allow-list for `/api/media` |
| `MAX_MEDIA_BYTES` | `52428800` (50 MB) | Maximum streamed media size |
| `RATE_LIMIT_RESOLVE_PER_MIN` | `30` | Per-IP per-minute limit for `/api/resolve` |
| `RATE_LIMIT_MEDIA_PER_MIN` | `20` | Per-IP per-minute limit for `/api/media` |
| `SIGNING_SECRET` | *(unset)* | HMAC-SHA256 secret for signing `/api/media` URLs |

## Deployment (Vercel)

- **Production:** https://stickly-tawny.vercel.app
- **Share Test:** https://stickly-tawny.vercel.app/share-test/
- **Repository:** https://github.com/purushothaman-web/stickly

Configured for single-project deployment via [vercel.json](vercel.json):
1. Import the repository in Vercel (or run `npx vercel --prod`).
2. Set `SIGNING_SECRET` in Vercel Project Settings → Environment Variables.
3. After deploying, test `/share-test/` on target Android and iOS devices to verify Web Share sticker delivery and Safari WebP behavior.
