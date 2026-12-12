# 04. Frontend Guide (JS/TS)

Target: React 18 + TypeScript + Vite. The look and feel come from `design/stickly-ui.html`: copy its CSS variables into `styles/tokens.css`.

## 1. Design tokens (from the sketch)
| Token | Light | Dark |
|---|---|---|
| `--bg` | #EFE9FF | #170C38 |
| `--ink` | #1F1147 | #F3EEFF |
| `--card` | #FFFFFF | #261655 |
| `--pink` | #FF4D8D | same |
| `--lime` | #B6F03C | same |
| `--sky` | #35B6FF | same |
| `--sun` | #FFC928 | same |
| `--org` | #FF7A3D | same |

Fonts: Bagel Fat One (display), DM Sans (body), each with a system fallback stack. Style rules: 3px ink borders, hard offset shadows, large radii, gentle wobble/bob motion. Respect `prefers-reduced-motion` (all animation off).

## 2. Screens and state machine
```
idle -> resolving -> (picking | editing) -> exporting -> ready -> sharing -> done
  ^         |                                   |           |         |
  +-- error-+-----------------------------------+-----------+---------+
```
| State | Screen | Entry | Exit |
|---|---|---|---|
| `idle` | Home | app load | submit valid link |
| `resolving` | Home (button loading) | submit | api success or error |
| `picking` | Media picker | more than 1 media item | user selects |
| `editing` | Editor | media chosen | user taps Send |
| `exporting` | Editor (blocking overlay + progress) | Send tapped or auto-prebuild | file built |
| `ready` | Editor/Share | file built | user taps Share |
| `sharing` | Share sheet (native) | share called | resolved or cancelled |
| `done` | Done | share resolved | Make another |
| `error` | inline or full | any failure | retry or reset |

Use a reducer with a typed `State` and `Action` union. Keep the exported `File` and chosen media in state, never in global mutable variables.

## 3. Modules

### `lib/url.ts`
```ts
const RE = /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)/;
export function parsePostUrl(input: string) {
  const m = input.trim().match(RE);
  return m ? { user: m[1], id: m[2] } : null;
}
```
Validate locally first so bad links never hit the backend.

### `features/resolve/api.ts`
- `resolve(url): Promise<MediaItem[]>` calls `/api/resolve`.
- Map error codes (doc 03) to user messages (doc 08).
- Use `AbortController` with a 15 s timeout.

### `features/editor/`
- Holds `crop` (x, y, scale), `background` (`transparent | #hex`), `text` (string, style), `trim` (`startSec`, `endSec`).
- Rendering: a 512x512 offscreen canvas. Draw background, then media fitted by crop, then text with outline (`strokeText` then `fillText`).
- Preview uses the same render function at display size, so preview equals output.
- Crop math: keep the media covering the 512 square; clamp pan so no empty edges unless the user chose a background.
- Pointer events for drag; pinch or wheel for zoom. Add keyboard arrows for accessibility.

### `features/export/`
Two exporters behind one interface:
```ts
interface Exporter { run(input: ExportInput, onProgress: (p: number) => void): Promise<File> }
```
**Static exporter**
1. Render the 512x512 canvas.
2. Encode WebP, lowering quality in steps (see doc 06) until size is at most 100 KB.
3. If `canvas.toBlob('image/webp')` returns another type, use the wasm encoder instead. Safari may not encode WebP from canvas, so check `blob.type === 'image/webp'` every time (**VERIFY on iOS**).

**Animated exporter (ffmpeg.wasm)**
1. Lazy load ffmpeg on first use (`await ffmpeg.load()`), show "Getting things ready".
2. Write the source file into the ffmpeg virtual FS.
3. Apply crop/scale/pad/text as a `-vf` filter chain, trim with `-ss` and `-t`.
4. Run the quality ladder in doc 06 until size is at most 500 KB.
5. Read the output, build `new File([data], 'sticker.webp', { type: 'image/webp' })`.
6. Free the virtual FS files after each run.
Run ffmpeg in its worker (the library does this by default) so the UI stays responsive. Show real progress using the `progress` event.

Text on animated stickers: simplest is burning text with the ffmpeg `drawtext` filter (needs a font file written into the FS) or compositing a transparent PNG overlay rendered from canvas using the `overlay` filter. Prefer the PNG overlay approach: it reuses the canvas text renderer and avoids font handling.

### `features/share/`
```ts
export async function shareSticker(file: File) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Sticker' }); return 'shared'; }
    catch (e) { if ((e as DOMException).name === 'AbortError') return 'cancelled'; throw e; }
  }
  return 'unsupported';
}
```
Rules:
- Must run from a user tap. Transient user activation can expire after a few seconds, so **build the file before the tap** (prebuild after the last edit, with debounce) and call `share` synchronously inside the click handler.
- Page must be served over HTTPS.
- On `unsupported`, show the Fallback screen: download button (`<a download>` with an object URL) and a short guide to importing through a sticker app.
- Do not pass `text` or `url` along with files; some apps ignore the file when extra fields are present (**VERIFY**).

### `lib/analytics.ts`
Optional, privacy-light (counts only, no link content, no IP storage). Events: `resolve_ok`, `resolve_error:<code>`, `export_ok:<type>:<kb>`, `export_fail`, `share_ok`, `share_cancel`, `share_unsupported`.

## 4. Accessibility checklist
- All controls are real `<button>` or `<input>` elements with labels.
- Colour chips have `aria-label` and `aria-pressed`.
- Share sheet and dialogs: focus trap, Escape closes, focus returns to the trigger.
- Toasts use `role="status"`.
- Contrast AA for text on all brand backgrounds (check lime and sun with dark ink text).
- Keyboard alternative for crop drag.

## 5. Responsive rules
- Mobile first. Breakpoint at about 820 px: hero stacks, editor panels stack, steps stack.
- Safe-area insets (`env(safe-area-inset-*)`) on header, bottom sheets and toasts.
- Touch targets at least 44 px.

## 6. Testing
- **Unit (Vitest):** `parsePostUrl`, crop clamp math, size ladder logic (mock encoder), error mapping.
- **Component:** state machine transitions via reducer tests.
- **E2E (Playwright):** mock `/api/resolve` and `/api/media` with fixtures; verify paste, edit, export size limits, share fallback path. Use a Chromium mobile profile.
- **Manual device matrix:** see doc 07.

## 7. Suggested dependencies
`react`, `react-dom`, `@ffmpeg/ffmpeg`, `@ffmpeg/util`, `zustand` (optional), `tailwindcss`, `vitest`, `@playwright/test`, `@jsquash/webp` (static encoder fallback, **VERIFY** package and browser support).
