"use server";

import { sql } from "@/lib/db";
import { createId } from "@paralleldrive/cuid2";
import { unstable_cache, revalidateTag, revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { readPublicSnapshotFromKv } from "@/lib/kv-cache";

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

    if (type === "movie" || type === "tv") {
      return await sql`
        SELECT *
        FROM "VideoSource"
        WHERE active = true
          AND type = ${type}
        ORDER BY priority DESC
      `;
    }

    return await sql`
      SELECT *
      FROM "VideoSource"
      WHERE active = true
      ORDER BY priority DESC
    `;
  } catch (error) {
    console.error("Failed to fetch video sources:", error);
    return [];
  }
}

// 1. Declare the cached function statically at the module level.
// Next.js automatically appends dynamic arguments (like 'type') to the cache key.
const getCachedVideoSources = unstable_cache(
  async (type) => fetchVideoSources(type),
  ["video-sources-list"],
  {
    tags: ["video-sources"],
    revalidate: 14400, // 4 hours
  },
);

// 2. Export the entrypoint
export async function getVideoSources(type) {
  return await getCachedVideoSources(type);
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

  for (const source of allSources) {
    const existing = await sql`
      SELECT id
      FROM "VideoSource"
      WHERE name = ${source.name}
        AND type = ${source.type}
      LIMIT 1
    `;

    if (existing.length === 0) {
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
  }

  revalidatePath("/abmin");
  revalidatePath("/", "layout");
  revalidateTag("video-sources");
}
