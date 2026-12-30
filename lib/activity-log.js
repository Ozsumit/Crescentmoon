import { sql } from "@/lib/db";
import { createId } from "@paralleldrive/cuid2";

let tableEnsured = false;
let ensureTablePromise = null;

async function ensureActivityTable() {
  if (tableEnsured || !process.env.DATABASE_URL) return;
  if (ensureTablePromise) return ensureTablePromise;
  ensureTablePromise = (async () => {
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS "AdminActivityLog" (
          id TEXT PRIMARY KEY,
          action TEXT NOT NULL,
          "entityType" TEXT NOT NULL,
          "entityId" TEXT,
          summary TEXT NOT NULL,
          details JSONB,
          "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS "AdminActivityLog_createdAt_idx"
        ON "AdminActivityLog" ("createdAt" DESC)
      `;
      tableEnsured = true;
    } catch (err) {
      console.error("Failed to ensure AdminActivityLog table:", err.message);
    } finally {
      ensureTablePromise = null;
    }
  })();
  return ensureTablePromise;
}

/**
 * Record an administrative mutation without leaking sensitive fields.
 */
export async function recordAdminActivity({
  action,
  entityType,
  entityId = null,
  summary,
  details = null,
}) {
  if (!process.env.DATABASE_URL) return null;
  try {
    await ensureActivityTable();
    const id = createId();
    const safeSummary = String(summary || "").slice(0, 300);
    await sql`
      INSERT INTO "AdminActivityLog" (id, action, "entityType", "entityId", summary, details, "createdAt")
      VALUES (
        ${id},
        ${String(action || "update").slice(0, 64)},
        ${String(entityType || "system").slice(0, 64)},
        ${entityId ? String(entityId).slice(0, 128) : null},
        ${safeSummary},
        ${details ? JSON.stringify(details) : null}::jsonb,
        NOW()
      )
    `;
    return id;
  } catch (err) {
    console.error("Failed to record admin activity:", err.message);
    return null;
  }
}

export async function getAdminActivityLogs({ limit = 50, entityType = "" } = {}) {
  if (!process.env.DATABASE_URL) return [];
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  try {
    await ensureActivityTable();
    if (entityType && entityType !== "all") {
      return await sql`
        SELECT id, action, "entityType", "entityId", summary, details, "createdAt"
        FROM "AdminActivityLog"
        WHERE "entityType" = ${entityType}
        ORDER BY "createdAt" DESC
        LIMIT ${safeLimit}
      `;
    }
    return await sql`
      SELECT id, action, "entityType", "entityId", summary, details, "createdAt"
      FROM "AdminActivityLog"
      ORDER BY "createdAt" DESC
      LIMIT ${safeLimit}
    `;
  } catch (err) {
    console.error("Failed to fetch admin activity logs:", err.message);
    return [];
  }
}
