import { cache } from "react";
import { recordMetric } from "@/lib/metrics";
import { recordSearchDiag } from "@/lib/search-diagnostics";

const TMDB_BASE = "https://api.themoviedb.org/3";
const DEFAULT_TIMEOUT_MS = 8000;
const MAX_RETRIES = 2;
const RESPONSE_CACHE_MAX = 400;
const NEGATIVE_CACHE_TTL_MS = 60 * 1000;

const inFlightRequests = new Map();
const responseCache = new Map();

function getCachedResponse(url) {
  const entry = responseCache.get(url);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    responseCache.delete(url);
    return null;
  }
  // Refresh LRU order
  responseCache.delete(url);
  responseCache.set(url, entry);
  return entry;
}

function setCachedResponse(url, value, ttlMs, isError = false) {
  if (responseCache.size >= RESPONSE_CACHE_MAX) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) responseCache.delete(oldestKey);
  }
  responseCache.set(url, {
    value,
    isError,
    expiresAt: Date.now() + ttlMs,
  });
}

export function getTmdbApiKey() {
  return process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || "";
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeoutAndRetry(url, revalidateSeconds, externalSignal = null) {
  let lastError;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (externalSignal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }

    const isSearchUrl = url.includes("/search/multi");
    const t0 = isSearchUrl ? Date.now() : 0;

    try {
      recordMetric("tmdbRequests", 1);
      if (isSearchUrl) recordSearchDiag("tmdbUpstreamRequests", 1);
      const res = await fetch(url, {
        signal: controller.signal,
        next: { revalidate: revalidateSeconds },
      });
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
      if (isSearchUrl) {
        recordSearchDiag("tmdbUpstreamTotalMs", Date.now() - t0);
      }

      if (res.ok) {
        return await res.json();
      }

      // Only retry on rate-limit (429) or transient 5xx errors
      if ((res.status === 429 || res.status >= 500) && attempt < MAX_RETRIES) {
        const retryAfter = Number(res.headers.get("retry-after"));
        const delay =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.min(retryAfter * 1000, 3000)
            : 300 * Math.pow(3, attempt);
        await sleep(delay);
        continue;
      }

      if (!res.ok) {
        const body = await res.text();

        if (res.status !== 404) {
          console.error("[TMDB API ERROR]", {
            url,
            status: res.status,
            statusText: res.statusText,
            response: body,
          });
        }

        const error = new Error(
          `TMDB HTTP ${res.status}: ${body || res.statusText}`,
        );

        error.status = res.status;
        throw error;
      }
    } catch (err) {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
      lastError = err;

      if (externalSignal?.aborted) {
        throw err;
      }

      if (err.name === "AbortError" && attempt < MAX_RETRIES) {
        await sleep(300 * Math.pow(3, attempt));
        continue;
      }
      if (
        attempt >= MAX_RETRIES ||
        (err.status && err.status < 500 && err.status !== 429)
      ) {
        recordMetric("tmdbErrors", 1);
        throw err;
      }
    }
  }

  recordMetric("tmdbErrors", 1);
  throw lastError;
}

/**
 * Centralized TMDB fetch with:
 * - In-flight promise deduplication across concurrent callers
 * - Timeout protection & bounded exponential backoff retries
 * - Next.js Data Cache revalidation
 */
export async function tmdbFetch(
  path,
  params = {},
  revalidateSeconds = 3600,
  externalSignal = null,
) {
  const apiKey = getTmdbApiKey();
  if (!apiKey) {
    throw new Error("TMDB API key is not configured.");
  }

  const searchParams = new URLSearchParams({
    api_key: apiKey,
    language: "en-US",
  });

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  }

  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${TMDB_BASE}${cleanPath}?${searchParams.toString()}`;
  const isSearchUrl = cleanPath === "/search/multi";

  const cached = getCachedResponse(url);
  if (cached) {
    recordMetric("tmdbCacheHits", 1);
    if (isSearchUrl) recordSearchDiag("apiCacheHits", 1);
    if (cached.isError) throw cached.value;
    return cached.value;
  }

  if (inFlightRequests.has(url)) {
    recordMetric("tmdbCacheHits", 1);
    if (isSearchUrl) recordSearchDiag("apiInFlightDeduplicated", 1);
    return inFlightRequests.get(url);
  }

  const ttlMs = Math.min(Math.max(Number(revalidateSeconds) || 60, 10), 86400) * 1000;
  const promise = fetchWithTimeoutAndRetry(url, revalidateSeconds, externalSignal)
    .then((data) => {
      setCachedResponse(url, data, ttlMs, false);
      return data;
    })
    .catch((err) => {
      if (err?.status === 404) {
        setCachedResponse(url, err, NEGATIVE_CACHE_TTL_MS, true);
      }
      throw err;
    })
    .finally(() => {
      inFlightRequests.delete(url);
    });

  inFlightRequests.set(url, promise);
  return promise;
}

export const getTrendingAll = cache(async (timeWindow = "day", page = 1) => {
  try {
    const data = await tmdbFetch(`/trending/all/${timeWindow}`, { page }, 3600);
    return data.results || [];
  } catch (error) {
    console.error("TMDB getTrendingAll error:", error.message);
    return [];
  }
});

export const getTrendingMedia = cache(
  async (mediaType = "movie", timeWindow = "day", page = 1) => {
    const data = await tmdbFetch(
      `/trending/${mediaType}/${timeWindow}`,
      { page },
      3600,
    );
    return data;
  },
);

export const getPopularMovies = cache(async (page = 1) => {
  const data = await tmdbFetch("/movie/popular", { page }, 3600);
  return data.results || [];
});

export const getTopRatedMovies = cache(async (page = 1) => {
  try {
    const data = await tmdbFetch("/movie/top_rated", { page }, 86400);
    return data.results || [];
  } catch {
    return [];
  }
});

export const getMovieDetails = cache(async (id) => {
  const data = await tmdbFetch(
    `/movie/${id}`,
    { append_to_response: "credits,videos,recommendations,reviews" },
    1800,
  );
  const genreArr = data?.genres?.map((genre) => genre.name) || [];
  return { data, genreArr, id };
});

export const getTvDetails = cache(async (id) => {
  const data = await tmdbFetch(
    `/tv/${id}`,
    { append_to_response: "credits,videos,recommendations,reviews" },
    3600,
  );
  const genreArr = data?.genres?.map((element) => element.name) || [];
  return { data, genreArr, id };
});

export const getSeasonDetails = cache(async (id, seasonId) => {
  return await tmdbFetch(
    `/tv/${id}/season/${seasonId}`,
    { append_to_response: "credits,videos" },
    3600,
  );
});

export const getEpisodeBundle = cache(async (id, seasonId, epId) => {
  const [seriesData, seasonData, episodeData, recsData] = await Promise.all([
    tmdbFetch(`/tv/${id}`, {}, 3600),
    tmdbFetch(`/tv/${id}/season/${seasonId}`, {}, 3600),
    tmdbFetch(
      `/tv/${id}/season/${seasonId}/episode/${epId}`,
      { append_to_response: "credits,videos" },
      3600,
    ),
    tmdbFetch(`/tv/${id}/recommendations`, {}, 3600).catch(() => ({
      results: [],
    })),
  ]);

  return {
    seriesData,
    seasonData,
    episodeData,
    recommendations: recsData.results || [],
  };
});

export async function searchMulti(query, page = 1, signal = null) {
  const normalizedQuery = String(query || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
  if (normalizedQuery.length < 2) {
    return { results: [], total_pages: 0 };
  }
  return await tmdbFetch(
    "/search/multi",
    { query: normalizedQuery, page, include_adult: false },
    600,
    signal,
  );
}

export async function discoverMedia({
  mediaType = "movie",
  page = 1,
  genres = "",
  providers = "",
  language = "",
  maxRuntime = 0,
  releaseGte = "",
  releaseLte = "",
  sortBy = "popularity.desc",
  voteCountGte = 0,
}) {
  const base = mediaType === "tv" ? "tv" : "movie";
  const hasFilters = Boolean(
    genres ||
      providers ||
      language ||
      maxRuntime ||
      releaseGte ||
      releaseLte ||
      voteCountGte ||
      (sortBy && sortBy !== "popularity.desc"),
  );
  if (hasFilters) {
    const params = {
      page,
      sort_by: sortBy || "popularity.desc",
      include_adult: false,
      include_video: false,
      with_genres: genres || undefined,
      with_watch_providers: providers || undefined,
      watch_region: providers ? "US" : undefined,
      with_original_language: language || undefined,
      "with_runtime.lte": maxRuntime > 0 ? maxRuntime : undefined,
      "vote_count.gte": voteCountGte > 0 ? voteCountGte : undefined,
    };
    if (base === "tv") {
      if (releaseGte) params["first_air_date.gte"] = releaseGte;
      if (releaseLte) params["first_air_date.lte"] = releaseLte;
    } else {
      if (releaseGte) params["primary_release_date.gte"] = releaseGte;
      if (releaseLte) params["primary_release_date.lte"] = releaseLte;
    }
    return await tmdbFetch(`/discover/${base}`, params, 900);
  }
  return await tmdbFetch(`/trending/${base}/day`, { page }, 1800);
}

export const getJustPremieredSeries = cache(
  async (daysBack = 90, page = 1) => {
    try {
      const now = new Date();
      const past = new Date(now);
      past.setDate(now.getDate() - Math.max(7, Math.min(365, Number(daysBack) || 90)));
      const fmt = (d) => d.toISOString().slice(0, 10);
      const data = await discoverMedia({
        mediaType: "tv",
        page,
        releaseGte: fmt(past),
        releaseLte: fmt(now),
        sortBy: "popularity.desc",
        voteCountGte: 5,
      });
      return (data?.results || []).map((item) => ({
        ...item,
        media_type: "tv",
      }));
    } catch {
      return [];
    }
  },
);

export async function getMediaVideosAndLogo(mediaType, id) {
  const type = mediaType === "tv" ? "tv" : "movie";
  const data = await tmdbFetch(
    `/${type}/${id}`,
    {
      append_to_response: "videos,images",
      include_image_language: "en,null",
    },
    86400,
  );
  const videos = data.videos?.results || [];
  const trailer =
    videos.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.official) ||
    videos.find((v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"));
  const logos = data.images?.logos || [];
  const logo =
    logos.find((img) => img.iso_639_1 === "en") ||
    logos[0];
  return {
    trailerKey: trailer?.key || null,
    logoPath: logo?.file_path || null,
  };
}

export async function fetchSpotlightItems(spotlightIds = [], limit = 10) {
  if (Array.isArray(spotlightIds) && spotlightIds.length > 0) {
    const validIds = spotlightIds.slice(0, limit);
    const settled = await Promise.allSettled(
      validIds.map(async (entry) => {
        const mediaType = entry.mediaType === "tv" ? "tv" : "movie";
        const item = await tmdbFetch(`/${mediaType}/${entry.id}`, {}, 3600);
        return { ...item, media_type: mediaType };
      }),
    );
    const items = settled
      .filter((r) => r.status === "fulfilled" && r.value)
      .map((r) => r.value);
    if (items.length > 0) return items;
  }

  const trendingWeek = await getTrendingAll("week", 1);
  return trendingWeek
    .filter((i) => i.media_type === "movie" || i.media_type === "tv")
    .slice(0, limit);
}
