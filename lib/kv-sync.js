import { sql } from "@/lib/db";
import { fetchSiteConfigDirectlyFromNeon } from "@/lib/site-config";
import { writePublicSnapshotToKv } from "@/lib/kv-cache";

/**
 * Queries Neon once and publishes the compiled public snapshot
 * (siteConfig + active movieSources + active tvSources) to Cloudflare Workers KV.
 */
export async function syncSnapshotToKv(configOverride = null) {
  if (!process.env.DATABASE_URL) return false;
  try {
    const [movieSources, tvSources, siteConfig] = await Promise.all([
      sql`
        SELECT *
        FROM "VideoSource"
        WHERE active = true AND type = 'movie'
        ORDER BY priority DESC
      `.catch(() => []),
      sql`
        SELECT *
        FROM "VideoSource"
        WHERE active = true AND type = 'tv'
        ORDER BY priority DESC
      `.catch(() => []),
      configOverride
        ? Promise.resolve(configOverride)
        : fetchSiteConfigDirectlyFromNeon(),
    ]);

    return await writePublicSnapshotToKv({
      siteConfig,
      movieSources: movieSources || [],
      tvSources: tvSources || [],
      publishedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn("syncSnapshotToKv failed:", err?.message);
    return false;
  }
}
