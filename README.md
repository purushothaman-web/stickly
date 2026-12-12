# Stickly

Turn any X (Twitter) post link into a WhatsApp sticker (`512×512` WebP) directly in your browser and send it via your phone's share sheet.

## Stack

- **Web (`apps/web`):** Vite + React + TypeScript, Canvas API, `@jsquash/webp` (fallback), `@ffmpeg/ffmpeg` (lazy-loaded for animated GIF/video)
- **API (`api/` + `apps/api`):** Vercel Serverless Functions (TypeScript) for `/api/resolve`, `/api/media`, and `/api/health`
- **Shared (`packages/shared`):** Shared TypeScript types

## Commands

```bash
pnpm install
pnpm dev:web       # Start Vite dev server
pnpm typecheck     # Typecheck all workspace packages
pnpm test          # Run Vitest unit & API tests
pnpm build         # Build production bundle
```

## Deployment

Configured for single-project deployment on Vercel via `vercel.json`. Set `SIGNING_SECRET` in Vercel Environment Variables (see `.env.example`).
