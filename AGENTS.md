# Crescent Moon — Project Instructions

## Architecture
- **Framework**: Next.js 16 (`^16.2.9`, App Router, JS/JSX with `@/*` alias) and React 18 (`18.3.1`), styled with Tailwind CSS v3.
- **Database**: Neon PostgreSQL (`@neondatabase/serverless` HTTP singleton `sql` in `lib/db.js`, `@prisma/adapter-neon` v7, schema in `prisma/schema.prisma`).
- **Data & Config**: Server-side TMDB client in `lib/tmdb.js` (`React.cache()` + `inFlightRequests` deduplication); DB-backed cached modules in `lib/video-sources.js` and `lib/site-config.js`.
- **Admin & Auth**: Protected `/abmin` routes and server actions (`app/abmin/action.js`) verified via `requireAdmin()` (`lib/admin-auth.js`) and `HttpOnly` `admin_token` cookie; `middleware.js` is scoped strictly to `["/abmin/:path*"]`.
- **Client State**: User preferences, watch progress, and favorites live in browser `localStorage` and `zustand` (`components/settings-store.js`), never in PostgreSQL.

## Coding Conventions
- Default to Server Components in `app/`; keep `"use client"` boundaries small.
- Server pages/actions fetch TMDB via `lib/tmdb.js` with `try/catch` fallbacks; Client Components must call `/api/tmdb/*` routes rather than `api.themoviedb.org`.
- Reuse `lib/video-sources.js`, `lib/site-config.js`, and `lib/db.js` for all database access; validate inputs and call `await requireAdmin()` on all admin mutations.
- Keep `SKILL.md` guides in `.agents/skills/` (`ui-engineering`, `nextjs-performance`, `database-safety`) as the source of truth for detailed workflows.

## Design Rules
- Use semantic CSS-variable tokens (`bg-background`, `text-foreground`, `bg-card`, `border-border`, `text-primary`) backed by `SITE_THEMES` in `lib/themes.js` and `components/themewrappr.jsx`.
- Typography uses `Inter` (default) and `Space Grotesk` (`.font-display`).
- Reuse `components/ui/` (Radix UI), `lucide-react` icons, and `cn()` (`lib/utils.js`) before adding dependencies.
- Respect `<MotionConfig reducedMotion="user">` and `prefers-reduced-motion` (`app/globals.css`); keep interfaces minimalist, responsive, and accessible.

## Critical Deployment Constraints
- **Dual Targets**: Supports Vercel (`VERCEL=1`) and Cloudflare Workers via `@opennextjs/cloudflare` (`open-next.config.ts`, `wrangler.jsonc` with `nodejs_compat`).
- **Images**: `images.unoptimized: true` is required in `next.config.js` to avoid Cloudflare Worker resource errors.
- **Secrets**: Never expose or commit `DATABASE_URL`, `ADMIN_PASSWORD`, or `TMDB_API_KEY`.
- **CSP**: `next.config.js` defines global `Content-Security-Policy` headers; verify third-party embeds/sources against it.

## Important Commands
- `npm run dev` — Start local Next.js dev server (`http://localhost:3000`).
- `npm test` — Run unit tests (`node --test tests/*.test.mjs`).
- `npm run lint` — Run Next.js ESLint checks.
- `VERCEL=1 npm run build` — Production build for Vercel / Node (skips OpenNext dev bindings).
- `npm run preview` — Build and preview on Cloudflare Workers (`opennextjs-cloudflare`).
- `npm run deploy` — Build and deploy to Cloudflare Workers.
