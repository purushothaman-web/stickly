# 02. Architecture

## 1. Principle
Do as much as possible on the user's device. The backend only does what a browser cannot: read X posts and fetch media without CORS problems.

## 2. Components
```
Browser (React + TS)                      Serverless backend
+-------------------------------+         +-----------------------------+
| UI screens                    |  link   | GET /api/resolve            |
| Editor (canvas)               | ------> |  - validate link            |
| ffmpeg.wasm / WebP encoder    |         |  - call mirror API          |
| Web Share API                 | <------ |  - return media list        |
|                               | media   | GET /api/media              |
|                               | ------> |  - allow-listed proxy       |
+-------------------------------+ bytes   +-----------------------------+
                                                   |
                                                   v
                                      fxtwitter / vxtwitter (mirror APIs)
                                      pbs.twimg.com, video.twimg.com (media)
```

## 3. Data flow
1. User pastes link. Frontend validates format locally.
2. `GET /api/resolve?url=...` returns media items (type, proxied URL, size info).
3. User picks an item. Frontend downloads it through `/api/media` (same origin, so canvas is not tainted).
4. Editor renders crop, background and text on a 512x512 canvas.
5. Export:
   - Photo: canvas to WebP, quality loop until under 100 KB.
   - GIF/video: ffmpeg.wasm renders animated WebP with the settings in doc 06.
6. Result `File` (`image/webp`) is held in memory.
7. User taps Send: `navigator.share({ files: [file] })`.

Nothing is persisted on the server. Nothing is uploaded after editing.

## 4. Tech stack
| Layer | Choice | Why |
|---|---|---|
| Frontend | React 18 + TypeScript + Vite | Fast dev, small output |
| Styling | Tailwind CSS (or CSS variables from the sketch) | Matches the sketch tokens |
| State | React state + a small reducer (or Zustand) | Flow is a simple state machine |
| Conversion | `@ffmpeg/ffmpeg` + `@ffmpeg/util` (0.12.x) | Animated WebP in browser |
| Static WebP | ffmpeg.wasm, or a WebP wasm encoder such as `@jsquash/webp` | Safari canvas WebP is unreliable (**VERIFY**) |
| Backend | Cloudflare Workers (or Vercel/Netlify functions) | Cheap, global, easy rate limits |
| Hosting | Cloudflare Pages (static) + Worker, or Vercel | HTTPS required for Web Share |
| Tests | Vitest, Playwright | Unit + e2e |

## 5. Folder layout (monorepo)
```
stickly/
  apps/
    web/                    # Vite React app
      src/
        main.tsx
        app/                # App shell, routes, theme
        screens/            # Home, Picker, Editor, Share, Done, Fallback
        features/
          resolve/          # api client for /api/resolve
          editor/           # canvas editor, crop math, text overlay
          export/           # static + animated exporters, size ladder
          share/            # canShare, share, download fallback
        lib/                # url parsing, errors, analytics, constants
        styles/             # tokens.css (from design sketch)
      public/
    api/                    # Worker / serverless
      src/
        index.ts            # router
        resolve.ts
        media.ts
        mirrors/            # fxtwitter.ts, vxtwitter.ts
        security.ts         # allow-list, size caps, rate limit
  packages/
    shared/                 # types shared by web and api (MediaItem, ApiError)
  docs/
```

## 6. Environments
| Env | Purpose |
|---|---|
| local | `pnpm dev` (web on 5173, api on 8787 via wrangler) |
| preview | Per pull request deploy, used for phone testing |
| production | Custom domain, HTTPS |

Environment variables (api): `MIRROR_PRIMARY`, `MIRROR_FALLBACK`, `MAX_MEDIA_BYTES`, `ALLOWED_MEDIA_HOSTS`, `RATE_LIMIT_PER_MIN`.

## 7. Cross-origin isolation note
The multi-thread ffmpeg core needs `SharedArrayBuffer`, which needs the headers `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. These headers can break third-party embeds such as Google Fonts unless those resources send CORP headers. **MVP decision: use the single-thread core** (no special headers), accept slower animated export, revisit after measuring.

## 8. Performance budget
- First load: HTML + app JS under 200 KB gzipped.
- ffmpeg core (about 30 MB for wasm, **VERIFY** current size) loads only on the first animated export, cached by the browser, with a progress indicator.
- Cap input video work: trim to 10 s before encoding.
