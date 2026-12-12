# Stickly: X post to WhatsApp sticker

Paste an X (Twitter) post link, edit the media into a sticker, and send it to WhatsApp through the phone's share sheet.
"Stickly" is a placeholder name.

## What is in this folder

| Path | What it is |
|---|---|
| `docs/01-PRD.md` | Product requirements: goals, users, features, scope |
| `docs/02-architecture.md` | System design, data flow, stack, folder layout |
| `docs/03-api-spec.md` | Backend endpoints, request/response shapes, errors |
| `docs/04-frontend-guide.md` | JS/TS frontend: screens, state machine, modules, ffmpeg.wasm, share |
| `docs/05-backend-guide.md` | Serverless backend: resolver, media proxy, security, limits |
| `docs/06-sticker-spec-and-conversion.md` | WhatsApp sticker limits and exact conversion settings |
| `docs/07-share-test-plan.md` | **Do this first.** Device test for the Web Share risk |
| `docs/08-edge-cases-and-errors.md` | Error states and copy |
| `docs/09-roadmap-and-tasks.md` | Milestones and ticket-sized tasks |
| `docs/10-legal-privacy-security.md` | Policy, privacy, abuse prevention |
| `design/stickly-ui.html` | Clickable UI sketch (open in a browser) |
| `reference/x2sticker.py` | Working Python version of the conversion logic (limits and ffmpeg flags) |

## Suggested reading order
1. PRD, then Architecture.
2. Run the Share Test Plan on real phones before building anything else.
3. Backend and Frontend guides in parallel.

## Known unverified points
Things written from general knowledge that must be checked during build are marked **VERIFY** in the docs.
The link-lookup step (third-party mirror API) was not tested end to end.
