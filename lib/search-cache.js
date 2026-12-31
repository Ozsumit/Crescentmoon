/**
 * Client-side intelligent search cache (survives modal open/close cycles).
 * - Normalized query + page + mode cache key
 * - 10-minute fresh TTL + 5-minute stale-while-revalidate window
 * - Concurrent request deduplication (in-flight Map)
 * - Does not cache errors
 */

import { recordSearchDiag } from "@/lib/search-diagnostics";

const FRESH_TTL_MS = 10 * 60 * 1000; // 10 minutes
const STALE_TTL_MS = 15 * 60 * 1000; // 15 minutes total (5 min SWR)
const MAX_ENTRIES = 120;

const searchCache = new Map();
const inFlightRequests = new Map();

export function normalizeSearchQuery(raw) {
  return String(raw || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function buildSearchCacheKey(normalizedQuery, page = 1, preview = true) {
  return `${normalizedQuery}::p=${page}::preview=${preview ? 1 : 0}`;
}

/**
 * Looks up a cached search entry.
 * Returns { status: 'fresh' | 'stale' | 'miss', results?: Array }
 */
export function getCachedSearch(key) {
  const entry = searchCache.get(key);
  if (!entry) {
    recordSearchDiag("clientCacheMisses", 1);
    return { status: "miss" };
  }

  const age = Date.now() - entry.timestamp;
  if (age > STALE_TTL_MS) {
    searchCache.delete(key);
    recordSearchDiag("clientCacheMisses", 1);
    return { status: "miss" };
  }

  // Refresh LRU position
  searchCache.delete(key);
  searchCache.set(key, entry);

  if (age <= FRESH_TTL_MS) {
    recordSearchDiag("clientCacheHits", 1);
    return { status: "fresh", results: entry.results };
  }

  recordSearchDiag("clientStaleHits", 1);
  return { status: "stale", results: entry.results };
}

export function setCachedSearch(key, results) {
  if (searchCache.size >= MAX_ENTRIES) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey !== undefined) searchCache.delete(oldestKey);
  }
  searchCache.set(key, {
    results,
    timestamp: Date.now(),
  });
}

/**
 * Deduplicates concurrent identical client requests.
 * Supports per-caller AbortSignal without aborting shared requests unless all callers abort.
 */
export function fetchSearchDeduplicated(key, fetcher, signal) {
  let entry = inFlightRequests.get(key);

  if (entry) {
    recordSearchDiag("clientDeduplicated", 1);
  } else {
    const upstreamController = new AbortController();
    const promise = fetcher(upstreamController.signal)
      .then((results) => {
        setCachedSearch(key, results);
        return results;
      })
      .finally(() => {
        inFlightRequests.delete(key);
      });

    entry = {
      promise,
      controller: upstreamController,
      subscribers: 0,
    };
    inFlightRequests.set(key, entry);
  }

  entry.subscribers += 1;

  if (!signal) {
    return entry.promise;
  }

  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      entry.subscribers -= 1;
      recordSearchDiag("clientAborted", 1);
      if (entry.subscribers <= 0) {
        entry.controller.abort();
      }
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const onAbort = () => {
      entry.subscribers -= 1;
      recordSearchDiag("clientAborted", 1);
      if (entry.subscribers <= 0) {
        entry.controller.abort();
      }
      reject(new DOMException("Aborted", "AbortError"));
    };

    signal.addEventListener("abort", onAbort, { once: true });

    entry.promise.then(
      (res) => {
        signal.removeEventListener("abort", onAbort);
        resolve(res);
      },
      (err) => {
        signal.removeEventListener("abort", onAbort);
        reject(err);
      },
    );
  });
}
