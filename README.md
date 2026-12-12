# Stickly

Turn any X (Twitter) post link into a WhatsApp sticker (`512×512` WebP) directly in your browser and send it via your phone's share sheet.

## Folder Structure

- **`client/`** — Vite + React + TypeScript frontend (Canvas editor, `@jsquash/webp`, lazy `@ffmpeg/ffmpeg`)
- **`api/`** — Vercel Serverless Functions (`/api/resolve`, `/api/media`, `/api/health`) and backend helpers (`api/_lib/`)

## Commands

```bash
pnpm install
pnpm dev:client    # Start Vite dev server
pnpm typecheck     # Typecheck api and client
pnpm test          # Run Vitest unit & API tests
pnpm build         # Build production bundle
```

## Deployment

Configured for single-project deployment on Vercel via `vercel.json`. Set `SIGNING_SECRET` in Vercel Environment Variables (see `.env.example`).
