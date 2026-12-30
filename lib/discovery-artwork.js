import { discoverMedia } from "@/lib/tmdb";

export function toTmdbImageUrl(path, size = "w780") {
  if (!path) return "";
  const s = String(path).trim();
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("/")) return `https://image.tmdb.org/t/p/${size}${s}`;
  return "";
}

function pickUniqueCandidate(list = [], field = "backdrop_path", usedKeys = new Set(), mediaType = "movie") {
  const candidates = (list || []).filter(
    (item) => item && (item[field] || item.backdrop_path || item.poster_path),
  );
  // First pass: prefer unused item that has the exact requested image field
  const freshExact = candidates.find(
    (item) => item[field] && !usedKeys.has(`${item.media_type || mediaType}:${item.id}`),
  );
  if (freshExact) return freshExact;

  // Second pass: prefer any unused item with either backdrop or poster
  const freshAny = candidates.find(
    (item) => !usedKeys.has(`${item.media_type || mediaType}:${item.id}`),
  );
  if (freshAny) return freshAny;

  // Fallback: reuse first valid candidate so a card is never empty
  return candidates.find((item) => item[field]) || candidates[0] || null;
}

async function fetchCandidatesForMood(item) {
  const mediaType = item.mediaType === "tv" ? "tv" : "movie";
  const primary = await discoverMedia({
    mediaType,
    genres: item.genres || "",
    maxRuntime: item.maxRuntime || 0,
    voteCountGte: 50,
    sortBy: "popularity.desc",
    page: 1,
  }).catch(() => ({ results: [] }));

  if ((primary?.results || []).length > 0) {
    return { results: primary.results, mediaType };
  }

  // Fallback with relaxed vote count
  const fallback = await discoverMedia({
    mediaType,
    genres: item.genres || "",
    maxRuntime: item.maxRuntime || 0,
    sortBy: "popularity.desc",
    page: 1,
  }).catch(() => ({ results: [] }));

  return { results: fallback?.results || [], mediaType };
}

async function fetchCandidatesForService(item) {
  const providerId = item.providerId || "";
  if (!providerId) return { results: [], mediaType: "movie" };

  // Fetch movie and TV catalogs in parallel so TV-heavy services
  // like Crunchyroll (283) and History (238) always get artwork.
  const [movieRes, tvRes] = await Promise.all([
    discoverMedia({
      mediaType: "movie",
      providers: providerId,
      sortBy: "popularity.desc",
      page: 1,
    }).catch(() => ({ results: [] })),
    discoverMedia({
      mediaType: "tv",
      providers: providerId,
      sortBy: "popularity.desc",
      page: 1,
    }).catch(() => ({ results: [] })),
  ]);

  const movies = (movieRes?.results || []).map((r) => ({ ...r, media_type: "movie" }));
  const shows = (tvRes?.results || []).map((r) => ({ ...r, media_type: "tv" }));

  // Prefer whichever list has valid backdrops, interleaving both for variety
  const combined = movies.length >= shows.length ? [...movies, ...shows] : [...shows, ...movies];
  return { results: combined, mediaType: combined[0]?.media_type || "movie" };
}

async function fetchCandidatesForWorld(item) {
  const language = item.language || "";
  const primary = await discoverMedia({
    mediaType: "movie",
    language,
    voteCountGte: 40,
    sortBy: "popularity.desc",
    page: 1,
  }).catch(() => ({ results: [] }));

  if ((primary?.results || []).length > 0) {
    return { results: primary.results, mediaType: "movie" };
  }

  const tvFallback = await discoverMedia({
    mediaType: "tv",
    language,
    sortBy: "popularity.desc",
    page: 1,
  }).catch(() => ({ results: [] }));

  return { results: tvFallback?.results || [], mediaType: "tv" };
}

async function fetchCandidatesForDecade(item) {
  const primary = await discoverMedia({
    mediaType: "movie",
    releaseGte: item.startDate,
    releaseLte: item.endDate,
    voteCountGte: 300,
    sortBy: "vote_average.desc",
    page: 1,
  }).catch(() => ({ results: [] }));

  if ((primary?.results || []).length > 0) {
    return { results: primary.results, mediaType: "movie" };
  }

  const fallback = await discoverMedia({
    mediaType: "movie",
    releaseGte: item.startDate,
    releaseLte: item.endDate,
    voteCountGte: 30,
    sortBy: "popularity.desc",
    page: 1,
  }).catch(() => ({ results: [] }));

  return { results: fallback?.results || [], mediaType: "movie" };
}

/**
 * Fetches candidate lists in parallel, then assigns unique artwork per card
 * so the same movie/show never repeats across cards.
 */
async function resolveSectionItems(items, fetchFn, field, size, usedKeys, forceRefresh = false) {
  const candidateSets = await Promise.all(
    items.map(async (item) => {
      if (item.imageUrl && !forceRefresh) {
        return { item, skipped: true, results: [], mediaType: item.mediaType || "movie" };
      }
      const { results, mediaType } = await fetchFn(item);
      return { item, skipped: false, results, mediaType };
    }),
  );

  return candidateSets.map(({ item, skipped, results, mediaType }) => {
    if (skipped) {
      return {
        ...item,
        resolvedImage: toTmdbImageUrl(item.imageUrl, size),
        resolvedPath: item.imageUrl,
        resolvedTitle: "",
      };
    }

    const pick = pickUniqueCandidate(results, field, usedKeys, mediaType);
    if (pick) {
      usedKeys.add(`${pick.media_type || mediaType}:${pick.id}`);
    }
    const rawPath = pick?.[field] || pick?.backdrop_path || pick?.poster_path || "";
    return {
      ...item,
      resolvedImage: toTmdbImageUrl(rawPath, size),
      resolvedPath: rawPath,
      resolvedTitle: pick?.title || pick?.name || "",
    };
  });
}

export async function hydrateDiscoveryData(
  discovery = {},
  visibleTypes = new Set(),
  options = {},
) {
  const { forceRefresh = false } = options;
  const usedKeys = new Set();

  const result = {
    moods: [],
    services: [],
    world: [],
    timeMachine: [],
  };

  if (visibleTypes.has("moods")) {
    const items = (discovery?.moods?.items || []).filter((i) => i.visible !== false);
    result.moods = await resolveSectionItems(
      items,
      fetchCandidatesForMood,
      "backdrop_path",
      "w780",
      usedKeys,
      forceRefresh,
    );
  }

  if (visibleTypes.has("services")) {
    const items = (discovery?.services?.items || []).filter((i) => i.visible !== false);
    result.services = await resolveSectionItems(
      items,
      fetchCandidatesForService,
      "backdrop_path",
      "w780",
      usedKeys,
      forceRefresh,
    );
  }

  if (visibleTypes.has("world")) {
    const items = (discovery?.world?.items || []).filter((i) => i.visible !== false);
    result.world = await resolveSectionItems(
      items,
      fetchCandidatesForWorld,
      "backdrop_path",
      "w780",
      usedKeys,
      forceRefresh,
    );
  }

  if (visibleTypes.has("time_machine")) {
    const items = (discovery?.timeMachine?.items || []).filter((i) => i.visible !== false);
    result.timeMachine = await resolveSectionItems(
      items,
      fetchCandidatesForDecade,
      "poster_path",
      "w500",
      usedKeys,
      forceRefresh,
    );
  }

  return result;
}
