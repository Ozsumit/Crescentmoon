# Crescent Moon — Development Guide

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (and `/abmin` for the Admin Dashboard, protected by `ADMIN_PASSWORD` via `/login`).

## Project Conventions

- **Server Components & Pages (`app/`)**: Fetch TMDB data exclusively through `lib/tmdb.js` (`getTrendingAll`, `getMovieDetails`, `getTvDetails`, `getSeasonDetails`, `getEpisodeBundle`, `getPopularMovies`, `getTrendingMedia`). Wrap fetches in `try/catch` with safe fallbacks (`[]`) so pages degrade gracefully if TMDB is unreachable.
- **Client Components (`components/`)**: Never call `api.themoviedb.org` directly or read `NEXT_PUBLIC_TMDB_API_KEY`. Use `/api/tmdb/search`, `/api/tmdb/discover`, and `/api/tmdb/details`.
- **Admin Mutations (`app/abmin/action.js`)**: Every server action that reads or mutates admin data must call `await requireAdmin()` from `lib/admin-auth.js`.
- **Accessibility & Motion**: Global `prefers-reduced-motion` rules live in `app/globals.css` and `<MotionConfig reducedMotion="user">` wraps the app in `components/themewrappr.jsx`.

## Running Tests & Builds

```bash
# Run unit tests
npm test

# Production build (Vercel / Node)
VERCEL=1 npm run build

# Cloudflare Workers preview / deploy
npm run preview
```
