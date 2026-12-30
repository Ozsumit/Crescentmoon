"use server";

import { cache } from "react";
import { sql } from "@/lib/db";
import { createId } from "@paralleldrive/cuid2";
import { revalidateTag, revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { readPublicSnapshotFromKv, clearIsolateSnapshotCache } from "@/lib/kv-cache";

const SOURCES_TTL_MS = 4 * 60 * 60 * 1000;

function getSourcesMemCache() {
  if (!globalThis.__cmoonSourcesCache) {
    globalThis.__cmoonSourcesCache = new Map();
  }
  return globalThis.__cmoonSourcesCache;
}

export async function getFeedback() {
  return await sql`
    SELECT *
    FROM "Feedback"
    ORDER BY "createdAt" DESC
  `;
}

export async function deleteFeedback(id) {
  await sql`
    DELETE FROM "Feedback"
    WHERE id = ${id}
  `;

  revalidatePath("/abmin");
}

async function fetchVideoSources(type) {
  try {
    // 1. Prefer Workers KV compiled snapshot (0 Neon DB queries)
    const kvSnapshot = await readPublicSnapshotFromKv();
    if (kvSnapshot && Array.isArray(kvSnapshot.movieSources) && Array.isArray(kvSnapshot.tvSources)) {
      if (type === "movie") return kvSnapshot.movieSources;
      if (type === "tv") return kvSnapshot.tvSources;
      return [...kvSnapshot.movieSources, ...kvSnapshot.tvSources];
    }

    const mem = getSourcesMemCache();
    const cacheKey = type || "all";
    const cached = mem.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }

    let rows;
    if (type === "movie" || type === "tv") {
      rows = await sql`
        SELECT id, name, url, params, type, priority, active, icon, features, description, download, "parseUrl", "paramStyle", "createdAt", "updatedAt"
        FROM "VideoSource"
        WHERE active = true
          AND type = ${type}
        ORDER BY priority DESC
      `;
    } else {
      rows = await sql`
        SELECT id, name, url, params, type, priority, active, icon, features, description, download, "parseUrl", "paramStyle", "createdAt", "updatedAt"
        FROM "VideoSource"
        WHERE active = true
        ORDER BY priority DESC
      `;
    }

    mem.set(cacheKey, { data: rows, expiresAt: Date.now() + SOURCES_TTL_MS });
    return rows;
  } catch (error) {
    console.error("Failed to fetch video sources:", error);
    return [];
  }
}

const getCachedVideoSourcesPerRequest = cache(async (type) => {
  return await fetchVideoSources(type);
});

// 2. Export the entrypoint
export async function getVideoSources(type) {
  return await getCachedVideoSourcesPerRequest(type);
}

// Admin-only uncached/all-status fetch so inactive sources can be managed and re-enabled
export async function getAllVideoSources(type) {
  await requireAdmin();
  try {
    if (type === "movie" || type === "tv") {
      return await sql`
        SELECT *
        FROM "VideoSource"
        WHERE type = ${type}
        ORDER BY priority DESC, "updatedAt" DESC
      `;
    }

    return await sql`
      SELECT *
      FROM "VideoSource"
      ORDER BY priority DESC, "updatedAt" DESC
    `;
  } catch (error) {
    console.error("Failed to fetch all video sources:", error);
    return [];
  }
}

export async function saveVideoSource(data) {
  await requireAdmin();
  const { id, ...source } = data;

  if (id) {
    await sql`
      UPDATE "VideoSource"
      SET
        name = ${source.name},
        url = ${source.url},
        params = ${source.params ?? null},
        type = ${source.type},
        priority = ${source.priority},
        active = ${source.active},
        icon = ${source.icon ?? null},
        features = ${JSON.stringify(source.features ?? null)},
        description = ${source.description ?? null},
        download = ${source.download ?? false},
        "parseUrl" = ${source.parseUrl ?? false},
        "paramStyle" = ${source.paramStyle ?? "query"},
        "updatedAt" = NOW()
      WHERE id = ${id}
    `;
  } else {
    const newId = createId();
    await sql`
      INSERT INTO "VideoSource" (
        id,
        name,
        url,
        params,
        type,
        priority,
        active,
        icon,
        features,
        description,
        download,
        "parseUrl",
        "paramStyle",
        "createdAt",
        "updatedAt"
      )
      VALUES (
        ${newId},
        ${source.name},
        ${source.url},
        ${source.params ?? null},
        ${source.type},
        ${source.priority ?? 0},
        ${source.active ?? true},
        ${source.icon ?? null},
        ${JSON.stringify(source.features ?? null)},
        ${source.description ?? null},
        ${source.download ?? false},
        ${source.parseUrl ?? false},
        ${source.paramStyle ?? "query"},
        NOW(),
        NOW()
      )
    `;
  }

  clearIsolateSnapshotCache();
  getSourcesMemCache().clear();

  // Revalidate both the admin page and the entire site-wide layout cache
  revalidatePath("/abmin");
  revalidatePath("/", "layout");
  revalidateTag("video-sources");
}

export async function deleteVideoSource(id) {
  await requireAdmin();
  await sql`
    DELETE FROM "VideoSource"
    WHERE id = ${id}
  `;

  clearIsolateSnapshotCache();
  getSourcesMemCache().clear();

  revalidatePath("/abmin");
  revalidatePath("/", "layout");
  revalidateTag("video-sources");
}

export async function seedVideoSources() {
  await requireAdmin();
  const movieSources = [
    // your existing movieSources array
  ];

  const tvSources = [
    // your existing tvSources array
  ];

  const allSources = [...movieSources, ...tvSources];
  if (allSources.length === 0) {
    return;
  }

  // Batch lookup existing (name, type) pairs to avoid N+1 SELECTs
  const existingRows = await sql`
    SELECT name, type
    FROM "VideoSource"
  `;
  const existingKeys = new Set(
    existingRows.map((row) => `${row.type}:${row.name}`),
  );

  for (const source of allSources) {
    if (!existingKeys.has(`${source.type}:${source.name}`)) {
      const newId = createId();
      await sql`
        INSERT INTO "VideoSource" (
          id,
          name,
          url,
          params,
          type,
          priority,
          active,
          icon,
          features,
          description,
          download,
          "parseUrl",
          "paramStyle",
          "createdAt",
          "updatedAt"
        )
        VALUES (
          ${newId},
          ${source.name},
          ${source.url},
          ${source.params ?? null},
          ${source.type},
          ${source.priority ?? 0},
          ${source.active ?? true},
          ${source.icon ?? null},
          ${JSON.stringify(source.features ?? null)},
          ${source.description ?? null},
          ${source.download ?? false},
          ${source.parseUrl ?? false},
          ${source.paramStyle ?? "query"},
          NOW(),
          NOW()
        )
      `;
      existingKeys.add(`${source.type}:${source.name}`);
    }
  }

  revalidatePath("/abmin");
  revalidatePath("/", "layout");
  revalidateTag("video-sources");
}
