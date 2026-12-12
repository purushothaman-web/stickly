# 10. Legal, Privacy and Security Notes

This is an engineering checklist, not legal advice. Get a lawyer's review before a public launch.

## 1. Content and copyright
- Posts on X belong to their authors. Turning them into stickers for personal sending is a grey area for some content.
- Do not host, store or publicly list user-made stickers. Processing stays on the user's device.
- Add short Terms: users are responsible for what they convert and send; no use for harassment or illegal content.
- Add an abuse/takedown contact address and respond to reports.
- Do not use X logos or branding in a way that implies endorsement; the name should not include "X" or "Twitter" as a brand.

## 2. Platform terms
- Mirror APIs (fxtwitter, vxtwitter) are unofficial third-party services. Their availability and terms can change. Read their current usage terms before relying on them.
- Review X's current Developer and Terms of Service about accessing content programmatically.
- Check WhatsApp's current terms and any rules about how sticker content may be created and distributed. If you add a WhatsApp bot later, Meta's business policies apply.

## 3. Privacy
- No accounts, no stored media, no stored links.
- Backend logs hold no links, media URLs or raw IPs (see doc 05 section 7).
- Analytics: counts only, no identifiers, no third-party trackers. If you add any tracker, add a consent notice where required.
- Publish a short privacy page stating exactly this. If the audience includes users in India, review obligations under the Digital Personal Data Protection Act (2023) when you collect any personal data. **VERIFY** current requirements with a professional.
- Do not allow children under the minimum age for messaging apps to be the target audience of marketing.

## 4. Security
| Threat | Control |
|---|---|
| SSRF through the media proxy | Host allow-list, no IPs, redirect re-validation, HTTPS only (doc 05) |
| Open proxy abuse | HMAC-signed URLs, rate limits, size caps |
| Bandwidth cost spikes | Rate limits, caching, `MAX_MEDIA_BYTES`, alerts |
| XSS | Render user text with `textContent`/canvas only, strict CSP |
| Dependency risk | Pin versions, lockfile, automated audit in CI |
| Malicious media files | Processing happens in the browser sandbox; size and type checks at the proxy |
| Secret leakage | Secrets only in platform secret store, never in the repo or the client bundle |

## 5. Pre-launch checklist
- [ ] Terms of use and privacy page published
- [ ] Abuse contact working
- [ ] Rate limits and size caps verified under test
- [ ] CSP and security headers set and checked
- [ ] Mirror API terms reviewed
- [ ] Error monitoring in place (without storing link contents)
- [ ] Device matrix results documented (doc 07)
