---
name: nextjs-performance
description: >-
  Next.js 16 App Router and Cloudflare OpenNext performance standards for
  CrescentMoon. Use when modifying pages, API routes, data fetching, caching, or bundles.
---

# Next.js Performance (CrescentMoon)

## Architecture & Rendering
- Stack: **Next.js 16** (`^16.2.9`, App Router, JS/JSX with `@/*` alias) and **React 18** (`18.3.1`).
- Default to **Server Components** in `app/`. Keep `"use client"` boundaries as small leaf components.
- Lazy-load non-critical client widgets with `next/dynamic` (as done for `PopupDeveloperFeedback` in `app/layout.js`).

## Data Fetching & Deduplication
- **Server Components & Route Handlers**: Fetch TMDB data exclusively via `lib/tmdb.js` (`getTrendingAll`, `getMovieDetails`, `getTvDetails`, `getSeasonDetails`, `getEpisodeBundle`, `getPopularMovies`, `getTrendingMedia`). Wrap calls in `try/catch` with safe fallbacks (`[]`).
- Rely on `lib/tmdb.js` built-ins: `React.cache()` (deduplicates `generateMetadata` + page render), `inFlightRequests` Map, `append_to_response`, and bounded retries.
- **Client Components**: Never call `api.themoviedb.org` directly or read `NEXT_PUBLIC_TMDB_API_KEY`. Call `/api/tmdb/search`, `/api/tmdb/discover`, or `/api/tmdb/details` with `AbortController` and debouncing.

## Caching & Invalidation
- Use `unstable_cache` with explicit `tags` and `revalidate` TTLs for shared Neon reads (`lib/site-config.js` tag `"site-config"`, `lib/video-sources.js` tag `"video-sources"`).
- Invalidate immediately on admin mutations via `revalidateTag(...)` and `revalidatePath("/", "layout")`.
- Set `Cache-Control` (`s-maxage` + `stale-while-revalidate`) on public `/api/tmdb/*` routes.
- Never CDN-cache user-specific state (watch progress, favorites, server choice stay in `localStorage`/`zustand`) or `/abmin` (`export const dynamic = "force-dynamic"`).

## Assets, Bundles & OpenNext Compatibility
- `next.config.js` sets `images: { unoptimized: true }` for Cloudflare Workers—still provide explicit `width`/`height` or `sizes` and `loading="lazy"` on offscreen images.
- Keep `experimental.optimizePackageImports` (`lucide-react`, `framer-motion`, `react-icons`) effective by avoiding barrel-import bloat.
- Respect dual targets: **Cloudflare Workers** (`@opennextjs/cloudflare`, `wrangler.jsonc` with `nodejs_compat`, `open-next.config.ts`) and **Vercel** (`VERCEL=1`).
- Keep `middleware.js` `matcher` scoped to `["/abmin/:path*"]` so it never runs on public pages or static assets.

## Verification
- After performance changes, verify rather than assuming: run `npm test`, `VERCEL=1 npm run build`, and `npm run preview` (OpenNext), and check bundle output and response `Cache-Control` headers.
