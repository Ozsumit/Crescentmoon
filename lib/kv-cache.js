const SNAPSHOT_KEY = "cmoon:public-config:v1";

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
 * Read the compiled public snapshot (siteConfig + active videoSources) from Workers KV.
 * Returns null if unavailable.
 */
export async function readPublicSnapshotFromKv() {
  try {
    const kv = await getKvNamespace();
    if (!kv) return null;
    const data = await kv.get(SNAPSHOT_KEY, "json");
    return data || null;
  } catch (err) {
    console.warn("KV snapshot read skipped:", err?.message);
    return null;
  }
}

/**
 * Write a compiled public snapshot to Workers KV so public traffic uses 0 Neon queries.
 */
export async function writePublicSnapshotToKv(snapshot) {
  try {
    const kv = await getKvNamespace();
    if (!kv) return false;
    await kv.put(SNAPSHOT_KEY, JSON.stringify(snapshot));
    return true;
  } catch (err) {
    console.warn("KV snapshot write failed:", err?.message);
    return false;
  }
}
