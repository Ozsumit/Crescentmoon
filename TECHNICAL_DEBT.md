# Crescent Moon — Technical Debt Register

Last updated: 2026-12-26

This document tracks known architectural, reliability, and maintainability issues in the codebase, ordered by priority.

---

## High Priority

1. **Direct TMDB API calls bypassing `lib/tmdb.js` and `/api/tmdb/*`**
   - **Where**: ~41 `api.themoviedb.org` `fetch()` calls across `app/` and `components/`, with ~30 references to `NEXT_PUBLIC_TMDB_API_KEY`.
   - **Impact**: Exposes the TMDB API key in client bundles, bypasses server-side request deduplication and caching, and increases TMDB quota consumption.
   - **Plan**: Migrate server pages to `lib/tmdb.js` and client components to `/api/tmdb/*` routes incrementally.

2. **Cloudflare R2 Incremental Cache not yet enabled**
   - **Where**: `open-next.config.ts` (`r2IncrementalCache` is commented out).
   - **Impact**: Next.js `unstable_cache` / Data Cache is not shared persistently across Cloudflare Worker isolates.
   - **Plan**: Enable and verify R2 incremental cache once an R2 bucket binding is provisioned in `wrangler.jsonc`.

3. **No automated test suite**
   - **Where**: `package.json` has no `test` script; no unit, integration, or API tests exist.
   - **Impact**: Regressions in config merging, admin auth, TMDB parsing, or playback progress can go unnoticed until deployment.
   - **Plan**: Add a lightweight test runner (e.g., Node's built-in `node --test` or Vitest) for `lib/site-config.js`, `lib/admin-auth.js`, and API route handlers.

---

## Medium Priority

4. **Overlapping UI, carousel, and media player dependencies**
   - **Where**: `package.json` includes `@mui/material`, `@emotion/react`, `@emotion/styled`, `styled-components`, `@radix-ui/*`, `react-slick`, `slick-carousel`, `swiper`, `react-player`, `@vidstack/react`, `react-router-dom`, `lodash`, `axios`.
   - **Impact**: Larger `node_modules`, slower builds, and potential client bundle bloat.
   - **Plan**: Audit imports per package and remove unused ones (`react-router-dom` has zero imports in `app/`, `components/`, `lib/`).

5. **Admin route naming & auth token simplicity**
   - **Where**: `/abmin` route, `middleware.js` (`ADMIN_PASSWORD` compared directly to cookie value).
   - **Impact**: Rotating `ADMIN_PASSWORD` invalidates sessions immediately; cookie holds raw password rather than an HMAC-signed session token.
   - **Plan**: Upgrade `admin_token` to an HMAC-signed session token while preserving the existing `/abmin` URL and login flow.

6. **Database access split between Prisma schema and raw `neon()` SQL**
   - **Where**: `prisma/schema.prisma` defines `Feedback`, `PageView`, `VideoSource`, while `lib/video-sources.js`, `lib/site-config.js`, and `app/abmin/action.js` use `@neondatabase/serverless` `sql` directly.
   - **Impact**: `"SiteConfig"` table is created lazily via `CREATE TABLE IF NOT EXISTS` in `saveSiteConfig()` instead of being tracked in `prisma/schema.prisma`.
   - **Plan**: Keep `prisma/schema.prisma` synchronized with all tables (including `SiteConfig`) for schema clarity and future migrations.

---

## Low Priority

7. **JavaScript without TypeScript**
   - **Where**: Entire `app/`, `components/`, `lib/` codebase uses `.js`/`.jsx`.
   - **Impact**: No compile-time type checking for `SiteConfig`, TMDB payloads, or `VideoSource` contracts.
   - **Plan**: Introduce JSDoc type definitions or incremental TypeScript migration for `lib/` modules first.
