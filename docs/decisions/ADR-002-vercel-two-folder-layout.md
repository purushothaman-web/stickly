# ADR-002: Vercel Single-Project `api/` + `client/` Layout

## Status
Accepted

## Date
2026-12-12

## Context
The app needs static hosting for the Vite + React frontend and serverless endpoints for `/api/resolve`, `/api/media`, and `/api/health` on the same origin over HTTPS (required by the Web Share API).

## Decision
Deploy as a **single Vercel project** with a two-folder `pnpm` workspace:
- `client/` — Vite + React + TypeScript SPA (`client/dist` output).
- `api/` — Vercel Serverless Functions (`health.ts`, `resolve.ts`, `media.ts`) with internal modules in `api/_lib/` and tests in `api/_test/`.

## Alternatives Considered

### Cloudflare Pages + Cloudflare Worker
- **Pros:** Generous streaming limits on Workers, built-in edge rate limiting.
- **Cons:** Requires managing two deployment targets or Wrangler routing config separately from a single Vercel dashboard flow.
- **Rejected for now:** Vercel gives instant HTTPS preview URLs and single-repo deployment out of the box.

### Multi-package monorepo (`apps/web`, `apps/api`, `packages/shared`)
- **Pros:** Strict separation for large teams.
- **Cons:** Extra boilerplate (`apps/`, `packages/shared`) for a small personal project with only ~45 lines of shared types.
- **Rejected:** Collapsing to `api/` + `client/` keeps navigation simple while preserving clean workspace boundaries.

## Consequences
- Zero CORS configuration needed since `/api/*` and `/` share the same origin.
- Every internal file/folder inside `api/` must be prefixed with `_` (`_lib/`, `_test/`) so Vercel does not expose helpers or tests as HTTP endpoints.
- `client/src/types/api.ts` and `api/_lib/types.ts` duplicate ~45 lines of API types/URL regex; changes to `/api/resolve` response shape must update both files.
