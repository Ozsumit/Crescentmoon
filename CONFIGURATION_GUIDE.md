# Crescent Moon — Configuration Guide

## Configuration Categories

1. **System Configuration (Environment Variables)**
   - `DATABASE_URL`: Neon PostgreSQL connection string.
   - `TMDB_API_KEY` (or `NEXT_PUBLIC_TMDB_API_KEY` fallback): Server-side TMDB v3 API key used by `lib/tmdb.js`.
   - `ADMIN_PASSWORD`: Password required for `/login` and `/abmin` cookie authentication (`admin_token`).
   - `NEXT_PUBLIC_SITE_URL`: Canonical base URL used for SEO metadata.
   - `VERCEL`: Set to `"1"` on Vercel builds to skip `initOpenNextCloudflareForDev()` in `next.config.js`.

2. **Application Configuration (`lib/site-config.js` → `"SiteConfig"` table)**
   Managed from `/abmin` (`AdminDashboard.js`) and cached via `unstable_cache` (`tags: ["site-config"]`, 1-hour TTL):
   - **`general`**: `siteName`, `shortName`, `siteDescription`, `seoTitleTemplate`, `maintenanceMode`, `maintenanceMessage`, `announcementEnabled`, `announcementText`, `announcementLink`, and `featureFlags` (`enableSearch`, `enableFavorites`, `enableContinueWatching`, `enableFeedback`, `enableAdNotice`).
   - **`visual`**: `logoUrl`, `accentColor`, nav visibility toggles, `footerTagline`, `socialLinks`.
   - **`homepage`**: `sections` (ordered list with `visible` and `itemLimit`), `featuredMovieIds`, `featuredTvIds`, `featuredAnimeIds`, `spotlightIds`, `hiddenTmdbIds`, `manualCollections`.
   - **`player`**: `autoplay`, `autoplayNextEpisode`, `introSkipping`, `defaultMovieServer`, `defaultTvServer`.

3. **User Configuration (`localStorage`)**
   - Watch progress (`continueWatching`), favorites (`favorites`), and theme/cursor preferences (`components/settings-store.js`) are stored locally in the browser.
