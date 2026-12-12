# 01. Product Requirements (PRD)

## 1. Summary
A mobile-first web app. The user pastes an X post link, the app extracts the image, GIF or video, the user edits it into a sticker, and taps one button to open the phone share sheet and send it to a WhatsApp chat.

## 2. Problem
Making a WhatsApp sticker from something seen on X takes many steps: download media, resize, convert to WebP, fit size limits, import through a sticker app. Most people give up.

## 3. Target users
- Casual WhatsApp users (primary market: India, mobile Android first).
- People who make reaction stickers for friends and groups.
- Not targeting: professional sticker-pack sellers.

## 4. Goals
- From pasted link to sent sticker in under 60 seconds.
- Sticker always meets WhatsApp limits, with no user knowledge needed.
- Works on a mid-range phone.
- No account, no sign-up, nothing stored.

## 5. Non-goals (v1)
- Accounts, login, history, favourites.
- Public sticker gallery or sharing links.
- Full sticker pack creation and "Add to WhatsApp" pack flow.
- Other platforms (Instagram, YouTube) as sources.
- Telegram or Signal export.

## 6. User flow
1. Home: paste X link, tap **Make sticker**.
2. Fetching: loading state while the backend resolves media.
3. Media picker: only shown if the post has more than one media item.
4. Editor: crop, background, text, GIF length. Live preview and size meter.
5. Export: app builds the WebP in the browser.
6. Send: **Send on WhatsApp** opens the share sheet (Web Share API). User picks WhatsApp and a chat.
7. Done: confirmation, "Make another", tip on saving the sticker.

## 7. Functional requirements

### Must have (MVP)
| ID | Requirement |
|---|---|
| F1 | Accept `x.com` and `twitter.com` status links; reject anything else with a clear message |
| F2 | Resolve media type (photo, gif, video) and direct URL via backend |
| F3 | Media picker when post has multiple items |
| F4 | Square crop with zoom and drag |
| F5 | Background: transparent or solid colour |
| F6 | Text overlay (one line, outline style) |
| F7 | GIF/video trim to max 10 s |
| F8 | Export WebP 512x512: static under 100 KB, animated under 500 KB, automatic quality fallback |
| F9 | Live size meter in editor |
| F10 | Share via Web Share API with file |
| F11 | Fallback when file sharing is unsupported: download + short import guide |
| F12 | Responsive layout, light and dark theme, reduced-motion support |

### Should have
| ID | Requirement |
|---|---|
| S1 | Background removal (client-side, optional) |
| S2 | Multiple text styles |
| S3 | Speed control for animated stickers |
| S4 | Progress bar during ffmpeg conversion |

### Could have
| ID | Requirement |
|---|---|
| C1 | WhatsApp bot delivery as a real-sticker fallback |
| C2 | Sticker pack export for a native wrapper |
| C3 | Local history in IndexedDB (device only) |

## 8. Non-functional requirements
- **Performance:** static sticker ready in under 3 s on a mid-range phone; 5 s GIF under 20 s.
- **Privacy:** conversion in the browser; backend keeps no media and no personal data.
- **Reliability:** lookup has a fallback mirror; clear errors.
- **Accessibility:** keyboard operable, visible focus, labelled controls, contrast AA.
- **Compatibility:** latest two versions of Chrome (Android), Safari (iOS), plus desktop Chrome/Edge/Firefox (download fallback).
- **Size:** initial JS bundle under 200 KB gzipped; ffmpeg.wasm loaded only when needed.

## 9. Success metrics
- Link-to-sent conversion rate.
- Median time from paste to share.
- Share-sheet success rate by platform (Android/iOS).
- Share-arrives-as-sticker rate (manual test, see doc 07).
- Error rate by type (resolve failed, size limit failed).

## 10. Key risks
| Risk | Impact | Mitigation |
|---|---|---|
| WhatsApp shows shared WebP as image, not sticker (esp. iOS) | Core promise fails on some devices | Test early (doc 07); fallback guide; bot or native wrapper later |
| Mirror API (fxtwitter) changes or rate-limits | Lookup breaks | Second mirror, caching, clear error |
| X policy or copyright complaints | Takedown risk | No storage, ToS page, abuse contact (doc 10) |
| ffmpeg.wasm slow on weak phones | Drop-off | Progress UI, lower fps ladder, trim first |
| Safari cannot encode WebP in canvas | Static export fails on iOS | Use wasm encoder (see doc 04) |

## 11. Open questions
- Final product name and domain.
- Does Web Share deliver a real sticker on Android and iOS? (doc 07)
- Is a WhatsApp bot worth the Meta business setup if Web Share fails?
