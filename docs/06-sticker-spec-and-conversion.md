# 06. WhatsApp Sticker Spec and Conversion

## 1. Limits to enforce (in the exporter, not left to the user)
| Property | Static | Animated |
|---|---|---|
| Format | WebP | WebP (animated) |
| Dimensions | 512 x 512 px exactly | 512 x 512 px exactly |
| File size | at most 100 KB | at most 500 KB |
| Duration | n/a | at most 10 s, loops |
| Transparency | allowed | allowed |

Frame timing for animated stickers: keep each frame at 8 ms or longer (the 8-15 fps ladder below satisfies this easily). **VERIFY** limits against the current official WhatsApp sticker documentation before release; they can change.

## 2. Layout rule
Fit the media inside 512x512 without stretching. Anything not covered by the media is transparent padding (or the user's chosen background colour). Leave a small safe margin if the user adds a white sticker outline later.

## 3. Static pipeline
1. Draw to a 512x512 canvas (background, media, text).
2. Encode WebP with quality ladder: 95, 90, 85, 80, 75, 70, 60, 50, 40, 30.
3. Stop at the first result at or below 100 KB.
4. If none fits, show `SIZE_LIMIT` error and suggest simplifying (remove background colour, crop tighter).
5. Verify `blob.type === 'image/webp'`; otherwise use the wasm encoder.

## 4. Animated pipeline (ffmpeg)
These settings were tested in `reference/x2sticker.py` on sample inputs (the output came out at 512x512, looping, well under 500 KB for a 4 s clip).

Filter chain:
```
fps=<fps>,
scale=512:512:force_original_aspect_ratio=decrease:flags=lanczos,
pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,
format=yuva420p
```
Encoder options: `-c:v libwebp -lossless 0 -quality <q> -compression_level 6 -loop 0 -an -t <seconds>`

Quality ladder (try in order, stop at the first file at or below 500 KB):
| Step | fps | quality |
|---|---|---|
| 1 | 15 | 60 |
| 2 | 15 | 45 |
| 3 | 12 | 40 |
| 4 | 10 | 30 |
| 5 | 8 | 20 |
| 6 | 8 | 10 |

If step 6 still fails: show `SIZE_LIMIT` and suggest a shorter trim.

Crop in the animated path: apply the user's crop first with `crop=w:h:x:y` computed from editor state, then the chain above. Text and any overlay: render a transparent 512x512 PNG from canvas and use `overlay=0:0` after scaling.

Note on ffmpeg.wasm: the browser build must include the `libwebp` encoder. **VERIFY** that the chosen `@ffmpeg/core` build supports `libwebp` (animated WebP) before committing to this approach. If it does not, alternatives are: a custom ffmpeg build, a separate wasm animated-WebP encoder fed with frames extracted from the video, or server-side conversion (changes the privacy story and cost).

## 5. Input handling
| Input | Handling |
|---|---|
| Photo (jpg/png/webp) | Static pipeline |
| GIF | Animated pipeline |
| MP4 video (X "gif" is often an MP4) | Animated pipeline, trim to 10 s max |
| Very large video | Enforce trim before encoding; reject over the size cap at the proxy |
| Photo with alpha | Keep alpha in static pipeline |

## 6. Naming
Output file name: `sticker.webp` (or `sticker-<shortid>.webp`). MIME type: `image/webp`.

## 7. Later: sticker packs (not in MVP)
WhatsApp's official pack flow needs a native app with a content provider (Android) or the official iOS integration, a tray icon (96x96 PNG, small file size), and 3 to 30 stickers per pack. **VERIFY** current rules in the official sticker pack documentation if you go this route.
