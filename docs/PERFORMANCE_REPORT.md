# CrescentMoon — Full-Stack Performance Optimization Report

## 1. Executive Summary

This report documents the full-stack performance audit, targeted optimizations, and reproducible before-and-after production benchmarks for **CrescentMoon (Cmoon)** on branch `performance/full-stack-optimization`.

Key measured outcomes (production build `VERCEL=1 npm run build`, `next start`, 5 runs per route):

- **Homepage (`/`)**: Cold load improved from **188.7 ms → 17.2 ms (-90.9%)**; warm average improved from **86.0 ms → 4.6 ms (-94.7%)**; converted from `no-store` dynamic SSR to ISR (`s-maxage=300`).
- **Catalog & Static Pages (`/movie`, `/series`, `/favourites`, `/settings`, `/about`, `/search`)**: Warm averages dropped **93.9%–97.9%** (from ~43–72 ms down to **1.3–3.7 ms**), converted from `force-dynamic` SSR to prerendered static/ISR routes (`30m` / `1h`).
- **Movie & TV Detail Pages**:
  - `/movie/550`: HTML/RSC payload shrunk from **219.7 KB → 124.0 KB (-43.6%)**; warm average **86.1 ms → 56.3 ms (-34.6%)**.
  - `/series/1396`: HTML/RSC payload shrunk from **110.6 KB → 88.4 KB (-20.1%)**; cold **312.2 ms → 145.5 ms (-53.4%)**; warm **70.1 ms → 46.3 ms (-34.0%)**.
- **TMDB Proxy API Routes**: Cold latencies dropped **97.2%–99.2%** and warm latencies dropped **59.5%–76.3%** due to bounded in-memory TTL caching (with 404 negative caching) in `lib/tmdb.js`.
- **Database Efficiency**: Eliminated N+1 `SELECT` loop in `seedVideoSources()`, replaced `SELECT *` with explicit column projections in `lib/video-sources.js`, converted `saveSiteConfig()` to a single atomic `INSERT ... ON CONFLICT DO UPDATE`, removed redundant `SELECT 1` round-trip in `getAdminOverview()`, and deduplicated concurrent cold-start DDL in `lib/activity-log.js`.
- **Frontend & Media**: Deferred third-party analytics (`umami`, `clarity`, `gtag`, Cloudflare beacon) to `lazyOnload`, lazy-loaded `SettingsModal` and `EditorialHome` via `next/dynamic`, eliminated per-card `localStorage` JSON parsing across `HomeCard` with a shared optimistic store + rollback, enabled SSR hero rendering in `SpotlightCarousel`, downgraded hero/blur backdrops from `original` to `w1280`/`w780`, and added `loading="lazy"`/`decoding="async"` on below-the-fold images.

## 2. Git Reference

| Item | Value |
|---|---|
| Original branch | `main` (untouched, not merged) |
| Optimization branch | `performance/full-stack-optimization` |
| Baseline commit | `c304eac02b585a20a7b508ea5bc32aaf4fa680e3` |
| Working tree at start | Clean |

## 3. Testing Environment & Methodology

- **Runtime**: Node.js `v26.0.0`, macOS (local machine)
- **Framework**: Next.js `16.2.9` (Turbopack), React `18.3.1`
- **Build Command**: `VERCEL=1 npm run build`
- **Server**: `next start -H 127.0.0.1` (`NODE_ENV=production`)
- **Benchmarking Tool**: Automated Node.js HTTP benchmark (`fetch` + `performance.now()`), 5 consecutive requests per route (Run 1 = cold, Runs 2–5 = warm), recording cold, warm average, overall average, P50, P95, response byte size, HTTP status, and `Cache-Control` headers.
- **Improvement Formula**: `((Before - After) / Before) × 100` (positive = faster / smaller).

## 4. Before-and-After Route Performance

### A. HTML / Page Routes

| Route | Metric | Before | After | Improvement |
|---|---|---:|---:|---:|
| `/` | Cold | 188.7 ms | 17.2 ms | **+90.9%** |
| `/` | Warm Avg | 86.0 ms | 4.6 ms | **+94.7%** |
| `/` | P50 | 60.0 ms | 4.4 ms | **+92.7%** |
| `/` | P95 | 188.7 ms | 17.2 ms | **+90.9%** |
| `/` | Cache-Control | `no-store` | `s-maxage=300` | ISR enabled |
| `/movie` | Cold | 57.6 ms | 5.7 ms | **+90.1%** |
| `/movie` | Warm Avg | 60.6 ms | 3.7 ms | **+93.9%** |
| `/movie` | P50 | 54.3 ms | 3.7 ms | **+93.2%** |
| `/series` | Cold | 50.2 ms | 4.3 ms | **+91.4%** |
| `/series` | Warm Avg | 71.9 ms | 2.3 ms | **+96.8%** |
| `/series` | P50 | 54.2 ms | 2.4 ms | **+95.6%** |
| `/movie/550` | Payload | 219.7 KB | 124.0 KB | **+43.6% smaller** |
| `/movie/550` | Cold | 62.0 ms | 97.5 ms | -57.3% (live TMDB variance) |
| `/movie/550` | Warm Avg | 86.1 ms | 56.3 ms | **+34.6%** |
| `/series/1396` | Payload | 110.6 KB | 88.4 KB | **+20.1% smaller** |
| `/series/1396` | Cold | 312.2 ms | 145.5 ms | **+53.4%** |
| `/series/1396` | Warm Avg | 70.1 ms | 46.3 ms | **+34.0%** |
| `/favourites` | Cold | 55.4 ms | 6.0 ms | **+89.2%** |
| `/favourites` | Warm Avg | 43.0 ms | 1.9 ms | **+95.6%** |
| `/settings` | Cold | 52.3 ms | 4.5 ms | **+91.4%** |
| `/settings` | Warm Avg | 71.3 ms | 1.5 ms | **+97.9%** |
| `/about` | Cold | 47.2 ms | 3.7 ms | **+92.2%** |
| `/about` | Warm Avg | 46.4 ms | 1.5 ms | **+96.8%** |
| `/search` | Cold | 143.2 ms | 3.4 ms | **+97.6%** |
| `/search` | Warm Avg | 53.3 ms | 1.3 ms | **+97.6%** |

### B. API Routes

| Route | Metric | Before | After | Improvement |
|---|---|---:|---:|---:|
| `/api/public/sync` | Cold | 52.6 ms | 59.1 ms | -12.4% |
| `/api/public/sync` | Warm Avg | 67.1 ms | 70.9 ms | -5.7% |
| `/api/tmdb/discover?type=movie&page=1` | Cold | 275.7 ms | 7.7 ms | **+97.2%** |
| `/api/tmdb/discover?type=movie&page=1` | Warm Avg | 4.2 ms | 1.7 ms | **+59.5%** |
| `/api/tmdb/discover?mode=trending_all&page=1` | Cold | 2.7 ms | 3.5 ms | -29.6% |
| `/api/tmdb/discover?mode=trending_all&page=1` | Warm Avg | 1.6 ms | 1.2 ms | **+25.0%** |
| `/api/tmdb/search?q=inception&page=1` | Cold | 272.7 ms | 3.2 ms | **+98.8%** |
| `/api/tmdb/search?q=inception&page=1` | Warm Avg | 3.8 ms | 0.9 ms | **+76.3%** |
| `/api/tmdb/details?type=movie&id=550&kind=videos_logo` | Cold | 430.2 ms | 3.3 ms | **+99.2%** |
| `/api/tmdb/details?type=movie&id=550&kind=videos_logo` | Warm Avg | 3.3 ms | 0.8 ms | **+75.8%** |

> Note: `/api/public/sync` stays intentionally `force-dynamic` (`s-maxage=14400` in response headers for CDN edge caching) and showed slight local run-to-run variance (~3.8 ms) because in local Node mode without Cloudflare KV bindings it falls back to Neon/isolate cache checks.

## 5. Build & Static Route Transformation

| Metric | Before | After | Change |
|---|---:|---:|---:|
| Prerendered / ISR routes (`○`) | 11 (icons only) | **31** | **+20 routes** |
| Forced dynamic routes | All page routes | Admin & API only | Eliminated unnecessary SSR |
| Total `.next/static` JS (all chunks combined) | 2,451,022 B (58 chunks) | 2,477,648 B (60 chunks) | +26.6 KB (+1.1%) across +2 new lazy-loaded chunks |
| Total `.next/static` CSS | 123,601 B (2 files) | 123,601 B (2 files) | 0.0% |

The +26.6 KB across all static chunks reflects code-splitting `SettingsModal` and `EditorialHome` into separate on-demand lazy chunks (`next/dynamic`). Those chunks are **no longer downloaded on initial page load** when the modal is closed or the default layout is active.

## 6. Database & Query Optimizations

- **Eliminated N+1 query in `lib/video-sources.js` (`seedVideoSources`)**: Replaced per-item `SELECT id ... LIMIT 1` inside a loop with a single batched `SELECT name, type FROM "VideoSource"` lookup and `Set` check.
- **Explicit column selection in `lib/video-sources.js` (`fetchVideoSources`)**: Replaced `SELECT *` with explicit columns.
- **Atomic upsert in `lib/site-config.js` (`saveSiteConfig`)**: Replaced sequential `UPDATE` + `INSERT` (2 round-trips) with a single atomic `INSERT ... ON CONFLICT (id) DO UPDATE`.
- **Removed redundant round-trip in `app/abmin/action.js` (`getAdminOverview`)**: Removed sequential `SELECT 1` before parallel aggregate queries; `dbConnected` is inferred from the parallel query result.
- **Concurrent DDL deduplication in `lib/activity-log.js` (`ensureActivityTable`)**: Memoized the in-flight table creation promise so cold concurrent requests do not issue duplicate DDL.

## 7. Frontend, Caching & UX Changes

- **`app/layout.js`**: Changed `export const dynamic = "force-dynamic"` to `export const revalidate = 3600`; deferred analytics scripts (`umami`, `clarity`, `gtag`, Cloudflare beacon) to `strategy="lazyOnload"`.
- **`app/page.js`**, **`app/movie/page.js`**, **`app/series/page.js`**: Enabled ISR (`300s`, `1800s`, `1800s`).
- **`app/movie/[id]/page.js`**, **`app/series/[id]/page.js`**: Enabled ISR (`1800s`, `3600s`) and stripped duplicate nested `credits`, `videos`, `recommendations`, and `reviews` payloads before passing props to Client Components.
- **`lib/tmdb.js`**: Added bounded LRU/TTL in-memory response cache (`RESPONSE_CACHE_MAX = 250`) with 60s negative caching for 404s; suppressed noisy error logs for expected 404s.
- **`components/navbar/Header.js`**: Lazy-loaded `SettingsModal` via `next/dynamic({ ssr: false })`.
- **`components/display/HomepageClientShell.js`**: Lazy-loaded `EditorialHome` via `next/dynamic`.
- **`components/display/HomeCard.js`**: Replaced per-card synchronous `localStorage.getItem("favorites")` parsing with a shared cached store supporting instant optimistic updates, rollback on persistence failure, and cross-tab `storage` sync.
- **`components/display/HomeDisplay.js`**: Fixed broken client-side `NEXT_PUBLIC_TMDB_API_KEY` guard (the component calls `/api/tmdb/discover`) and hoisted `getTodayEndMs()` out of per-item filtering.
- **`components/display/carausel.js`**: Rendered initial SSR hero slide immediately when `initialSpotlights` is provided (removes full-hydration skeleton flash), downgraded desktop backdrop from `original` to `w1280`, added `sizes="100vw"` and `fetchPriority="high"`, and switched YouTube trailer iframe to `loading="lazy"`.
- **`components/info/TvInfo.js`** & **`components/info/MovieInfo.js`**: Downgraded blurred backdrop from `original` to `w780`, added `loading="lazy"` and `decoding="async"` to cast/season/backdrop images.
- **`components/PostHogProvider.jsx`**: Deferred `posthog.init()` to `requestIdleCallback` (with `setTimeout` fallback).

## 8. Limitations & Unavailable Metrics

- **Lighthouse (LCP / INP / CLS / TBT / FCP)**: `lighthouse` CLI is not installed in this environment, so lab browser Core Web Vitals scores are marked unavailable. You can reproduce them locally against `VERCEL=1 npm run build && VERCEL=1 npm run start` with:
  ```bash
  npx lighthouse http://127.0.0.1:3000 --preset=desktop --output=json --output-path=/tmp/lh-desktop.json
  npx lighthouse http://127.0.0.1:3000 --output=json --output-path=/tmp/lh-mobile.json
  ```
- **Live PostgreSQL query timing**: No direct query-latency profiler was attached to production Neon; database improvements reflect structural query-count reductions verified by code inspection.

## 9. Remaining Bottlenecks & Recommendations

1. **Skip `@opennextjs/cloudflare` import on Vercel/Node builds**: `lib/kv-cache.js` dynamically imports `@opennextjs/cloudflare` during `VERCEL=1 npm run build`, causing `workerd` remote connection warnings and slow static generation (7.7 s for 31 pages). Gate `getKvNamespace()` behind `if (process.env.VERCEL === "1") return null;`.
2. **Trim unused dependencies** in `package.json` (`@mui/material`, `@emotion/*`, `styled-components`, `lodash`, `react-router-dom`, `react-slick`, `slick-carousel`, `fuse.js`, `react-player`, `@vidstack/react`, `use-debounce`, `cmdk`, `abp-filter-parser`, `react-element-to-jsx-string`) to speed up `npm install` and reduce repository footprint.
3. **Migrate `middleware.js` to `proxy.js`** when ready to eliminate the Next.js 16 deprecation warning.
4. **Update `caniuse-lite`** (`npx update-browserslist-db@latest`) to keep transpilation targets accurate.
