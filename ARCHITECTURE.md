# Crescent Moon — Architecture

## Overview
Crescent Moon is built on **Next.js 16 (App Router)** with **React 18**, **Tailwind CSS**, **Neon PostgreSQL** (`@neondatabase/serverless`), and **TMDB** for media metadata. It supports dual deployment targets: **Vercel** and **Cloudflare Workers** via `@opennextjs/cloudflare`.

## Core Layers

### 1. Database Layer (`lib/db.js`, `lib/video-sources.js`, `lib/site-config.js`)
- **Singleton Neon HTTP Client (`lib/db.js`)**: Reuses a single `neon(DATABASE_URL)` client per isolate and records query/error telemetry in `lib/metrics.js`.
- **Video Sources (`lib/video-sources.js`)**: Selects only required columns from `"VideoSource"`, wrapped in `unstable_cache` with tag `"video-sources"` and 1-hour revalidation.
- **Site Configuration (`lib/site-config.js`)**: Stores branding, homepage section ordering/visibility, featured TMDB IDs, feature flags, and player defaults in a single `"SiteConfig"` JSONB row (`id = 'default'`), cached via `unstable_cache` (`tags: ["site-config"]`, 1-hour TTL) with automatic fallback to `DEFAULT_SITE_CONFIG`.

### 2. Centralized TMDB Layer (`lib/tmdb.js` & `app/api/tmdb/*`)
- **`lib/tmdb.js`**: Centralizes all server-side TMDB requests with:
  - `React.cache()` for per-request deduplication between `generateMetadata` and page rendering.
  - In-flight promise deduplication (`inFlightRequests` Map) across concurrent callers.
  - 8-second request timeout (`AbortController`) and bounded exponential backoff retries (max 2 retries on `429` / `5xx`).
  - `append_to_response` for movie, series, and episode bundles.
- **API Routes**:
  - `GET /api/tmdb/search`: Validated, rate-limited (30 req / 10s per IP), CDN-cached (`s-maxage=300`) multi-search endpoint.
  - `GET /api/tmdb/discover`: Cached (`s-maxage=900`) discover/trending endpoint for genre, provider, and pagination queries.
  - `GET /api/tmdb/details`: Cached (`s-maxage=3600`) endpoint for lazy-loaded trailers, logos, season episodes, and similar titles.

### 3. Authentication & Admin (`lib/admin-auth.js`, `app/api/admin/*`, `app/abmin/*`)
- `POST /api/admin/login` and `POST /api/admin/logout` issue/clear an `HttpOnly`, `SameSite=Strict` `admin_token` cookie.
- `middleware.js` uses `matcher: ["/abmin/:path*"]` so middleware never executes on static assets or public routes.
- All Server Actions in `app/abmin/action.js` enforce `await requireAdmin()` before reading or mutating Neon data.

### 4. Client Playback & Search
- **Watch Progress (`MovieInfo.js`, `EpisodeInfo.js`)**: Buffers playback progress in memory, writes to `localStorage` at most once every 30 seconds during active playback, and flushes on `pause`, `ended`, `visibilitychange` (`hidden`), `pagehide`, and unmount.
- **Search (`components/searchbar.js`, `app/search/page.js`)**: Uses 280ms debouncing, `AbortController` cancellation, and client-side memoized caching against `/api/tmdb/search`.
