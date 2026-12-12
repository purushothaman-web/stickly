# 09. Roadmap and Task Breakdown

Sizes: S under half a day, M about 1 day, L 2 to 3 days.

## Milestone 0: De-risk (do first)
| # | Task | Size |
|---|---|---|
| 0.1 | Build the share test page (doc 07) | S |
| 0.2 | Run the device matrix and record results | S |
| 0.3 | Check that the chosen `@ffmpeg/core` build has `libwebp` and can write animated WebP | M |
| 0.4 | Check Safari WebP encoding from canvas | S |
| 0.5 | Call fxtwitter/vxtwitter on 10 real posts (photo, multi-photo, gif, video, deleted, text-only) and save fixtures | S |
| 0.6 | Decision note: continue as planned, or change delivery (bot / native wrapper) | S |

## Milestone 1: Backend
| # | Task | Size |
|---|---|---|
| 1.1 | Worker project, router, `/api/health` | S |
| 1.2 | Link parser with tests | S |
| 1.3 | Mirror adapters + normaliser + fixtures | M |
| 1.4 | `/api/resolve` with fallback, caching, error codes | M |
| 1.5 | `/api/media` proxy with allow-list, redirect checks, size cap | M |
| 1.6 | Rate limiting | S |
| 1.7 | URL signing (HMAC) | S |
| 1.8 | Deploy to preview + uptime check | S |

## Milestone 2: Frontend core
| # | Task | Size |
|---|---|---|
| 2.1 | Vite + React + TS project, tokens.css from sketch, fonts | S |
| 2.2 | Home screen + local validation | S |
| 2.3 | Resolve client + error mapping | S |
| 2.4 | State reducer + screen routing | M |
| 2.5 | Media picker | S |
| 2.6 | Editor: canvas render, crop pan/zoom, background, text | L |
| 2.7 | Static exporter + quality ladder + size meter | M |
| 2.8 | Share module + download fallback screen | M |
| 2.9 | Done screen, toasts, error screens | S |

## Milestone 3: Animated
| # | Task | Size |
|---|---|---|
| 3.1 | Lazy ffmpeg.wasm loader with progress | M |
| 3.2 | Trim control (start/end, 10 s cap) | M |
| 3.3 | Animated exporter with ladder | L |
| 3.4 | Text overlay via PNG overlay | M |
| 3.5 | Performance pass on a low-end phone | M |

## Milestone 4: Quality and launch
| # | Task | Size |
|---|---|---|
| 4.1 | Accessibility pass (keyboard, focus, contrast, reduced motion) | M |
| 4.2 | Playwright e2e with mocked API | M |
| 4.3 | Privacy page, terms, abuse contact (doc 10) | S |
| 4.4 | Analytics (counts only) | S |
| 4.5 | Real-device regression on the matrix from doc 07 | S |
| 4.6 | Production deploy, domain, monitoring | S |

## Later
- Background removal
- Text styles, emoji layers, speed control
- WhatsApp bot delivery (if Web Share fails on key devices)
- Native wrapper with official sticker pack flow
- Local-only history (IndexedDB)

## Definition of done (per feature)
- Works on the device matrix, light and dark theme.
- Unit tests for logic, e2e for the flow.
- No console errors; errors show the copy in doc 08.
- Accessible by keyboard.
