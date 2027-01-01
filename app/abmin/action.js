"use server";

import { sql } from "@/lib/db";
import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  requireAdmin,
  verifyAdminCredentials,
  setCustomAdminPassword,
  clearCustomAdminPassword,
  hasCustomAdminPassword,
  mintAdminCookieToken,
} from "@/lib/admin-auth";
import { getSiteConfig, saveSiteConfig } from "@/lib/site-config";
import { getMetricsSnapshot } from "@/lib/metrics";
import { getTmdbApiKey, searchMulti, tmdbFetch } from "@/lib/tmdb";
import { hydrateDiscoveryData } from "@/lib/discovery-artwork";
import {
  getAllVideoSources as libGetAllVideoSources,
  saveVideoSource as libSaveVideoSource,
  deleteVideoSource as libDeleteVideoSource,
} from "@/lib/video-sources";
import {
  getAdminActivityLogs,
  recordAdminActivity,
} from "@/lib/activity-log";
import { syncSnapshotToKv } from "@/lib/kv-sync";
import { getKvNamespace, clearIsolateSnapshotCache } from "@/lib/kv-cache";
import {
  getGitHubConfig,
  fetchGitHubFeedbackIssues,
  updateGitHubIssueState,
} from "@/lib/feedback-github";

export async function getFeedback(limit = 100, { forceRefresh = false } = {}) {
  await requireAdmin();
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 100);
  const ghConfig = getGitHubConfig();

  const [ghResult, dbRows] = await Promise.all([
    ghConfig.configured
      ? fetchGitHubFeedbackIssues({
          config: ghConfig,
          state: "all",
          perPage: safeLimit,
          forceRefresh,
        })
      : Promise.resolve({ ok: false, configured: false, issues: [] }),
    process.env.DATABASE_URL
      ? sql`
          SELECT id, type, rating, message, email, "createdAt"
          FROM "Feedback"
          ORDER BY "createdAt" DESC
          LIMIT ${safeLimit}
        `
          .then((rows) =>
            (rows || []).map((r) => ({
              ...r,
              source: "database",
              state: "open",
            })),
          )
          .catch((error) => {
            console.error("Error fetching legacy DB feedback:", error);
            return [];
          })
      : Promise.resolve([]),
  ]);

  const combined = [...(ghResult.issues || []), ...dbRows].sort((a, b) => {
    const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tB - tA;
  });

  return combined.slice(0, safeLimit);
}

export async function refreshFeedbackFromGitHub(limit = 100) {
  await requireAdmin();
  try {
    const items = await getFeedback(limit, { forceRefresh: true });
    const ghConfig = getGitHubConfig();
    return {
      success: true,
      items,
      githubConfigured: ghConfig.configured,
    };
  } catch (error) {
    return {
      success: false,
      items: [],
      error: error.message || "Could not refresh feedback.",
    };
  }
}

export async function toggleFeedbackIssueState(issueNumber, nextState) {
  try {
    await requireAdmin();
    const ghConfig = getGitHubConfig();
    const result = await updateGitHubIssueState({
      config: ghConfig,
      issueNumber,
      state: nextState,
    });

    if (!result.ok) {
      return { success: false, error: result.error };
    }

    await recordAdminActivity({
      action: "update",
      entityType: "feedback",
      entityId: `gh-${issueNumber}`,
      summary: `${nextState === "closed" ? "Closed" : "Reopened"} feedback issue #${issueNumber}`,
    });

    revalidatePath("/abmin");
    return { success: true, issue: result.issue };
  } catch (error) {
    console.error("Error updating GitHub feedback issue:", error);
    return {
      success: false,
      error: error.message || "Could not update issue state.",
    };
  }
}

export async function deleteFeedback(id) {
  if (!id) {
    return { success: false, error: "ID parameter is required." };
  }

  try {
    await requireAdmin();
    await sql`
      DELETE FROM "Feedback"
      WHERE id = ${id}
    `;

    await recordAdminActivity({
      action: "delete",
      entityType: "feedback",
      entityId: String(id),
      summary: `Deleted feedback entry ${id}`,
    });

    revalidatePath("/abmin");
    return { success: true };
  } catch (error) {
    console.error("Error deleting feedback:", error);
    return {
      success: false,
      error: error.message || "Could not delete feedback entry.",
    };
  }
}

export async function getVideoSources(type) {
  await requireAdmin();
  try {
    return await libGetAllVideoSources(type);
  } catch (error) {
    console.error("Error fetching video sources:", error);
    return [];
  }
}

export async function saveVideoSource(data) {
  try {
    await requireAdmin();
    if (!data || typeof data !== "object") {
      return { success: false, error: "Invalid source payload." };
    }

    const id = data.id || null;
    const name = data.name?.trim() || "Unnamed Source";
    const url = data.url?.trim() || "";
    const params = data.params?.trim() || null;
    const type = data.type === "tv" ? "tv" : "movie";
    const priority = Number.isInteger(Number(data.priority))
      ? Number(data.priority)
      : 0;
    const active = data.active !== false;
    const icon = data.icon?.trim() || "Play";
    const description = data.description?.trim() || null;
    const download = !!data.download;
    const parseUrl = !!data.parseUrl;
    const paramStyle = [
      "query",
      "path-slash",
      "path-hyphen-mapi",
      "cinesrc",
    ].includes(data.paramStyle)
      ? data.paramStyle
      : "query";

    let featuresArray = [];
    if (Array.isArray(data.features)) {
      featuresArray = data.features.filter(
        (f) => typeof f === "string" && f.trim() !== "",
      );
    } else if (typeof data.features === "string") {
      featuresArray = data.features
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean);
    }

    if (!url) {
      return { success: false, error: "Base player URL is required." };
    }

    await libSaveVideoSource({
      id,
      name,
      url,
      params,
      type,
      priority,
      active,
      icon,
      description,
      download,
      parseUrl,
      paramStyle,
      features: featuresArray,
    });

    await recordAdminActivity({
      action: id ? "update" : "create",
      entityType: "video_source",
      entityId: id || name,
      summary: `${id ? "Updated" : "Created"} ${type} source "${name}"`,
      details: { type, active, priority, paramStyle },
    });

    await syncSnapshotToKv();
    const sources = await libGetAllVideoSources();
    return { success: true, sources };
  } catch (error) {
    console.error("Error saving video source:", error);
    return {
      success: false,
      error: error.message || "Database operation failed.",
    };
  }
}

export async function deleteVideoSource(id) {
  if (!id) {
    return { success: false, error: "ID parameter is required." };
  }

  try {
    await requireAdmin();
    await libDeleteVideoSource(id);

    await recordAdminActivity({
      action: "delete",
      entityType: "video_source",
      entityId: String(id),
      summary: `Deleted video source ${id}`,
    });

    await syncSnapshotToKv();
    const sources = await libGetAllVideoSources();
    return { success: true, sources };
  } catch (error) {
    console.error("Error deleting video source:", error);
    return {
      success: false,
      error: error.message || "Could not delete video source.",
    };
  }
}

export async function bulkToggleVideoSources(ids, active) {
  try {
    await requireAdmin();
    if (!Array.isArray(ids) || ids.length === 0) {
      return { success: false, error: "No sources selected." };
    }

    const safeIds = ids.map((id) => String(id)).slice(0, 100);
    await sql`
      UPDATE "VideoSource"
      SET active = ${Boolean(active)}, "updatedAt" = NOW()
      WHERE id = ANY(${safeIds}::text[])
    `;

    revalidatePath("/abmin");
    revalidatePath("/", "layout");
    revalidateTag("video-sources");

    await recordAdminActivity({
      action: "bulk_update",
      entityType: "video_source",
      summary: `${active ? "Enabled" : "Disabled"} ${safeIds.length} video source(s)`,
      details: { count: safeIds.length, active: Boolean(active) },
    });

    await syncSnapshotToKv();
    const sources = await libGetAllVideoSources();
    return { success: true, sources };
  } catch (error) {
    console.error("Bulk toggle error:", error);
    return {
      success: false,
      error: error.message || "Could not update selected sources.",
    };
  }
}

export async function reorderVideoSources(orderedItems) {
  try {
    await requireAdmin();
    if (!Array.isArray(orderedItems) || orderedItems.length === 0) {
      return { success: false, error: "No sources provided to reorder." };
    }

    const safeItems = orderedItems
      .slice(0, 100)
      .filter((item) => item && typeof item.id === "string" && item.id.trim() !== "")
      .map((item) => ({
        id: item.id.trim(),
        priority: Number.isInteger(Number(item.priority))
          ? Number(item.priority)
          : 0,
      }));

    if (safeItems.length === 0) {
      return { success: false, error: "No valid source entries found." };
    }

    await sql.transaction(
      safeItems.map(
        (item) => sql`
          UPDATE "VideoSource"
          SET priority = ${item.priority}, "updatedAt" = NOW()
          WHERE id = ${item.id}
        `,
      ),
    );

    revalidatePath("/abmin");
    revalidatePath("/", "layout");
    revalidateTag("video-sources");

    await recordAdminActivity({
      action: "reorder",
      entityType: "video_source",
      summary: `Reordered priorities for ${safeItems.length} video source(s)`,
      details: { count: safeItems.length },
    });

    await syncSnapshotToKv();
    const sources = await libGetAllVideoSources();
    return { success: true, sources };
  } catch (error) {
    console.error("Reorder video sources error:", error);
    return {
      success: false,
      error: error.message || "Could not reorder video sources.",
    };
  }
}

export async function saveAdminConfig(nextConfig, summaryText = "") {
  try {
    await requireAdmin();
    if (!nextConfig || typeof nextConfig !== "object") {
      return { success: false, error: "Invalid configuration payload." };
    }
    const saved = await saveSiteConfig(nextConfig);
    const summary = summaryText || "Updated site configuration";

    // Run KV snapshot publish and activity logging in parallel instead of sequentially
    await Promise.all([
      syncSnapshotToKv(saved).catch(() => false),
      recordAdminActivity({
        action: "update",
        entityType: "site_config",
        entityId: "default",
        summary,
      }).catch(() => null),
    ]);

    return {
      success: true,
      config: saved,
      logEntry: {
        id: `local-${Date.now()}`,
        action: "update",
        entityType: "site_config",
        entityId: "default",
        summary,
        createdAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    console.error("Error saving site configuration:", error);
    return {
      success: false,
      error: error.message || "Could not save site configuration.",
    };
  }
}

export async function getAdminOverview() {
  await requireAdmin();
  let dbConnected = false;
  let sourceStats = { total: 0, active: 0, movies: 0, tv: 0 };
  let feedbackCount = 0;

  try {
    if (process.env.DATABASE_URL) {
      const [srcAgg, fbAgg] = await Promise.all([
        sql`
          SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE active = true)::int AS active,
            COUNT(*) FILTER (WHERE type = 'movie')::int AS movies,
            COUNT(*) FILTER (WHERE type = 'tv')::int AS tv
          FROM "VideoSource"
        `,
        sql`SELECT COUNT(*)::int AS count FROM "Feedback"`,
      ]);

      dbConnected = true;
      if (srcAgg?.[0]) sourceStats = srcAgg[0];
      if (fbAgg?.[0]) feedbackCount = fbAgg[0].count;
    }
  } catch {
    dbConnected = false;
  }

  const [kv, customPasswordActive] = await Promise.all([
    getKvNamespace(),
    hasCustomAdminPassword().catch(() => false),
  ]);

  return {
    dbConnected,
    tmdbConfigured: Boolean(getTmdbApiKey()),
    blobConfigured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    kvConfigured: Boolean(kv),
    adminConfigured: Boolean(process.env.ADMIN_PASSWORD),
    customPasswordActive,
    dbStats: {
      sources: sourceStats,
      feedbackCount,
    },
    metrics: getMetricsSnapshot(),
    runtime: {
      nodeEnv: process.env.NODE_ENV || "development",
      platform: process.env.VERCEL ? "Vercel" : "Cloudflare / Node",
    },
  };
}

export async function searchTmdbAdmin(query, type = "multi", page = 1) {
  await requireAdmin();
  const cleanQuery = String(query || "").trim().slice(0, 100);
  if (!cleanQuery) {
    return { success: true, results: [], total_pages: 0 };
  }

  try {
    if (type === "movie" || type === "tv") {
      const data = await tmdbFetch(
        `/search/${type}`,
        { query: cleanQuery, page: Math.max(1, Number(page) || 1) },
        300,
      );
      return {
        success: true,
        results: (data.results || []).map((item) => ({
          ...item,
          media_type: type,
        })),
        total_pages: data.total_pages || 1,
      };
    }

    const data = await searchMulti(cleanQuery, Math.max(1, Number(page) || 1));
    const filtered = (data.results || []).filter(
      (item) => item.media_type === "movie" || item.media_type === "tv",
    );
    return {
      success: true,
      results: filtered,
      total_pages: data.total_pages || 1,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || "TMDB search failed.",
      results: [],
    };
  }
}

export async function getTmdbItemDetailsAdmin(mediaType, id) {
  await requireAdmin();
  const cleanType = mediaType === "tv" ? "tv" : "movie";
  const cleanId = String(id || "").replace(/[^0-9]/g, "");
  if (!cleanId) {
    return { success: false, error: "Invalid TMDB ID." };
  }

  try {
    const data = await tmdbFetch(`/${cleanType}/${cleanId}`, {}, 600);
    return { success: true, item: { ...data, media_type: cleanType } };
  } catch (error) {
    return {
      success: false,
      error: error.message || "Could not fetch TMDB item.",
    };
  }
}

export async function getLiveTrendingSpotlightAdmin(limit = 10) {
  await requireAdmin();
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 20);
  try {
    const data = await tmdbFetch("/trending/all/day", { page: 1 }, 1800);
    const results = (data?.results || [])
      .filter((item) => item.media_type === "movie" || item.media_type === "tv")
      .slice(0, safeLimit)
      .map((item) => ({
        id: String(item.id),
        media_type: item.media_type === "tv" ? "tv" : "movie",
        title: item.title || item.name || "Untitled",
        name: item.name || item.title || "Untitled",
        poster_path: item.poster_path || "",
        backdrop_path: item.backdrop_path || "",
        overview: item.overview || "",
        release_date: item.release_date || item.first_air_date || "",
        vote_average: Number(item.vote_average) || 0,
      }));
    return { success: true, results };
  } catch (error) {
    return {
      success: false,
      error: error.message || "Could not load live trending spotlight.",
      results: [],
    };
  }
}

export async function refreshContentOverrideMetadata(mediaType, id) {
  try {
    await requireAdmin();
    const cleanType = mediaType === "tv" ? "tv" : "movie";
    const cleanId = String(id || "").replace(/[^0-9]/g, "");
    if (!cleanId) {
      return { success: false, error: "Invalid TMDB ID." };
    }

    const tmdbData = await tmdbFetch(`/${cleanType}/${cleanId}`, {}, 60);
    const currentConfig = await getSiteConfig();
    const key = `${cleanType}:${cleanId}`;
    const existing = currentConfig.homepage?.contentOverrides?.[key] || {};

    // Preserve manual custom fields; only update TMDB-sourced reference fields
    const nextOverride = {
      ...existing,
      id: cleanId,
      mediaType: cleanType,
      tmdbTitle: tmdbData.title || tmdbData.name || existing.tmdbTitle || "",
      posterPath: tmdbData.poster_path || existing.posterPath || "",
      backdropPath: tmdbData.backdrop_path || existing.backdropPath || "",
      releaseDate:
        tmdbData.release_date ||
        tmdbData.first_air_date ||
        existing.releaseDate ||
        "",
      voteAverage: Number(tmdbData.vote_average) || 0,
      syncedAt: new Date().toISOString(),
    };

    const nextConfig = {
      ...currentConfig,
      homepage: {
        ...currentConfig.homepage,
        contentOverrides: {
          ...(currentConfig.homepage?.contentOverrides || {}),
          [key]: nextOverride,
        },
      },
    };

    const saved = await saveSiteConfig(nextConfig);
    await syncSnapshotToKv(saved);

    await recordAdminActivity({
      action: "sync",
      entityType: "content",
      entityId: key,
      summary: `Synced TMDB metadata for ${key} (${nextOverride.tmdbTitle})`,
    });

    return { success: true, config: saved, override: nextOverride };
  } catch (error) {
    return {
      success: false,
      error: error.message || "Metadata sync failed.",
    };
  }
}

export async function listBlobMedia() {
  await requireAdmin();
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return {
      success: false,
      configured: false,
      blobs: [],
      error: "BLOB_READ_WRITE_TOKEN is not configured.",
    };
  }

  try {
    const { list } = await import("@vercel/blob");
    const result = await list({ limit: 100 });
    return {
      success: true,
      configured: true,
      blobs: (result.blobs || []).map((b) => ({
        url: b.url,
        pathname: b.pathname,
        size: b.size,
        uploadedAt: b.uploadedAt,
      })),
    };
  } catch (error) {
    return {
      success: false,
      configured: true,
      blobs: [],
      error: error.message || "Failed to list Vercel Blob media.",
    };
  }
}

export async function uploadBlobMedia(formData) {
  try {
    await requireAdmin();
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return {
        success: false,
        error: "BLOB_READ_WRITE_TOKEN is not configured.",
      };
    }

    const file = formData?.get("file");
    if (!file || typeof file === "string") {
      return { success: false, error: "No file provided." };
    }

    if (file.size > 10 * 1024 * 1024) {
      return { success: false, error: "File exceeds 10 MB limit." };
    }

    const safeName = String(file.name || "upload")
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 120);

    const { put } = await import("@vercel/blob");
    const blob = await put(`admin/${Date.now()}-${safeName}`, file, {
      access: "public",
    });

    await recordAdminActivity({
      action: "upload",
      entityType: "media",
      entityId: blob.pathname,
      summary: `Uploaded media file "${safeName}"`,
      details: { url: blob.url, size: file.size },
    });

    return { success: true, blob };
  } catch (error) {
    return {
      success: false,
      error: error.message || "Upload failed.",
    };
  }
}

export async function deleteBlobMedia(url) {
  try {
    await requireAdmin();
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return {
        success: false,
        error: "BLOB_READ_WRITE_TOKEN is not configured.",
      };
    }
    if (!url || typeof url !== "string") {
      return { success: false, error: "Blob URL is required." };
    }

    const { del } = await import("@vercel/blob");
    await del(url);

    await recordAdminActivity({
      action: "delete",
      entityType: "media",
      entityId: url,
      summary: `Deleted media asset`,
      details: { url },
    });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error.message || "Failed to delete media asset.",
    };
  }
}

export async function invalidateSystemCaches(target = "all") {
  try {
    await requireAdmin();
    clearIsolateSnapshotCache();
    await syncSnapshotToKv();
    if (target === "site-config" || target === "all") {
      revalidateTag("site-config");
    }
    if (target === "video-sources" || target === "all") {
      revalidateTag("video-sources");
    }
    revalidatePath("/", "layout");
    revalidatePath("/abmin");

    await recordAdminActivity({
      action: "cache_invalidate",
      entityType: "system",
      summary: `Invalidated cache target: ${target}`,
    });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error.message || "Failed to invalidate caches.",
    };
  }
}

export async function getActivityLogs(entityType = "all", limit = 50) {
  await requireAdmin();
  return await getAdminActivityLogs({ entityType, limit });
}

export async function changeAdminPassword({
  currentPassword,
  newPassword,
  confirmPassword,
}) {
  try {
    await requireAdmin();

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      typeof confirmPassword !== "string"
    ) {
      return { success: false, error: "All password fields are required." };
    }

    if (newPassword.length < 8) {
      return {
        success: false,
        error: "New password must be at least 8 characters long.",
      };
    }

    if (newPassword.length > 128) {
      return {
        success: false,
        error: "New password must be 128 characters or fewer.",
      };
    }

    if (newPassword !== confirmPassword) {
      return {
        success: false,
        error: "New password and confirmation do not match.",
      };
    }

    const currentValid = await verifyAdminCredentials(currentPassword);
    if (!currentValid) {
      return { success: false, error: "Current password is incorrect." };
    }

    await setCustomAdminPassword(newPassword);

    // Refresh signed session cookie so the admin stays signed in
    const token = await mintAdminCookieToken();
    const cookieStore = await cookies();
    cookieStore.set("admin_token", token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    await recordAdminActivity({
      action: "update",
      entityType: "security",
      summary: "Changed admin panel password",
    });

    return { success: true };
  } catch (error) {
    console.error("changeAdminPassword error:", error);
    return {
      success: false,
      error: error.message || "Failed to update admin password.",
    };
  }
}

export async function resetAdminPasswordToEnv({ currentPassword }) {
  try {
    await requireAdmin();
    const currentValid = await verifyAdminCredentials(currentPassword || "");
    if (!currentValid) {
      return { success: false, error: "Current password is incorrect." };
    }

    await clearCustomAdminPassword();

    await recordAdminActivity({
      action: "reset",
      entityType: "security",
      summary: "Reset admin password to environment variable default",
    });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error.message || "Failed to reset admin password.",
    };
  }
}

export async function populateDiscoveryArtworkAdmin(discovery, sectionKey = "all") {
  try {
    await requireAdmin();
    if (!discovery || typeof discovery !== "object") {
      return { success: false, error: "Invalid discovery config." };
    }

    const validMap = {
      moods: "moods",
      services: "services",
      world: "world",
      timeMachine: "time_machine",
    };

    const visibleTypes = new Set(
      sectionKey === "all"
        ? Object.values(validMap)
        : validMap[sectionKey]
          ? [validMap[sectionKey]]
          : [],
    );

    if (visibleTypes.size === 0) {
      return { success: false, error: "Unsupported discovery section." };
    }

    // Build a version that includes all items (even hidden) for admin preview/fill
    const allItemsDiscovery = {};
    for (const [k, v] of Object.entries(discovery)) {
      if (v && Array.isArray(v.items)) {
        allItemsDiscovery[k] = {
          ...v,
          items: v.items.map((item) => ({ ...item, visible: true })),
        };
      } else {
        allItemsDiscovery[k] = v;
      }
    }

    const hydrated = await hydrateDiscoveryData(allItemsDiscovery, visibleTypes, {
      forceRefresh: true,
    });

    const mergeBack = (origItems = [], hydratedItems = []) => {
      const byId = new Map(hydratedItems.map((h) => [h.id, h]));
      return origItems.map((item) => {
        const hit = byId.get(item.id);
        return {
          ...item,
          imageUrl: hit?.resolvedPath || item.imageUrl || "",
        };
      });
    };

    const nextDiscovery = { ...discovery };
    let filledCount = 0;

    if (visibleTypes.has("moods") && discovery.moods?.items) {
      const merged = mergeBack(discovery.moods.items, hydrated.moods);
      filledCount += hydrated.moods.filter((h) => h.resolvedPath).length;
      nextDiscovery.moods = { ...discovery.moods, items: merged };
    }
    if (visibleTypes.has("services") && discovery.services?.items) {
      const merged = mergeBack(discovery.services.items, hydrated.services);
      filledCount += hydrated.services.filter((h) => h.resolvedPath).length;
      nextDiscovery.services = { ...discovery.services, items: merged };
    }
    if (visibleTypes.has("world") && discovery.world?.items) {
      const merged = mergeBack(discovery.world.items, hydrated.world);
      filledCount += hydrated.world.filter((h) => h.resolvedPath).length;
      nextDiscovery.world = { ...discovery.world, items: merged };
    }
    if (visibleTypes.has("time_machine") && discovery.timeMachine?.items) {
      const merged = mergeBack(discovery.timeMachine.items, hydrated.timeMachine);
      filledCount += hydrated.timeMachine.filter((h) => h.resolvedPath).length;
      nextDiscovery.timeMachine = { ...discovery.timeMachine, items: merged };
    }

    return { success: true, discovery: nextDiscovery, filledCount };
  } catch (error) {
    console.error("populateDiscoveryArtworkAdmin error:", error);
    return {
      success: false,
      error: error.message || "Failed to fetch TMDB artwork.",
    };
  }
}
