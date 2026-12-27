---
name: database-safety
description: >-
  Neon PostgreSQL and Prisma 7 database safety standards for CrescentMoon. Use
  when writing SQL queries, server actions, API routes, or schema migrations.
---

# Database Safety (CrescentMoon)

## Connection & Architecture
- Database: **Neon PostgreSQL** via `@neondatabase/serverless` HTTP client (`sql` singleton exported from `lib/db.js`), alongside `prisma/schema.prisma` and `@prisma/adapter-neon` (`^7.8.0`).
- Always import `sql` from `@/lib/db`. Never create per-request `pg` TCP pools or new `neon(...)` clients in routes or components.

## Reuse Data-Access Utilities
- Use existing server modules instead of duplicating SQL in pages or components:
  - `lib/video-sources.js` (`getVideoSources`, `saveVideoSource`, `deleteVideoSource`)
  - `lib/site-config.js` (`getSiteConfig`, `saveSiteConfig`)
  - `app/abmin/action.js` (admin server actions)

## Authorization & Input Validation
- **Server-side auth**: Every admin Server Action (`app/abmin/action.js`) and `/api/admin/*` route must call `await requireAdmin()` (or `verifyAdminSession()`) from `lib/admin-auth.js` before any DB read or write. Never rely on client UI or middleware alone.
- **Validation**: Validate and coerce all mutation inputs before querying (check required fields, string lengths, integer bounds, and allowlisted enums like `"movie" | "tv"` or `"review" | "bug" | "feature"`).
- **Parameterized queries**: Always use `sql` tagged template interpolation (``sql`...WHERE id = ${id}` ``). Never concatenate user input into SQL strings.

## Query Efficiency & Transactions
- Prevent N+1 queries: select explicit columns (avoid `SELECT *` on large tables), bound list queries with `LIMIT` (e.g., `Math.min(..., 500)`), and aggregate in SQL.
- Never write high-frequency playback ticks or per-request telemetry to PostgreSQL; watch progress is buffered in browser `localStorage`.
- Use `sql.transaction([...])` or atomic single-statement upserts (`INSERT ... ON CONFLICT DO UPDATE`) for multi-step dependent writes.

## Migrations & Credential Hygiene
- Require additive, backward-compatible migrations. Never run `DROP TABLE`, `TRUNCATE`, or destructive column drops without an explicit backup and rollback plan.
- Never log, serialize to client responses, or commit `DATABASE_URL`, `ADMIN_PASSWORD`, or `TMDB_API_KEY`.
