# Crescent Moon — Caching Strategy

## Layered Caching Model

| Layer | Mechanism | Scope |
| --- | --- | --- |
| **1. Request-Level** | `React.cache()` + `inFlightRequests` Map in `lib/tmdb.js` | Deduplicates identical calls within a single SSR render (`generateMetadata` + page component) and concurrent requests. |
| **2. Application-Level** | `unstable_cache` (`lib/video-sources.js`, `lib/site-config.js`) + `next: { revalidate }` (`lib/tmdb.js`) | Caches Neon DB reads (`VideoSource`, `SiteConfig`, `Feedback`, `AdminDbStats`) and TMDB API responses across requests. |
| **3. CDN / Edge** | `Cache-Control` headers on `/api/tmdb/*` and `/_next/static/*` | Offloads repeat search, discover, and trailer/logo lookups to Vercel Edge / Cloudflare CDN. |
| **4. Client-Side** | In-memory `Map` caches in `HomeDisplay` (5m TTL) and `SearchBar` | Eliminates repeat network calls when switching tabs, pages, or repeating search queries. |

## Cache Durations (TTLs)

- **Site Configuration (`site-config`)**: `3600s` (1 hour), invalidated immediately on admin save via `revalidateTag("site-config")` and `revalidatePath("/", "layout")`.
- **Video Sources (`video-sources`)**: `3600s` (1 hour), invalidated immediately on admin save/delete via `revalidateTag("video-sources")` and `revalidatePath("/", "layout")`.
- **Admin Feedback & DB Stats (`feedback`, `admin-db-stats`)**: `300s` (5 minutes), invalidated on feedback deletion via `revalidateTag("feedback")`.
- **TMDB Trending / Popular / Series / Episode / Spotlight**: `3600s` (1 hour).
- **TMDB Movie Details**: `1800s` (30 minutes).
- **TMDB Trailers & Logos (`/api/tmdb/details?kind=videos_logo`)**: `86400s` (24 hours) server-side + `s-maxage=3600, stale-while-revalidate=7200` CDN.
- **TMDB Discover (`/api/tmdb/discover`)**: `900s`–`1800s` server-side + `s-maxage=900, stale-while-revalidate=1800` CDN.
- **TMDB Search (`/api/tmdb/search`)**: `300s` server-side + `s-maxage=300, stale-while-revalidate=600` CDN.

## Cache Isolation & Security
- User-specific data (watch progress, favorites, server preferences) is stored client-side in `localStorage` / `zustand` and is **never** cached in public CDN responses.
- Admin routes (`/abmin`) use `export const dynamic = "force-dynamic"` and require `HttpOnly` cookie verification.
