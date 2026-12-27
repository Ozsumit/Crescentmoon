import { sql } from "@/lib/db";
import { recordMetric } from "@/lib/metrics";
import { unstable_cache, revalidateTag, revalidatePath } from "next/cache";
import {
  DEFAULT_SITE_CONFIG,
  validateSiteConfig,
  mergeConfig,
} from "@/lib/config-schema";
import { readPublicSnapshotFromKv } from "@/lib/kv-cache";

export { DEFAULT_SITE_CONFIG, validateSiteConfig, mergeConfig };

let cachedSchemaInfo = null;

async function resolveSiteConfigSchema() {
  if (cachedSchemaInfo) return cachedSchemaInfo;

  const cols = await sql`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'SiteConfig'
  `;

  if (!cols || cols.length === 0) {
    await sql`
      CREATE TABLE IF NOT EXISTS "SiteConfig" (
        id TEXT PRIMARY KEY,
        config JSONB NOT NULL,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `;
    cachedSchemaInfo = { keyCol: "id", valCol: "config", hasUpdatedAt: true };
    return cachedSchemaInfo;
  }

  const names = new Set(cols.map((c) => c.column_name));
  let keyCol = names.has("id") ? "id" : names.has("key") ? "key" : null;
  let valCol = names.has("config")
    ? "config"
    : names.has("value")
      ? "value"
      : names.has("data")
        ? "data"
        : null;

  if (!keyCol) {
    await sql`ALTER TABLE "SiteConfig" ADD COLUMN IF NOT EXISTS id TEXT`;
    keyCol = "id";
  }
  if (!valCol) {
    await sql`ALTER TABLE "SiteConfig" ADD COLUMN IF NOT EXISTS config JSONB`;
    valCol = "config";
  }

  const hasUpdatedAt = names.has("updatedAt") || names.has("updated_at");
  const updatedAtCol = names.has("updatedAt")
    ? "updatedAt"
    : names.has("updated_at")
      ? "updated_at"
      : null;

  cachedSchemaInfo = { keyCol, valCol, hasUpdatedAt, updatedAtCol };
  return cachedSchemaInfo;
}

async function fetchSiteConfigFromDb() {
  // 1. Prefer Workers KV compiled snapshot (0 Neon DB queries)
  const kvSnapshot = await readPublicSnapshotFromKv();
  if (kvSnapshot?.siteConfig) {
    return mergeConfig(kvSnapshot.siteConfig);
  }

  // 2. Fallback to Neon PostgreSQL
  if (!process.env.DATABASE_URL) {
    return DEFAULT_SITE_CONFIG;
  }
  try {
    const schema = await resolveSiteConfigSchema();
    let rows = [];

    if (schema.keyCol === "id" && schema.valCol === "config") {
      rows = await sql`SELECT config AS cfg FROM "SiteConfig" WHERE id = 'default' LIMIT 1`;
    } else if (schema.keyCol === "key" && schema.valCol === "config") {
      rows = await sql`SELECT config AS cfg FROM "SiteConfig" WHERE "key" = 'default' LIMIT 1`;
    } else if (schema.keyCol === "key" && schema.valCol === "value") {
      rows = await sql`SELECT "value" AS cfg FROM "SiteConfig" WHERE "key" = 'default' LIMIT 1`;
    } else if (schema.keyCol === "id" && schema.valCol === "value") {
      rows = await sql`SELECT "value" AS cfg FROM "SiteConfig" WHERE id = 'default' LIMIT 1`;
    } else if (schema.keyCol === "key" && schema.valCol === "data") {
      rows = await sql`SELECT "data" AS cfg FROM "SiteConfig" WHERE "key" = 'default' LIMIT 1`;
    } else if (schema.keyCol === "id" && schema.valCol === "data") {
      rows = await sql`SELECT "data" AS cfg FROM "SiteConfig" WHERE id = 'default' LIMIT 1`;
    }

    if (!rows || rows.length === 0) {
      return DEFAULT_SITE_CONFIG;
    }
    const raw =
      typeof rows[0].cfg === "string" ? JSON.parse(rows[0].cfg) : rows[0].cfg;
    return mergeConfig(raw);
  } catch {
    cachedSchemaInfo = null;
    return DEFAULT_SITE_CONFIG;
  }
}

const getCachedSiteConfig = unstable_cache(
  async () => fetchSiteConfigFromDb(),
  ["site-config-default"],
  {
    tags: ["site-config"],
    revalidate: 14400, // 4 hours
  },
);

export async function getSiteConfig() {
  recordMetric("configCacheHits", 1);
  return await getCachedSiteConfig();
}

export async function saveSiteConfig(nextConfig) {
  const validation = validateSiteConfig(nextConfig);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const merged = mergeConfig(nextConfig);
  const payload = JSON.stringify(merged);
  const schema = await resolveSiteConfigSchema();

  let updated = [];
  if (schema.keyCol === "id" && schema.valCol === "config") {
    updated = schema.updatedAtCol === "updatedAt"
      ? await sql`UPDATE "SiteConfig" SET config = ${payload}::jsonb, "updatedAt" = NOW() WHERE id = 'default' RETURNING id`
      : await sql`UPDATE "SiteConfig" SET config = ${payload}::jsonb WHERE id = 'default' RETURNING id`;
    if (updated.length === 0) {
      await sql`INSERT INTO "SiteConfig" (id, config) VALUES ('default', ${payload}::jsonb)`;
    }
  } else if (schema.keyCol === "key" && schema.valCol === "config") {
    updated = schema.updatedAtCol === "updatedAt"
      ? await sql`UPDATE "SiteConfig" SET config = ${payload}::jsonb, "updatedAt" = NOW() WHERE "key" = 'default' RETURNING "key"`
      : await sql`UPDATE "SiteConfig" SET config = ${payload}::jsonb WHERE "key" = 'default' RETURNING "key"`;
    if (updated.length === 0) {
      await sql`INSERT INTO "SiteConfig" ("key", config) VALUES ('default', ${payload}::jsonb)`;
    }
  } else if (schema.keyCol === "key" && schema.valCol === "value") {
    updated = schema.updatedAtCol === "updatedAt"
      ? await sql`UPDATE "SiteConfig" SET "value" = ${payload}::jsonb, "updatedAt" = NOW() WHERE "key" = 'default' RETURNING "key"`
      : await sql`UPDATE "SiteConfig" SET "value" = ${payload}::jsonb WHERE "key" = 'default' RETURNING "key"`;
    if (updated.length === 0) {
      await sql`INSERT INTO "SiteConfig" ("key", "value") VALUES ('default', ${payload}::jsonb)`;
    }
  } else if (schema.keyCol === "id" && schema.valCol === "value") {
    updated = schema.updatedAtCol === "updatedAt"
      ? await sql`UPDATE "SiteConfig" SET "value" = ${payload}::jsonb, "updatedAt" = NOW() WHERE id = 'default' RETURNING id`
      : await sql`UPDATE "SiteConfig" SET "value" = ${payload}::jsonb WHERE id = 'default' RETURNING id`;
    if (updated.length === 0) {
      await sql`INSERT INTO "SiteConfig" (id, "value") VALUES ('default', ${payload}::jsonb)`;
    }
  } else if (schema.keyCol === "key" && schema.valCol === "data") {
    updated = await sql`UPDATE "SiteConfig" SET "data" = ${payload}::jsonb WHERE "key" = 'default' RETURNING "key"`;
    if (updated.length === 0) {
      await sql`INSERT INTO "SiteConfig" ("key", "data") VALUES ('default', ${payload}::jsonb)`;
    }
  } else {
    updated = await sql`UPDATE "SiteConfig" SET "data" = ${payload}::jsonb WHERE id = 'default' RETURNING id`;
    if (updated.length === 0) {
      await sql`INSERT INTO "SiteConfig" (id, "data") VALUES ('default', ${payload}::jsonb)`;
    }
  }

  revalidateTag("site-config");
  revalidatePath("/", "layout");
  revalidatePath("/abmin");
  return merged;
}
