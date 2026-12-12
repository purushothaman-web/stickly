# ADR-001: Browser-Side Conversion & Single-Thread ffmpeg.wasm

## Status
Accepted

## Date
2026-12-12

## Context
Stickly converts photos, GIFs, and MP4 videos into `512×512` WebP stickers (`≤ 100 KB` static, `≤ 500 KB` animated). We needed to decide:
1. Where conversion runs (browser vs. server).
2. Whether to use multi-threaded or single-threaded `ffmpeg.wasm` for animated media.

## Decision
1. **Run all conversion in the browser:**
   - Static images use `<canvas>` (`toBlob('image/webp')`) with a lazy `@jsquash/webp` fallback when a browser returns PNG.
   - Animated GIF/MP4 clips use lazy-loaded `@ffmpeg/ffmpeg` (`0.12.x`).
2. **Use single-thread `@ffmpeg/core` (`0.12.6`)** rather than `@ffmpeg/core-mt`.

## Alternatives Considered

### Server-side ffmpeg conversion
- **Pros:** Faster on low-end phones, no ~30 MB WASM download.
- **Cons:** Requires uploading/processing user media on a server, increases bandwidth/compute cost, hits serverless timeout/memory limits, and weakens the "nothing stored/processed on server" privacy guarantee.
- **Rejected:** Browser-side conversion keeps hosting stateless and cheap.

### Multi-thread `@ffmpeg/core-mt`
- **Pros:** Faster animated WebP encoding via `SharedArrayBuffer` and pthreads.
- **Cons:** Requires `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` headers, which break third-party resources without CORP headers (such as Google Fonts in `client/index.html`).
- **Rejected for MVP:** Single-thread `@ffmpeg/core` avoids COOP/COEP header conflicts; can be revisited later if animated export speed on low-end devices proves too slow.

## Consequences
- Initial JS bundle stays under 80 KB gzipped; `@jsquash/webp` and `@ffmpeg/ffmpeg` only load when needed.
- Animated export is slower on low-end mobile CPUs, mitigated by capping clips at 10 seconds and showing progress states.
- `vercel.json` must allow `'wasm-unsafe-eval'`, `blob:` workers, and `https://unpkg.com` in `Content-Security-Policy`.
