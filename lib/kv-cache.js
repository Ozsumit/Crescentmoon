const SNAPSHOT_KEY = "cmoon:public-config:v1";
const ISOLATE_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours per warm isolate

function getIsolateCache() {
  if (!globalThis.__cmoonSnapshotCache) {
    globalThis.__cmoonSnapshotCache = { data: null, expiresAt: 0 };
  }
  return globalThis.__cmoonSnapshotCache;
}

export function clearIsolateSnapshotCache() {
  globalThis.__cmoonSnapshotCache = { data: null, expiresAt: 0 };
}

/**
 * Safely resolve the Cloudflare Workers KV namespace binding.
 * Returns null in local Node/Vercel/build environments without throwing.
 */
export async function getKvNamespace() {
  try {
    const mod = await import("@opennextjs/cloudflare");
    if (typeof mod.getCloudflareContext !== "function") return null;
    const ctx = await mod.getCloudflareContext({ async: true });
    return ctx?.env?.CMOON_KV || ctx?.env?.NEXT_INC_CACHE_KV || null;
  } catch {
    return null;
  }
}

/**
 * Read the compiled public snapshot (siteConfig + active videoSources).
 * Checks warm isolate memory first (0 KV reads, 0 DB reads), then Workers KV.
 */
export async function readPublicSnapshotFromKv() {
  const mem = getIsolateCache();
  if (mem.data && Date.now() < mem.expiresAt) {
    return mem.data;
  }

  try {
    const kv = await getKvNamespace();
    if (!kv) return null;
    const data = await kv.get(SNAPSHOT_KEY, "json");
    if (data) {
      mem.data = data;
      mem.expiresAt = Date.now() + ISOLATE_TTL_MS;
      return data;
    }
    return null;
  } catch (err) {
    console.warn("KV snapshot read skipped:", err?.message);
    return null;
  }
}

/**
 * Write a compiled public snapshot to Workers KV and update isolate memory.
 * Only called on explicit admin Save/Purge actions.
 */
export async function writePublicSnapshotToKv(snapshot) {
  const mem = getIsolateCache();
  mem.data = snapshot;
  mem.expiresAt = Date.now() + ISOLATE_TTL_MS;

  try {
    const kv = await getKvNamespace();
    if (!kv) return false;
    await kv.put(SNAPSHOT_KEY, JSON.stringify(snapshot));
    return true;
  } catch (err) {
    console.warn("KV snapshot write failed, purging stale KV key:", err?.message);
    try {
      const kv = await getKvNamespace();
      if (kv) await kv.delete(SNAPSHOT_KEY);
    } catch {
      // Ignore delete errors
    }
    return false;
  }
}
