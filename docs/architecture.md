# Architecture

## Overview

Stickly runs all image and video processing on the user's device. The serverless backend exists only to resolve X post links via mirror APIs and stream media bytes from X CDNs on the same origin (avoiding browser CORS restrictions).

```text
Browser (client/)                        Vercel Functions (api/)
+-------------------------------+        +-----------------------------------+
| Home / Picker / Editor        |  url   | GET /api/resolve                  |
| 512x512 Canvas Crop & Text    | -----> |  - parsePostUrl                   |
| Static: Canvas / @jsquash/webp|        |  - fxtwitter -> vxtwitter fallback|
| Animated: @ffmpeg/ffmpeg      | <----- |  - return normalized MediaItem[]  |
| Web Share API / Download      |        +-----------------------------------+
|                               | media  | GET /api/media                    |
|                               | -----> |  - HMAC verify + host allow-list  |
+-------------------------------+ bytes  |  - stream upstream (50 MB cap)    |
                                         +-----------------------------------+
```

## End-to-End Data Flow

1. **Link validation (`client/src/types/api.ts`):** `parsePostUrl` validates `x.com` / `twitter.com` status URLs locally before calling the backend.
2. **Resolution (`GET /api/resolve`):** Returns `post` metadata and `media[]` items with signed `/api/media` URLs.
3. **Selection (`PickerScreen`):** Shown only when a post contains multiple media items; single-item posts skip straight to the editor.
4. **Editing (`EditorScreen`):** Renders a `512×512` preview via `renderStickerFrame` (`client/src/features/editor/crop.ts`) with pan/zoom crop, background color (`transparent` or brand colors), 1-line outline text (max 24 chars), and a `1–10 s` trim slider for GIF/video.
5. **Export:**
   - **Static (`client/src/features/export/static.ts`):** Encodes `512×512` WebP across quality ladder `[95, 90, 85, 80, 75, 70, 60, 50, 40, 30]` until size `≤ 100 KB`. Checks `blob.type === 'image/webp'` and falls back to `@jsquash/webp` if the browser returns PNG.
   - **Animated (`client/src/features/export/animated.ts`):** Lazy-loads single-thread `@ffmpeg/core@0.12.6`, composites optional text as a transparent `512×512` PNG overlay, and runs the `(fps, quality)` ladder `[[15,60], [15,45], [12,40], [10,30], [8,20], [8,10]]` with `libwebp` until size `≤ 500 KB`.
6. **Delivery (`client/src/features/share/index.ts`):** Calls `navigator.canShare({ files })` and `navigator.share({ files })` synchronously inside the **Send on WhatsApp** tap handler. If unsupported, transitions to `FallbackScreen` with a direct `.webp` download.

## State Machine

Managed by `appReducer` in `client/src/app/state.ts`:

```text
idle -> resolving -> (picking | editing) -> exporting -> ready -> sharing -> done
  ^         |                                   |           |         |
  +-- error-+-----------------------------------+-----------+---------+
                                                            +-> fallback (if unsupported)
```

## Sticker Specification Enforced

| Property | Static | Animated |
|---|---|---|
| Format | WebP (`image/webp`) | Animated WebP (`image/webp`) |
| Dimensions | `512 × 512` px | `512 × 512` px |
| Max size | `100 KB` | `500 KB` |
| Max duration | n/a | `10 s`, infinite loop (`-loop 0`) |

## Pending Verification (Post-Deploy)

The following items require real-device testing on the deployed HTTPS Vercel URL via `/share-test/`:
- **WhatsApp delivery format:** Confirm whether shared `image/webp` files arrive as stickers (vs. images) across Android Chrome, iOS Safari, and WhatsApp Business.
- **iOS Safari canvas encoding:** Confirm whether `canvas.toBlob('image/webp')` returns `image/webp` or triggers the `@jsquash/webp` fallback.
- **Vercel streaming payload:** Confirm `/api/media` streaming behavior for larger MP4 clips under Vercel Hobby function limits.
