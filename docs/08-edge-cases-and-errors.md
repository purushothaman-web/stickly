# 08. Edge Cases and Error Copy

Copy rules: plain language, say what happened and what to do next, no apologies, same action name everywhere (the button that says "Make sticker" never becomes "Submit").

| Case | Where detected | User message | Action offered |
|---|---|---|---|
| Not an X link | Client | "That is not an X post link. Paste a link like x.com/name/status/123." | Focus input |
| Post deleted or private | API `POST_NOT_FOUND` | "We could not open that post. It may be deleted or private." | Try another link |
| No media in post | API `NO_MEDIA` | "This post has no photo, GIF or video." | Try another link |
| Several media items | API | (no error) | Show picker |
| Media too large | API `TOO_LARGE` | "That file is too big to convert here." | Try another post |
| Lookup service down | API `UPSTREAM_FAILED` | "We could not reach X right now." | Retry; upload a file instead |
| Rate limited | API `RATE_LIMITED` | "Too many requests. Try again in a minute." | Retry after `Retry-After` |
| Network offline | Client | "You are offline. Check your connection." | Retry |
| Size limit not met | Export | "We could not fit this under WhatsApp's size limit." | Shorten GIF, remove background, crop tighter |
| ffmpeg fails to load | Export | "The sticker tools did not load." | Retry; check connection |
| Phone runs out of memory | Export | "This clip is too heavy for this device." | Shorter trim |
| Browser cannot share files | Share | "This browser cannot send files directly." | Download + import guide |
| User cancels share sheet | Share | (silent) | Stay on screen |
| Share arrives as image on WhatsApp | Manual/support | Add a help note: "If it arrives as a picture, save it and add it through a sticker app." | Link to guide |
| Very tall/wide media | Editor | (no error) | Default to centred cover crop, allow contain mode |
| GIF with no loop or 1 frame | Export | Treat as static | Static pipeline |
| Long video (over 10 s) | Editor | "WhatsApp allows up to 10 seconds. Pick the part you want." | Trim control preset to first 10 s |
| Text empty | Editor | (no error) | Hide overlay |
| Text very long | Editor | Limit input to 24 characters | Counter |

## Empty and loading states
- Home empty: input with placeholder showing the link format.
- Resolving: button text "Finding media…", disabled.
- Exporting: progress bar with step text ("Getting tools", "Making sticker", "Checking size").
