# Crescent Moon — Deployment Guide

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Neon PostgreSQL pooled connection string (`?sslmode=require`). |
| `ADMIN_PASSWORD` | Yes | Password for `/login` and `/abmin` server action verification. |
| `NEXT_PUBLIC_TMDB_API_KEY` | Yes | TMDB v3 API key (used by server `lib/tmdb.js` and legacy client fallbacks). |
| `TMDB_API_KEY` | Optional | Server-only TMDB v3 API key override (takes precedence over `NEXT_PUBLIC_TMDB_API_KEY` on the server). |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Canonical production URL (e.g. `https://cmoon.sumit.info.np`). |

## Vercel Deployment
1. Connect the repository to Vercel.
2. Set the environment variables above in **Project Settings → Environment Variables**.
3. Build command: `npm run build` (`VERCEL=1` is set automatically by Vercel, skipping OpenNext Cloudflare dev bindings).
4. Monitor function invocations and Edge cache hit rates in **Vercel Analytics / Usage**.

## Cloudflare Workers (OpenNext) Deployment
1. Ensure `wrangler.jsonc` and `open-next.config.ts` are present.
2. Set secrets in Cloudflare (`wrangler secret put DATABASE_URL`, `wrangler secret put ADMIN_PASSWORD`, `wrangler secret put TMDB_API_KEY`).
3. Build and deploy:
   ```bash
   npm run deploy
   ```
4. For persistent ISR/Data Cache across Cloudflare Worker isolates, uncomment `r2IncrementalCache` in `open-next.config.ts` and bind an R2 bucket in `wrangler.jsonc`.
5. Monitor Worker invocations and CPU time in the **Cloudflare Dashboard → Workers & Pages**.
