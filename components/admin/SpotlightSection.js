"use client";

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Search,
  Plus,
  Trash2,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Save,
  Loader2,
  Film,
  Tv,
  Star,
  Play,
  Info,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Smartphone,
  RefreshCw,
  RotateCcw,
  Edit3,
  Eye,
} from "lucide-react";
import {
  SectionCard,
  StatusBadge,
  FieldRow,
  adminInputCls,
  adminSelectCls,
  adminBtnPrimary,
  adminBtnSecondary,
} from "./ui";
import {
  searchTmdbAdmin,
  getTmdbItemDetailsAdmin,
  refreshContentOverrideMetadata,
  getLiveTrendingSpotlightAdmin,
} from "@/app/abmin/action";

function getBackdropUrl(ov) {
  if (ov?.customBackdrop) return ov.customBackdrop;
  if (ov?.backdropPath) return `https://image.tmdb.org/t/p/w780${ov.backdropPath}`;
  if (ov?.customPoster) return ov.customPoster;
  if (ov?.posterPath) return `https://image.tmdb.org/t/p/w780${ov.posterPath}`;
  return "";
}

function getPosterUrl(ov) {
  if (ov?.customPoster) return ov.customPoster;
  if (ov?.posterPath) return `https://image.tmdb.org/t/p/w500${ov.posterPath}`;
  if (ov?.customBackdrop) return ov.customBackdrop;
  if (ov?.backdropPath) return `https://image.tmdb.org/t/p/w500${ov.backdropPath}`;
  return "";
}

export default function SpotlightSection({
  config,
  setConfig,
  onSave,
  onConfigReplaced,
  onNotify,
  isPending,
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [previewDevice, setPreviewDevice] = useState("desktop"); // "desktop" | "mobile"
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const [query, setQuery] = useState("");
  const [mediaTypeFilter, setMediaTypeFilter] = useState("multi");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [manualToken, setManualToken] = useState("");
  const [syncingKey, setSyncingKey] = useState(null);
  const [liveTrending, setLiveTrending] = useState([]);
  const [loadingTrending, setLoadingTrending] = useState(false);
  const hydratedKeysRef = React.useRef(new Set());

  const homepage = config?.homepage || {};
  const features = homepage.features || {};
  const spotlightIds = homepage.spotlightIds || [];
  const overrides = homepage.contentOverrides || {};
  const sections = homepage.sections || [];
  const spotlightSectionIdx = sections.findIndex((s) => s.type === "spotlight");
  const spotlightSection =
    spotlightSectionIdx >= 0 ? sections[spotlightSectionIdx] : null;
  const maxSlides = spotlightSection?.itemLimit || 10;

  useEffect(() => {
    if (spotlightIds.length === 0) {
      setSelectedIndex(0);
    } else if (selectedIndex >= spotlightIds.length) {
      setSelectedIndex(spotlightIds.length - 1);
    }
  }, [spotlightIds.length, selectedIndex]);

  // Fetch currently live auto-trending spotlight items when Spotlight Studio opens
  useEffect(() => {
    let cancelled = false;
    setLoadingTrending(true);
    getLiveTrendingSpotlightAdmin(maxSlides)
      .then((res) => {
        if (!cancelled && res?.success) {
          setLiveTrending(res.results || []);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingTrending(false);
      });
    return () => {
      cancelled = true;
    };
  }, [maxSlides]);

  const activeEntry = spotlightIds[selectedIndex] || null;
  const activeType = activeEntry?.mediaType === "tv" ? "tv" : "movie";
  const activeKey = activeEntry ? `${activeType}:${activeEntry.id}` : null;
  const activeOv = activeKey ? overrides[activeKey] || {} : {};

  // Auto-hydrate missing TMDB metadata for ALL items in the spotlight queue
  useEffect(() => {
    const missing = spotlightIds
      .map((entry) => {
        const mt = entry.mediaType === "tv" ? "tv" : "movie";
        const key = `${mt}:${entry.id}`;
        const ov = overrides[key] || {};
        return { entry, mt, key, needsFetch: !ov.posterPath && !ov.backdropPath };
      })
      .filter(({ key, needsFetch }) => needsFetch && !hydratedKeysRef.current.has(key));

    if (missing.length === 0) return;

    missing.forEach(({ key }) => hydratedKeysRef.current.add(key));
    let cancelled = false;

    Promise.all(
      missing.slice(0, 12).map(async ({ entry, mt, key }) => {
        const res = await getTmdbItemDetailsAdmin(mt, entry.id).catch(() => null);
        return res?.success && res.item ? { entry, mt, key, item: res.item } : null;
      }),
    ).then((results) => {
      if (cancelled) return;
      const valid = results.filter(Boolean);
      if (valid.length === 0) return;
      setConfig((prev) => {
        const nextOverrides = { ...(prev.homepage?.contentOverrides || {}) };
        for (const { entry, mt, key, item } of valid) {
          const prevOv = nextOverrides[key] || {};
          nextOverrides[key] = {
            ...prevOv,
            id: String(entry.id),
            mediaType: mt,
            tmdbTitle:
              item.title || item.name || prevOv.tmdbTitle || `TMDB #${entry.id}`,
            posterPath: item.poster_path || prevOv.posterPath || "",
            backdropPath: item.backdrop_path || prevOv.backdropPath || "",
            releaseDate:
              item.release_date || item.first_air_date || prevOv.releaseDate || "",
            voteAverage: Number(item.vote_average) || 0,
            status: prevOv.status || "published",
            featured: true,
            syncedAt: new Date().toISOString(),
          };
        }
        return {
          ...prev,
          homepage: { ...prev.homepage, contentOverrides: nextOverrides },
        };
      });
    });

    return () => {
      cancelled = true;
    };
  }, [spotlightIds, overrides, setConfig]);

  const updateFeature = (key, val) => {
    setConfig((prev) => ({
      ...prev,
      homepage: {
        ...prev.homepage,
        features: {
          ...(prev.homepage?.features || {}),
          [key]: val,
        },
      },
    }));
  };

  const updateSpotlightLimit = (limit) => {
    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 20);
    setConfig((prev) => {
      const nextSections = [...(prev.homepage?.sections || [])];
      const idx = nextSections.findIndex((s) => s.type === "spotlight");
      if (idx >= 0) {
        nextSections[idx] = { ...nextSections[idx], itemLimit: safeLimit };
      }
      return {
        ...prev,
        homepage: { ...prev.homepage, sections: nextSections },
      };
    });
  };

  const updateOverrideField = (key, patch) => {
    if (!key) return;
    const [mt, id] = key.split(":");
    setConfig((prev) => {
      const existing = prev.homepage?.contentOverrides?.[key] || {
        id,
        mediaType: mt,
        status: "published",
        featured: true,
      };
      return {
        ...prev,
        homepage: {
          ...prev.homepage,
          contentOverrides: {
            ...(prev.homepage?.contentOverrides || {}),
            [key]: { ...existing, ...patch },
          },
        },
      };
    });
  };

  const resetOverrideCustomFields = (key) => {
    updateOverrideField(key, {
      customTitle: "",
      customOverview: "",
      customBackdrop: "",
      customPoster: "",
    });
    if (onNotify) onNotify("Cleared custom overrides for this slide.");
  };

  const moveSpotlight = (fromIndex, toIndex) => {
    if (
      toIndex < 0 ||
      toIndex >= spotlightIds.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const next = [...spotlightIds];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setConfig((prev) => ({
      ...prev,
      homepage: { ...prev.homepage, spotlightIds: next },
    }));
    if (selectedIndex === fromIndex) {
      setSelectedIndex(toIndex);
    }
  };

  const seedFromLive = (excludeKey = null, extraEntry = null) => {
    const nextList = [];
    const nextOverrides = { ...(config.homepage?.contentOverrides || {}) };
    const seen = new Set();

    for (const item of liveTrending) {
      const mt = item.media_type === "tv" ? "tv" : "movie";
      const key = `${mt}:${item.id}`;
      if (excludeKey && key === excludeKey) continue;
      if (seen.has(key)) continue;
      seen.add(key);
      nextList.push({ mediaType: mt, id: String(item.id) });
      const prevOv = nextOverrides[key] || {};
      nextOverrides[key] = {
        ...prevOv,
        id: String(item.id),
        mediaType: mt,
        tmdbTitle: item.title || item.name || prevOv.tmdbTitle || `TMDB #${item.id}`,
        posterPath: item.poster_path || prevOv.posterPath || "",
        backdropPath: item.backdrop_path || prevOv.backdropPath || "",
        releaseDate: item.release_date || prevOv.releaseDate || "",
        voteAverage: Number(item.vote_average) || 0,
        status: prevOv.status || "published",
        featured: true,
        syncedAt: new Date().toISOString(),
      };
    }

    if (extraEntry) {
      const { mt, id, meta } = extraEntry;
      const key = `${mt}:${id}`;
      if (!seen.has(key)) {
        nextList.push({ mediaType: mt, id: String(id) });
        if (meta) {
          const prevOv = nextOverrides[key] || {};
          nextOverrides[key] = {
            ...prevOv,
            id: String(id),
            mediaType: mt,
            tmdbTitle: meta.title || meta.name || prevOv.tmdbTitle || `TMDB #${id}`,
            posterPath: meta.poster_path || prevOv.posterPath || "",
            backdropPath: meta.backdrop_path || prevOv.backdropPath || "",
            releaseDate:
              meta.release_date || meta.first_air_date || prevOv.releaseDate || "",
            voteAverage: Number(meta.vote_average) || 0,
            status: prevOv.status || "published",
            featured: true,
            syncedAt: new Date().toISOString(),
          };
        }
      }
    }

    setConfig((prev) => ({
      ...prev,
      homepage: {
        ...prev.homepage,
        spotlightIds: nextList,
        contentOverrides: nextOverrides,
      },
    }));
    return nextList.length;
  };

  const addSpotlightEntry = (mediaType, id, meta = null) => {
    const cleanType = mediaType === "tv" ? "tv" : "movie";
    const cleanId = String(id || "").replace(/[^0-9]/g, "");
    if (!cleanId) return;
    const key = `${cleanType}:${cleanId}`;

    // If starting from the live auto-trending set, keep all existing live items and append this one
    if (spotlightIds.length === 0 && liveTrending.length > 0) {
      const len = seedFromLive(null, { mt: cleanType, id: cleanId, meta });
      setSelectedIndex(Math.max(0, len - 1));
      if (onNotify) {
        onNotify(
          `Kept live spotlight items and added ${meta?.title || meta?.name || key}.`,
        );
      }
      return;
    }

    if (
      spotlightIds.some(
        (s) => `${s.mediaType === "tv" ? "tv" : "movie"}:${s.id}` === key,
      )
    ) {
      if (onNotify) onNotify("This title is already in Spotlight.");
      return;
    }

    const nextIndex = spotlightIds.length;
    setConfig((prev) => {
      const existingList = prev.homepage?.spotlightIds || [];
      const nextOverrides = { ...(prev.homepage?.contentOverrides || {}) };
      if (meta) {
        const prevOv = nextOverrides[key] || {};
        nextOverrides[key] = {
          ...prevOv,
          id: cleanId,
          mediaType: cleanType,
          tmdbTitle: meta.title || meta.name || prevOv.tmdbTitle || `TMDB #${cleanId}`,
          posterPath: meta.poster_path || prevOv.posterPath || "",
          backdropPath: meta.backdrop_path || prevOv.backdropPath || "",
          releaseDate:
            meta.release_date || meta.first_air_date || prevOv.releaseDate || "",
          voteAverage: Number(meta.vote_average) || 0,
          status: prevOv.status || "published",
          featured: true,
          syncedAt: new Date().toISOString(),
        };
      }
      return {
        ...prev,
        homepage: {
          ...prev.homepage,
          spotlightIds: [...existingList, { mediaType: cleanType, id: cleanId }],
          contentOverrides: nextOverrides,
        },
      };
    });
    setSelectedIndex(nextIndex);
    if (onNotify) onNotify(`Added ${meta?.title || meta?.name || key} to Spotlight.`);
  };

  const removeSpotlight = (index) => {
    setConfig((prev) => ({
      ...prev,
      homepage: {
        ...prev.homepage,
        spotlightIds: (prev.homepage?.spotlightIds || []).filter(
          (_, i) => i !== index,
        ),
      },
    }));
  };

  const handleSearch = async (e) => {
    e?.preventDefault();
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    const res = await searchTmdbAdmin(q, mediaTypeFilter, 1);
    setSearching(false);
    if (res.success) {
      setSearchResults((res.results || []).slice(0, 9));
    } else if (onNotify) {
      onNotify(res.error || "TMDB search failed.", "error");
    }
  };

  const handleManualAdd = () => {
    const raw = manualToken.trim();
    if (!raw) return;
    let mt = "movie";
    let id = raw;
    if (raw.includes(":")) {
      const [prefix, rest] = raw.split(":");
      mt = prefix.trim().toLowerCase() === "tv" ? "tv" : "movie";
      id = rest.trim();
    }
    const cleanId = id.replace(/[^0-9]/g, "");
    if (!cleanId) {
      if (onNotify) {
        onNotify("Enter a valid TMDB ID (e.g. movie:550 or tv:1399).", "error");
      }
      return;
    }
    addSpotlightEntry(mt, cleanId);
    setManualToken("");
  };

  const handleRefreshFromTmdb = async () => {
    if (!activeEntry || !activeKey) return;
    setSyncingKey(activeKey);
    const res = await refreshContentOverrideMetadata(activeType, activeEntry.id);
    setSyncingKey(null);
    if (res.success) {
      if (onConfigReplaced) onConfigReplaced(res.config);
      if (onNotify) {
        onNotify(`Refreshed TMDB metadata for ${activeKey}.`);
      }
    } else if (onNotify) {
      onNotify(res.error || "Failed to refresh TMDB metadata.", "error");
    }
  };

  const fallbackLiveItem = spotlightIds.length === 0 ? liveTrending[0] || null : null;
  const previewTitle =
    activeOv.customTitle ||
    activeOv.tmdbTitle ||
    (activeEntry
      ? `${activeType.toUpperCase()} #${activeEntry.id}`
      : fallbackLiveItem?.title || "Auto-Trending Spotlight");
  const previewOverview =
    activeOv.customOverview ||
    fallbackLiveItem?.overview ||
    "Add custom slides to preview and override their hero title, overview, backdrop, and rotation order.";
  const previewYear = (
    activeOv.releaseDate ||
    fallbackLiveItem?.release_date ||
    ""
  ).slice(0, 4);
  const rawRating = activeEntry
    ? Number(activeOv.voteAverage)
    : Number(fallbackLiveItem?.vote_average);
  const previewRating = rawRating > 0 ? rawRating.toFixed(1) : null;
  const previewMediaType = activeEntry
    ? activeType
    : fallbackLiveItem?.media_type === "tv"
      ? "tv"
      : "movie";
  const previewOvOrLive = activeEntry
    ? activeOv
    : fallbackLiveItem
      ? {
          backdropPath: fallbackLiveItem.backdrop_path,
          posterPath: fallbackLiveItem.poster_path,
        }
      : {};
  const previewBg =
    previewDevice === "mobile"
      ? getPosterUrl(previewOvOrLive)
      : getBackdropUrl(previewOvOrLive);

  return (
    <div className="space-y-4">
      {/* Top Action Header Card */}
      <SectionCard
        title="Spotlight Studio"
        description="Preview hero slides, add or remove movies and TV shows, drag to reorder, and customize titles, descriptions, and backdrops."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {spotlightIds.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    homepage: { ...prev.homepage, spotlightIds: [] },
                  }))
                }
                className={adminBtnSecondary}
              >
                Clear Slides
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                onSave(config, "Updated spotlight carousel and overrides")
              }
              disabled={isPending}
              className={adminBtnPrimary}
            >
              {isPending ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              Save Spotlight
            </button>
          </div>
        }
      >
        {/* Main Two-Column Studio Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT: Live Hero Preview + Playback Options */}
          <div className="xl:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Eye size={13} className="text-indigo-400" />
                <span className="font-medium text-zinc-200">
                  Live Hero Preview
                </span>
                {activeEntry && (
                  <StatusBadge status={selectedIndex === 0 ? "info" : "neutral"}>
                    {selectedIndex === 0
                      ? "Slide #1 (Hero LCP)"
                      : `Slide #${selectedIndex + 1} / ${spotlightIds.length}`}
                  </StatusBadge>
                )}
              </div>

              <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-950 p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewDevice("desktop")}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    previewDevice === "desktop"
                      ? "bg-zinc-800 text-zinc-100"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Monitor size={11} /> Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("mobile")}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    previewDevice === "mobile"
                      ? "bg-zinc-800 text-zinc-100"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Smartphone size={11} /> Mobile
                </button>
              </div>
            </div>

            {/* Preview Frame */}
            <div
              className={`mx-auto relative overflow-hidden rounded-xl border border-zinc-800 bg-black shadow-2xl transition-all ${
                previewDevice === "mobile"
                  ? "w-[270px] aspect-[2/3]"
                  : "w-full aspect-[16/9]"
              }`}
            >
              {previewBg ? (
                <img
                  src={previewBg}
                  alt={previewTitle}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex items-center justify-center">
                  <Sparkles size={28} className="text-zinc-700" />
                </div>
              )}

              {/* Gradient scrims matching public SpotlightCarousel */}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/20" />
              {previewDevice === "desktop" && (
                <div className="absolute inset-y-0 left-0 w-3/4 bg-gradient-to-r from-black/85 via-black/35 to-transparent" />
              )}

              {/* Preview Carousel Arrows */}
              {spotlightIds.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex((prev) =>
                        prev === 0 ? spotlightIds.length - 1 : prev - 1,
                      )
                    }
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 rounded-full bg-black/50 p-1.5 text-white/80 hover:bg-black/80 hover:text-white border border-white/10"
                    aria-label="Previous preview slide"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex(
                        (prev) => (prev + 1) % spotlightIds.length,
                      )
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 rounded-full bg-black/50 p-1.5 text-white/80 hover:bg-black/80 hover:text-white border border-white/10"
                    aria-label="Next preview slide"
                  >
                    <ChevronRight size={15} />
                  </button>
                </>
              )}

              {/* Foreground Content */}
              <div
                className={`absolute inset-x-0 bottom-0 z-10 flex flex-col ${
                  previewDevice === "mobile"
                    ? "items-center text-center p-4 gap-2"
                    : "items-start p-5 sm:p-7 gap-2.5 max-w-[78%]"
                }`}
              >
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider">
                  <span className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-0.5 text-white backdrop-blur-sm border border-white/15">
                    {previewMediaType === "tv" ? <Tv size={10} /> : <Film size={10} />}
                    {previewMediaType === "tv" ? "Series" : "Movie"}
                  </span>
                  {previewYear && (
                    <span className="rounded bg-black/50 px-2 py-0.5 text-zinc-200 border border-white/10">
                      {previewYear}
                    </span>
                  )}
                  {previewRating && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-amber-300 border border-amber-400/30">
                      <Star size={10} className="fill-amber-300" />
                      {previewRating}
                    </span>
                  )}
                </div>

                <h3
                  className={`font-black tracking-tight text-white leading-tight drop-shadow ${
                    previewDevice === "mobile"
                      ? "text-lg line-clamp-2"
                      : "text-2xl sm:text-3xl line-clamp-2"
                  }`}
                >
                  {previewTitle}
                </h3>

                {previewDevice === "desktop" && (
                  <p className="text-xs text-zinc-200/85 line-clamp-2 leading-relaxed">
                    {previewOverview}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3 py-1.5 text-[11px] font-bold text-white shadow">
                    <Play size={11} className="fill-white" />
                    Play Now
                  </span>
                  {previewDevice === "desktop" && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 text-[11px] font-medium text-white border border-white/20 backdrop-blur-sm">
                      <Info size={11} />
                      More Info
                    </span>
                  )}
                </div>

                {spotlightIds.length > 1 && (
                  <div className="flex items-center gap-1 pt-1">
                    {spotlightIds.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === selectedIndex
                            ? "w-5 bg-indigo-400"
                            : "w-1.5 bg-white/35 hover:bg-white/60"
                        }`}
                        aria-label={`Preview slide ${idx + 1}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Carousel Playback Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={features.showHeroTrailers !== false}
                  onChange={(e) =>
                    updateFeature("showHeroTrailers", e.target.checked)
                  }
                />
                YouTube Trailers
              </label>
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={features.heroAutoplay !== false}
                  onChange={(e) =>
                    updateFeature("heroAutoplay", e.target.checked)
                  }
                />
                Auto-Advance
              </label>
              <div className="flex items-center justify-between gap-2 text-xs text-zinc-300">
                <span className="text-zinc-400">Max slides</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={maxSlides}
                  onChange={(e) => updateSpotlightLimit(e.target.value)}
                  className={`${adminInputCls} w-16 py-1 px-2 text-center tabular-nums`}
                />
              </div>
            </div>

            {/* Selected Slide Override Editor */}
            {activeEntry && activeKey && (
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Edit3 size={13} className="text-indigo-400" />
                    <h4 className="text-xs font-semibold text-zinc-100">
                      Edit Slide #{selectedIndex + 1} ({activeKey})
                    </h4>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleRefreshFromTmdb}
                      disabled={syncingKey === activeKey}
                      className={adminBtnSecondary}
                    >
                      <RefreshCw
                        size={11}
                        className={syncingKey === activeKey ? "animate-spin" : ""}
                      />
                      Sync TMDB
                    </button>
                    <button
                      type="button"
                      onClick={() => resetOverrideCustomFields(activeKey)}
                      className={adminBtnSecondary}
                    >
                      <RotateCcw size={11} />
                      Reset
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FieldRow label="Custom Title" hint="Optional override">
                    <input
                      className={adminInputCls}
                      value={activeOv.customTitle || ""}
                      placeholder={activeOv.tmdbTitle || "Use TMDB title"}
                      onChange={(e) =>
                        updateOverrideField(activeKey, {
                          customTitle: e.target.value,
                        })
                      }
                    />
                  </FieldRow>

                  <FieldRow label="Custom Backdrop URL" hint="16:9 image">
                    <input
                      className={`${adminInputCls} font-mono text-xs`}
                      value={activeOv.customBackdrop || ""}
                      placeholder="https://... (uses TMDB backdrop if empty)"
                      onChange={(e) =>
                        updateOverrideField(activeKey, {
                          customBackdrop: e.target.value,
                        })
                      }
                    />
                  </FieldRow>

                  <FieldRow
                    label="Custom Overview"
                    hint="Shown below title"
                    className="sm:col-span-2"
                  >
                    <textarea
                      rows={2}
                      className={adminInputCls}
                      value={activeOv.customOverview || ""}
                      placeholder="Short custom synopsis for the hero preview..."
                      onChange={(e) =>
                        updateOverrideField(activeKey, {
                          customOverview: e.target.value,
                        })
                      }
                    />
                  </FieldRow>

                  <FieldRow
                    label="Custom Mobile Poster URL"
                    hint="2:3 image (optional)"
                    className="sm:col-span-2"
                  >
                    <input
                      className={`${adminInputCls} font-mono text-xs`}
                      value={activeOv.customPoster || ""}
                      placeholder="https://... (uses TMDB poster if empty)"
                      onChange={(e) =>
                        updateOverrideField(activeKey, {
                          customPoster: e.target.value,
                        })
                      }
                    />
                  </FieldRow>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Add Movies/TV & Ordered Slide Queue */}
          <div className="xl:col-span-5 space-y-4">
            {/* Search & Add */}
            <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3.5 space-y-3">
              <h4 className="text-xs font-semibold text-zinc-100">
                Add Movie or TV Show
              </h4>
              <form onSubmit={handleSearch} className="flex gap-2">
                <select
                  value={mediaTypeFilter}
                  onChange={(e) => setMediaTypeFilter(e.target.value)}
                  className={`${adminSelectCls} w-24 shrink-0 text-xs`}
                  aria-label="Search media type"
                >
                  <option value="multi">All</option>
                  <option value="movie">Movies</option>
                  <option value="tv">TV</option>
                </select>
                <div className="relative flex-1">
                  <Search
                    size={13}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search TMDB title..."
                    className={`${adminInputCls} pl-8 text-xs`}
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching || !query.trim()}
                  className={adminBtnSecondary}
                >
                  {searching ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    "Search"
                  )}
                </button>
              </form>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualToken}
                  onChange={(e) => setManualToken(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleManualAdd();
                    }
                  }}
                  placeholder="Or paste ID: movie:550 / tv:1399"
                  className={`${adminInputCls} font-mono text-xs`}
                />
                <button
                  type="button"
                  onClick={handleManualAdd}
                  className={adminBtnSecondary}
                >
                  <Plus size={13} /> Add
                </button>
              </div>

              {searchResults.length > 0 && (
                <div className="max-h-64 overflow-y-auto space-y-1.5 pt-1 pr-1">
                  {searchResults.map((item) => {
                    const mt = item.media_type === "tv" ? "tv" : "movie";
                    const key = `${mt}:${item.id}`;
                    const existingIdx = spotlightIds.findIndex(
                      (s) =>
                        `${s.mediaType === "tv" ? "tv" : "movie"}:${s.id}` ===
                        key,
                    );
                    const inList = existingIdx !== -1;
                    const title = item.title || item.name || "Untitled";
                    const year = (
                      item.release_date ||
                      item.first_air_date ||
                      ""
                    ).slice(0, 4);

                    return (
                      <div
                        key={key}
                        className="flex items-center gap-2.5 rounded-md border border-zinc-800/80 bg-zinc-900/70 p-2"
                      >
                        {item.poster_path ? (
                          <img
                            src={`https://image.tmdb.org/t/p/w92${item.poster_path}`}
                            alt={title}
                            className="h-11 w-8 rounded object-cover shrink-0 bg-zinc-800"
                          />
                        ) : (
                          <div className="h-11 w-8 rounded bg-zinc-800 flex items-center justify-center text-zinc-500 shrink-0">
                            {mt === "tv" ? <Tv size={12} /> : <Film size={12} />}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-zinc-100 truncate">
                            {title}
                          </p>
                          <p className="text-[10px] text-zinc-500 uppercase tabular-nums">
                            {mt} #{item.id} {year ? `• ${year}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            inList
                              ? removeSpotlight(existingIdx)
                              : addSpotlightEntry(mt, item.id, item)
                          }
                          className={`rounded border px-2.5 py-1 text-[10px] font-medium transition-colors shrink-0 ${
                            inList
                              ? "border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                              : "border-indigo-500/40 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20"
                          }`}
                        >
                          {inList ? "Remove" : "+ Add"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Ordered Slide Queue */}
            <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-zinc-100">
                  Spotlight Queue ({spotlightIds.length})
                </h4>
                <span className="text-[10px] text-zinc-500">
                  Drag to reorder
                </span>
              </div>

              {spotlightIds.length === 0 ? (
                <div className="space-y-2.5">
                  <div className="rounded-md border border-dashed border-zinc-800 bg-zinc-900/40 px-3 py-2.5 text-[11px] text-zinc-400 flex flex-col gap-2">
                    <p>
                      Showing the{" "}
                      <span className="text-zinc-200 font-medium">
                        live default Spotlight set
                      </span>
                      . Remove any show or add a new one — the rest stay automatically.
                    </p>
                    {liveTrending.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          seedFromLive();
                          if (onNotify) {
                            onNotify(
                              `Copied ${liveTrending.length} live slides to your custom queue.`,
                            );
                          }
                        }}
                        className={`${adminBtnSecondary} w-fit py-1 px-2.5 text-[11px]`}
                      >
                        <Plus size={11} /> Load All Into Editable Queue
                      </button>
                    )}
                  </div>

                  {loadingTrending ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-xs text-zinc-500">
                      <Loader2 size={13} className="animate-spin" /> Loading live spotlight...
                    </div>
                  ) : liveTrending.length === 0 ? (
                    <div className="rounded-md border border-dashed border-zinc-800 py-6 text-center text-xs text-zinc-500">
                      Could not load live trending titles.
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                      {liveTrending.map((item, idx) => {
                        const mt = item.media_type === "tv" ? "tv" : "movie";
                        return (
                          <div
                            key={`${mt}:${item.id}`}
                            className="flex items-center gap-2 rounded-md border border-zinc-800/80 bg-zinc-900/50 p-2"
                          >
                            <span className="font-mono text-[10px] text-zinc-500 w-5 tabular-nums">
                              #{idx + 1}
                            </span>
                            {item.poster_path ? (
                              <img
                                src={`https://image.tmdb.org/t/p/w92${item.poster_path}`}
                                alt={item.title}
                                className="h-10 w-7 rounded object-cover bg-zinc-800 shrink-0"
                              />
                            ) : (
                              <div className="h-10 w-7 rounded bg-zinc-800 flex items-center justify-center text-zinc-500 shrink-0">
                                {mt === "tv" ? <Tv size={11} /> : <Film size={11} />}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs font-medium text-zinc-100 truncate">
                                  {item.title}
                                </p>
                                <StatusBadge status="neutral">
                                  {mt === "tv" ? "TV" : "Movie"}
                                </StatusBadge>
                              </div>
                              <p className="text-[10px] text-zinc-500 font-mono">
                                {mt}:{item.id}
                                {item.release_date ? ` • ${item.release_date.slice(0, 4)}` : ""}
                                {item.vote_average ? ` • ★ ${item.vote_average.toFixed(1)}` : ""}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                seedFromLive(`${mt}:${item.id}`);
                                if (onNotify) {
                                  onNotify(
                                    `Removed "${item.title}" — kept the other ${liveTrending.length - 1} slides.`,
                                  );
                                }
                              }}
                              className="rounded border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[10px] font-medium text-rose-300 hover:bg-rose-500/20 shrink-0"
                              title="Remove just this item and keep the rest"
                            >
                              Remove
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {spotlightIds.map((entry, idx) => {
                    const mt = entry.mediaType === "tv" ? "tv" : "movie";
                    const key = `${mt}:${entry.id}`;
                    const ov = overrides[key] || {};
                    const title =
                      ov.customTitle || ov.tmdbTitle || `${mt.toUpperCase()} #${entry.id}`;
                    const isSelected = idx === selectedIndex;

                    return (
                      <div
                        key={`${key}-${idx}`}
                        draggable
                        onDragStart={() => setDragIndex(idx)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dragOverIndex !== idx) setDragOverIndex(idx);
                        }}
                        onDragLeave={() => {
                          if (dragOverIndex === idx) setDragOverIndex(null);
                        }}
                        onDragEnd={() => {
                          setDragIndex(null);
                          setDragOverIndex(null);
                        }}
                        onDrop={() => {
                          if (dragIndex !== null) moveSpotlight(dragIndex, idx);
                          setDragIndex(null);
                          setDragOverIndex(null);
                        }}
                        onClick={() => setSelectedIndex(idx)}
                        className={`flex items-center gap-2 rounded-md border p-2 cursor-pointer transition-colors ${
                          dragOverIndex === idx && dragIndex !== idx
                            ? "border-indigo-400 bg-indigo-500/15"
                            : isSelected
                              ? "border-indigo-500/60 bg-indigo-500/10"
                              : "border-zinc-800/80 bg-zinc-900/50 hover:bg-zinc-900"
                        }`}
                      >
                        <span
                          className="cursor-grab text-zinc-600 hover:text-zinc-300 shrink-0"
                          title="Drag to reorder"
                        >
                          <GripVertical size={14} />
                        </span>
                        <span className="font-mono text-[10px] text-zinc-500 w-5 tabular-nums">
                          #{idx + 1}
                        </span>
                        {ov.posterPath || ov.customPoster ? (
                          <img
                            src={getPosterUrl(ov)}
                            alt={title}
                            className="h-10 w-7 rounded object-cover bg-zinc-800 shrink-0"
                          />
                        ) : (
                          <div className="h-10 w-7 rounded bg-zinc-800 flex items-center justify-center text-zinc-500 shrink-0">
                            {mt === "tv" ? <Tv size={11} /> : <Film size={11} />}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-zinc-100 truncate">
                            {title}
                          </p>
                          <p className="text-[10px] text-zinc-500 font-mono">
                            {mt}:{entry.id}
                            {ov.customTitle ? " • custom" : ""}
                          </p>
                        </div>
                        <div
                          className="flex items-center gap-0.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => moveSpotlight(idx, idx - 1)}
                            disabled={idx === 0}
                            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-30"
                            aria-label="Move up"
                          >
                            <ArrowUp size={11} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSpotlight(idx, idx + 1)}
                            disabled={idx === spotlightIds.length - 1}
                            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-30"
                            aria-label="Move down"
                          >
                            <ArrowDown size={11} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSpotlight(idx)}
                            className="p-1 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
                            aria-label="Remove slide"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
