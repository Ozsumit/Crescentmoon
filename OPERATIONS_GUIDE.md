# Crescent Moon — Operations Guide

## Deployment Targets

- **Vercel**: Set `DATABASE_URL`, `TMDB_API_KEY`, `ADMIN_PASSWORD`, and `NEXT_PUBLIC_SITE_URL`. `next.config.js` detects `VERCEL=1` and skips Cloudflare dev hooks.
- **Cloudflare Workers (OpenNext)**: Configured via `open-next.config.ts` and `wrangler.jsonc` (`nodejs_compat`). Deploy with `npm run deploy` (`opennextjs-cloudflare build && opennextjs-cloudflare deploy`).

## Monitoring & Health Checks

- **Admin Overview (`/abmin`)**: Calls `getAdminOverview()` in `app/abmin/action.js` to verify:
  - Neon PostgreSQL connectivity (`SELECT 1`).
  - TMDB API key configuration (`getTmdbApiKey()`).
  - Per-isolate telemetry from `lib/metrics.js` (`dbQueries`, `dbErrors`, `tmdbRequests`, `tmdbCacheHits`, `tmdbErrors`, `configCacheHits`, `uptimeSeconds`).
- **Logs**: Server-side TMDB, DB, and auth errors are logged via `console.error` with concise messages; secrets and tokens are never logged.

## Cache Invalidation & Recovery

- Saving configuration in `/abmin` automatically calls `revalidateTag("site-config")`, `revalidatePath("/", "layout")`, and `revalidatePath("/abmin")`.
- If the `"SiteConfig"` table is missing or unreachable, `getSiteConfig()` automatically falls back to `DEFAULT_SITE_CONFIG` so the site remains operational.
- If TMDB is temporarily unavailable, server pages catch errors and render empty/fallback states instead of failing the route.
