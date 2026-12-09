# eek.ro Newsletter Worker

Self-hosted double opt-in newsletter running on Cloudflare Workers + D1 + Cloudflare Email Service + Turnstile, mounted on `eek.ro/api/*` alongside GitHub Pages.

## Endpoints

- `POST /api/subscribe` — Rate-limited (5/min), Turnstile-verified signup; sends 48h double opt-in link (`#t=...`).
- `POST /api/confirm` — Confirms subscription from `/newsletter/confirm/`.
- `GET | POST /api/unsubscribe?t=...` — RFC 8058 One-Click unsubscribe (`POST` deletes immediately; `GET` redirects to `/newsletter/unsubscribe/`).
- `POST /api/unsubscribe-confirm` — Interactive unsubscribe confirmation from `/newsletter/unsubscribe/`.
- `GET /api/stats` — Subscriber counts & recent editions (`Authorization: Bearer $NEWSLETTER_ADMIN_TOKEN`).
- `POST /api/send` — Idempotent batch broadcast (25 per batch) or single test send (`testTo`).

## Commands

```bash
cd newsletter
npm install
npm run types        # Regenerate worker-configuration.d.ts
npm run typecheck    # TypeScript check
npm run deploy       # Apply remote D1 migrations + deploy Worker
npm run stats        # Check subscriber counts
npm run send -- ../_posts/2026-12-07-1-5b-part-1.markdown --dry-run
npm run send -- ../_posts/2026-12-07-1-5b-part-1.markdown --test hello@eek.ro
npm run send -- ../_posts/2026-12-07-1-5b-part-1.markdown --send
```

## Secrets (set via `wrangler secret put`)

- `TURNSTILE_SECRET` — Turnstile widget secret for `eek.ro`
- `SUBSCRIBE_KEY` — 32-byte random HMAC secret for unsubscribe tokens
- `NEWSLETTER_ADMIN_TOKEN` — 32-byte random Bearer token for `/api/send` and `/api/stats` (also stored locally in gitignored `newsletter/.env`)
