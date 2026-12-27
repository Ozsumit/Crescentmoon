// Lightweight per-instance telemetry for Admin Overview.
// Note: In serverless environments (Vercel / Cloudflare Workers), these
// counters reflect activity within the current warm isolate/instance.

const globalKey = "__cmoon_metrics__";

function getStore() {
  if (!globalThis[globalKey]) {
    globalThis[globalKey] = {
      startedAt: Date.now(),
      dbQueries: 0,
      dbErrors: 0,
      tmdbRequests: 0,
      tmdbCacheHits: 0,
      tmdbErrors: 0,
      configCacheHits: 0,
    };
  }
  return globalThis[globalKey];
}

export function recordMetric(name, delta = 1) {
  const store = getStore();
  if (typeof store[name] === "number") {
    store[name] += delta;
  }
}

export function getMetricsSnapshot() {
  const store = getStore();
  const tmdbTotal = store.tmdbRequests + store.tmdbCacheHits;
  const tmdbCacheHitRate =
    tmdbTotal > 0 ? Math.round((store.tmdbCacheHits / tmdbTotal) * 100) : 0;

  return {
    ...store,
    uptimeSeconds: Math.floor((Date.now() - store.startedAt) / 1000),
    tmdbCacheHitRate,
  };
}
