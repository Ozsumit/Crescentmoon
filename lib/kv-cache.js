const SNAPSHOT_KEY = "cmoon:public-config:v1";
const ISOLATE_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours per warm isolate
const KV_TIMEOUT_MS = 2500;
const KV_RETRY_DELAY_MS = 250;
const KV_FAILURE_COOLDOWN_MS = 60 * 1000;

function getIsolateCache() {
  if (!globalThis.__cmoonSnapshotCache) {
    globalThis.__cmoonSnapshotCache = {
      data: null,
      expiresAt: 0,
      failedUntil: 0,
    };
  }
  return globalThis.__cmoonSnapshotCache;
}

export function clearIsolateSnapshotCache() {
  globalThis.__cmoonSnapshotCache = {
    data: null,
    expiresAt: 0,
    failedUntil: 0,
  };
}

function isTransientKvError(err) {
  const code = err?.code || err?.cause?.code;
  const msg = String(err?.message || "");
  return (
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    err?.name === "TimeoutError" ||
    /ECONNRESET|ETIMEDOUT|timeout|fetch failed|aborted/i.test(msg)
  );
}

async function withTimeout(promise, ms) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error(`KV operation timed out after ${ms}ms`);
          err.name = "TimeoutError";
          reject(err);
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function kvGetWithRetry(kv, key) {
  try {
    return await withTimeout(kv.get(key, "json"), KV_TIMEOUT_MS);
  } catch (err) {
    if (!isTransientKvError(err)) throw err;
    await new Promise((resolve) => setTimeout(resolve, KV_RETRY_DELAY_MS));
    return await withTimeout(kv.get(key, "json"), KV_TIMEOUT_MS);
  }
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
  const now = Date.now();
  if (mem.data && now < mem.expiresAt) {
    return mem.data;
  }
  if (mem.failedUntil && now < mem.failedUntil) {
    return null;
  }

  try {
    const kv = await getKvNamespace();
    if (!kv) return null;
    const data = await kvGetWithRetry(kv, SNAPSHOT_KEY);
    if (data) {
      mem.data = data;
      mem.expiresAt = Date.now() + ISOLATE_TTL_MS;
      mem.failedUntil = 0;
      return data;
    }
    return null;
  } catch (err) {
    mem.failedUntil = Date.now() + KV_FAILURE_COOLDOWN_MS;
    console.warn("KV snapshot read skipped (cooling down 60s):", err?.message || err);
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
