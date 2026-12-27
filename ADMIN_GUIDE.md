# Crescent Moon — Admin Guide

## Accessing the Admin Panel
1. Navigate to `/login` (or `/abmin`, which automatically rewrites to `/login` when unauthenticated).
2. Enter the `ADMIN_PASSWORD` configured in your environment variables.
3. Authentication sets an `HttpOnly`, `SameSite=Strict` session cookie valid for 7 days. Every admin Server Action verifies this cookie on the server.

## Dashboard Tabs

### 1. Overview
- **Video Sources**: Total and active Movie/TV streaming sources from cached DB aggregates.
- **User Feedback**: Total feedback submissions.
- **TMDB Cache Hit Rate & DB Queries**: Live telemetry from the active serverless isolate.
- **Application Health**: Connection status for Neon PostgreSQL, TMDB API, and Maintenance Mode.

### 2. Homepage & Content
- **Homepage Sections**: Reorder sections (`Spotlight`, `Top 10 Today`, `Continue Watching`, `Trending Now`) via drag-and-drop or up/down arrows, toggle visibility, customize titles/descriptions, and set item limits.
- **Layout Preview**: Live preview of active section order before saving.
- **Curated & Hidden TMDB IDs**: Override Spotlight items (`movie:550, tv:1399`), set Featured Movie/TV/Anime IDs, hide specific TMDB IDs, and manage Manual Collections.

### 3. Visual & General
- **Branding & SEO**: Site Name, Short Name, SEO Site Description, Custom Logo URL, Default Accent Color, Footer Tagline.
- **Navigation Visibility**: Toggle `Home`, `Movies`, `Series`, and `Favorites` links in the header.
- **Announcement Banner**: Enable a floating announcement banner with optional link.
- **Maintenance Mode**: Toggle maintenance mode and customize the maintenance message.
- **Feature Flags**: Enable/disable Search, Favorites, Continue Watching, Feedback popup, and Adblocker Notice.

### 4. Player & Sources
- **Default Player Settings**: Configure Default Movie/TV Server names, Autoplay, Autoplay Next Episode, and Intro Skipping.
- **Video Sources Management**: Add, edit, prioritize, toggle active status, test in sandbox preview, or delete Movie and TV embed sources.

### 5. Feedback
- Review user-submitted Reviews, Bug Reports, and Feature Ideas, and delete entries as needed.
