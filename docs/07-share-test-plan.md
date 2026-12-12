# 07. Share Test Plan (do this first)

## Why
The whole product depends on one assumption: sharing a WebP file through the phone's share sheet into WhatsApp produces a real sticker. This is not guaranteed and may differ between Android, iOS and WhatsApp versions. Test before building the rest.

## Test page (about 40 lines)
Build a static page with:
1. A button "Share static sticker" that creates a 512x512 WebP (canvas, or a pre-made file served from the same origin) and calls `navigator.share({ files: [file] })`.
2. A button "Share animated sticker" that shares a pre-made animated WebP under 500 KB.
3. A line showing `navigator.canShare({ files: [file] })` result and the user agent.
Host it over HTTPS (any static host, or a tunnel).

## Test files
- `static.webp`: 512x512, under 100 KB, with transparent corners.
- `animated.webp`: 512x512, 3 s loop, under 500 KB. Use `reference/x2sticker.py` on a short clip to produce it.

## Device matrix
| Device | OS | Browser | WhatsApp version | Static result | Animated result |
|---|---|---|---|---|---|
| Android mid-range | | Chrome | | | |
| Android recent | | Chrome | | | |
| iPhone | | Safari | | | |
| iPhone | | Chrome (iOS) | | | |
| WhatsApp Business app (Android) | | Chrome | | | |

## What to record per run
1. Did the share sheet open? Is WhatsApp listed?
2. After choosing a chat: did the message arrive as a **sticker** (no caption box, sticker bubble), a **normal image**, or an **animated image (GIF-like)**?
3. Can the receiver long-press and see "Add to favourites"?
4. Does the animated one animate for sender and receiver?
5. Any error text or silent failure.

## Decision table
| Result | Decision |
|---|---|
| Real sticker on Android and iOS | Ship the planned flow as is |
| Real sticker on Android only | Ship; on iOS show the download + import guide; consider a bot later |
| Arrives as image everywhere | Change delivery: WhatsApp bot, or native wrapper (Capacitor) with the official pack flow |
| Share sheet does not accept files | Use download fallback as the main path until a better route exists |

## Also test
- Activation timing: share called more than 5 seconds after the tap (expected to fail on some browsers; confirms the need to prebuild the file).
- Safari: does `canvas.toBlob('image/webp')` return WebP or PNG? (Decides the static encoder approach.)
- Large animated file near 500 KB: does WhatsApp still treat it as a sticker?

## Exit criteria
Fill the matrix, write a one-page result summary, and update the PRD open questions.
