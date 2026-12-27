# Crescent Moon — Database Guide

## Connection & Driver

- **Provider**: Neon PostgreSQL (`@neondatabase/serverless`).
- **Client (`lib/db.js`)**: Exports a singleton HTTP `neon(process.env.DATABASE_URL)` client (`sql`), avoiding persistent TCP connection pool exhaustion in serverless/edge isolates.

## Tables

Defined in `prisma/schema.prisma` and/or created via SQL:
- **`Feedback`**: `id`, `type` (`"review" | "bug" | "feature"`), `rating`, `message`, `email`, `createdAt`.
- **`PageView`**: `id`, `path`, `visitorId`, `createdAt` (indexed on `createdAt` and `path`).
- **`VideoSource`**: `id`, `name`, `url`, `params`, `type` (`"movie" | "tv"`), `priority`, `active`, `icon`, `features` (JSON), `description`, `download`, `parseUrl`, `paramStyle`, `createdAt`, `updatedAt`.
- **`SiteConfig`**: `id` (`'default'`), `config` (JSONB), `updatedAt`.

## Query Conventions

- Always select explicit columns rather than `SELECT *` where practical.
- Always bound list queries with `LIMIT` (e.g., `getFeedback(limit = 100)` capped at 500).
- Never store per-request analytics or high-frequency playback progress ticks in PostgreSQL; playback progress is buffered in browser `localStorage`.
- Avoid destructive migrations (`DROP TABLE`, `TRUNCATE`) without an explicit backup and rollback plan.
