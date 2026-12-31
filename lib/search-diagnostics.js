/**
 * Development-only search diagnostics.
 * Tracks browser requests, client cache hits, deduplication, aborts,
 * API response times, and TMDB upstream calls without overhead in production.
 */

const IS_DEV = process.env.NODE_ENV !== "production";

function getStore() {
  if (!globalThis.__cmoonSearchDiagnostics) {
    globalThis.__cmoonSearchDiagnostics = {
      browserRequestsInitiated: 0,
      clientCacheHits: 0,
      clientStaleHits: 0,
      clientCacheMisses: 0,
      clientDeduplicated: 0,
      clientAborted: 0,
      apiRequestsReceived: 0,
      apiCacheHits: 0,
      apiInFlightDeduplicated: 0,
      tmdbUpstreamRequests: 0,
      tmdbUpstreamTotalMs: 0,
      apiTotalMs: 0,
    };
  }
  return globalThis.__cmoonSearchDiagnostics;
}

export function recordSearchDiag(field, delta = 1) {
  if (!IS_DEV) return;
  const store = getStore();
  if (field in store) {
    store[field] += delta;
  }
}

export function getSearchDiagnosticsSnapshot() {
  const s = getStore();
  const avgApiMs =
    s.apiRequestsReceived > 0
      ? Number((s.apiTotalMs / s.apiRequestsReceived).toFixed(1))
      : 0;
  const avgUpstreamMs =
    s.tmdbUpstreamRequests > 0
      ? Number((s.tmdbUpstreamTotalMs / s.tmdbUpstreamRequests).toFixed(1))
      : 0;

  return {
    ...s,
    avgApiMs,
    avgUpstreamMs,
  };
}

export function resetSearchDiagnostics() {
  globalThis.__cmoonSearchDiagnostics = undefined;
}
