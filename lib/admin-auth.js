import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import { getKvNamespace } from "@/lib/kv-cache";
import {
  constantTimeEqual,
  createAdminSessionToken,
  verifyAdminSessionToken,
  hashPassword,
  verifyPasswordHash,
} from "@/lib/admin-session";

const ADMIN_AUTH_KV_KEY = "cmoon:admin-auth:v1";

export async function verifyAdminSession() {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret) return false;

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("admin_token")?.value;
    if (!token) return false;
    return await verifyAdminSessionToken(token, secret);
  } catch {
    return false;
  }
}

export async function requireAdmin() {
  const ok = await verifyAdminSession();
  if (!ok) {
    throw new Error("Unauthorized: Admin authentication required.");
  }
}

async function getStoredAdminAuthRecord() {
  // 1. Check Workers KV first (0 Neon DB queries)
  try {
    const kv = await getKvNamespace();
    if (kv) {
      const kvRec = await kv.get(ADMIN_AUTH_KV_KEY, "json");
      if (kvRec && kvRec.salt && kvRec.hash) {
        return kvRec;
      }
    }
  } catch {
    // Ignore KV errors and fall back to Neon
  }

  // 2. Fallback to Neon PostgreSQL
  if (!process.env.DATABASE_URL) return null;
  try {
    const rows = await sql`
      SELECT salt, hash, "updatedAt"
      FROM "AdminAuth"
      WHERE id = 'default'
      LIMIT 1
    `;
    if (!rows || rows.length === 0) return null;
    return rows[0];
  } catch {
    return null;
  }
}

export async function hasCustomAdminPassword() {
  const rec = await getStoredAdminAuthRecord();
  return Boolean(rec?.salt && rec?.hash);
}

/**
 * Verify a login password against the custom DB/KV hash if set,
 * or against process.env.ADMIN_PASSWORD otherwise.
 */
export async function verifyAdminCredentials(candidate) {
  if (!candidate || typeof candidate !== "string") return false;
  const stored = await getStoredAdminAuthRecord();
  if (stored?.salt && stored?.hash) {
    return await verifyPasswordHash(candidate, stored);
  }

  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  return constantTimeEqual(candidate, expected);
}

/**
 * Persist a new custom admin password (salted PBKDF2 hash) in Neon + KV.
 */
export async function setCustomAdminPassword(newPassword) {
  const { salt, hash } = await hashPassword(newPassword);

  if (process.env.DATABASE_URL) {
    await sql`
      CREATE TABLE IF NOT EXISTS "AdminAuth" (
        id TEXT PRIMARY KEY,
        salt TEXT NOT NULL,
        hash TEXT NOT NULL,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `;

    const updated = await sql`
      UPDATE "AdminAuth"
      SET salt = ${salt}, hash = ${hash}, "updatedAt" = NOW()
      WHERE id = 'default'
      RETURNING id
    `;
    if (updated.length === 0) {
      await sql`
        INSERT INTO "AdminAuth" (id, salt, hash, "updatedAt")
        VALUES ('default', ${salt}, ${hash}, NOW())
      `;
    }
  }

  try {
    const kv = await getKvNamespace();
    if (kv) {
      await kv.put(
        ADMIN_AUTH_KV_KEY,
        JSON.stringify({ salt, hash, updatedAt: new Date().toISOString() }),
      );
    }
  } catch {
    // Non-fatal if KV is not bound locally
  }
}

/**
 * Remove any custom password override so login falls back to ADMIN_PASSWORD env var.
 */
export async function clearCustomAdminPassword() {
  if (process.env.DATABASE_URL) {
    try {
      await sql`DELETE FROM "AdminAuth" WHERE id = 'default'`;
    } catch {
      // Ignore if table does not exist
    }
  }
  try {
    const kv = await getKvNamespace();
    if (kv) {
      await kv.delete(ADMIN_AUTH_KV_KEY);
    }
  } catch {
    // Ignore KV errors
  }
}

export async function mintAdminCookieToken() {
  const secret = process.env.ADMIN_PASSWORD;
  return await createAdminSessionToken(secret);
}
