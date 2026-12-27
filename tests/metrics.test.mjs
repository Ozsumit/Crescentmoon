import test from "node:test";
import assert from "node:assert/strict";
import { recordMetric, getMetricsSnapshot } from "../lib/metrics.js";

test("metrics snapshot tracks increments and cache hit rate", () => {
  const before = getMetricsSnapshot();
  recordMetric("tmdbRequests", 3);
  recordMetric("tmdbCacheHits", 1);
  recordMetric("configCacheHits", 2);

  const after = getMetricsSnapshot();
  assert.equal(after.tmdbRequests, before.tmdbRequests + 3);
  assert.equal(after.tmdbCacheHits, before.tmdbCacheHits + 1);
  assert.equal(after.configCacheHits, before.configCacheHits + 2);
  assert.ok(after.tmdbCacheHitRate >= 0 && after.tmdbCacheHitRate <= 100);
  assert.ok(after.uptimeSeconds >= 0);
});
