"use client";

import React, { useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Trash2,
  Save,
  Loader2,
  LayoutGrid,
  Sparkles,
  Search,
  Film,
  Tv,
  RotateCcw,
} from "lucide-react";
import {
  SectionCard,
  StatusBadge,
  adminInputCls,
  adminSelectCls,
  adminBtnPrimary,
  adminBtnSecondary,
} from "./ui";
import { searchTmdbAdmin } from "@/app/abmin/action";
import { DEFAULT_SITE_CONFIG } from "@/lib/config-schema";
import {
  CARD_STYLE_OPTIONS,
  GRID_DENSITY_OPTIONS,
  DESIGN_PRESET_SETS,
} from "@/lib/design-presets";

export default function HomepageSection({
  config,
  setConfig,
  onSave,
  isPending,
  onNotify = null,
  onOpenSpotlight = null,
}) {
  const [dragIndex, setDragIndex] = useState(null);
  const [spotDragIndex, setSpotDragIndex] = useState(null);
  const [spotDragOverIndex, setSpotDragOverIndex] = useState(null);
  const [spotQuery, setSpotQuery] = useState("");
  const [spotType, setSpotType] = useState("multi");
  const [spotResults, setSpotResults] = useState([]);
  const [spotSearching, setSpotSearching] = useState(false);
  const [manualSpotToken, setManualSpotToken] = useState("");

  const homepage = config?.homepage || {};
  const features = homepage.features || {};
  const sections = homepage.sections || [];
  const collections = homepage.manualCollections || [];
  const spotlightIds = homepage.spotlightIds || [];
  const overrides = homepage.contentOverrides || {};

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
  };

  const removeSpotlight = (index) => {
    setConfig((prev) => ({
      ...prev,
      homepage: {
        ...prev.homepage,
        spotlightIds: (prev.homepage.spotlightIds || []).filter(
          (_, i) => i !== index,
        ),
      },
    }));
  };

  const addSpotlightEntry = (mediaType, id, meta = null) => {
    const cleanType = mediaType === "tv" ? "tv" : "movie";
    const cleanId = String(id || "").replace(/[^0-9]/g, "");
    if (!cleanId) return;
    const key = `${cleanType}:${cleanId}`;

    setConfig((prev) => {
      const existingList = prev.homepage.spotlightIds || [];
      if (
        existingList.some(
          (s) => `${s.mediaType === "tv" ? "tv" : "movie"}:${s.id}` === key,
        )
      ) {
        return prev;
      }
      const nextOverrides = { ...(prev.homepage.contentOverrides || {}) };
      if (meta && !nextOverrides[key]) {
        nextOverrides[key] = {
          id: cleanId,
          mediaType: cleanType,
          tmdbTitle: meta.title || meta.name || `TMDB #${cleanId}`,
          posterPath: meta.poster_path || "",
          backdropPath: meta.backdrop_path || "",
          releaseDate: meta.release_date || meta.first_air_date || "",
          voteAverage: Number(meta.vote_average) || 0,
          status: "published",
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
  };

  const handleSpotlightSearch = async (e) => {
    e?.preventDefault();
    const q = spotQuery.trim();
    if (!q) return;
    setSpotSearching(true);
    const res = await searchTmdbAdmin(q, spotType, 1);
    setSpotSearching(false);
    if (res.success) {
      setSpotResults((res.results || []).slice(0, 9));
    } else if (onNotify) {
      onNotify(res.error || "TMDB search failed.", "error");
    }
  };

  const handleManualSpotlightAdd = () => {
    const raw = manualSpotToken.trim();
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
      if (onNotify) onNotify("Enter a valid TMDB ID (e.g. movie:550 or tv:1399).", "error");
      return;
    }
    addSpotlightEntry(mt, cleanId);
    setManualSpotToken("");
  };

  const countCollectionIds = (str) =>
    String(str || "")
      .split(",")
      .map((s) => s.trim())
      .filter((t) => /^(movie:|tv:)?\d+$/i.test(t)).length;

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

  const moveSection = (fromIndex, toIndex) => {
    if (
      toIndex < 0 ||
      toIndex >= sections.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const next = [...sections];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setConfig((prev) => ({
      ...prev,
      homepage: { ...prev.homepage, sections: next },
    }));
  };

  const updateSection = (index, patch) => {
    setConfig((prev) => {
      const next = [...prev.homepage.sections];
      next[index] = { ...next[index], ...patch };
      return {
        ...prev,
        homepage: { ...prev.homepage, sections: next },
      };
    });
  };

  const addCollectionSection = () => {
    const colId = `col-${Date.now()}`;
    setConfig((prev) => ({
      ...prev,
      homepage: {
        ...prev.homepage,
        manualCollections: [
          ...(prev.homepage.manualCollections || []),
          { id: colId, title: "Curated Collection", tmdbIds: "" },
        ],
        sections: [
          ...(prev.homepage.sections || []),
          {
            id: `sec-${Date.now()}`,
            type: "collection",
            title: "Curated Collection",
            description: "Hand-picked titles",
            visible: true,
            itemLimit: 10,
            collectionId: colId,
          },
        ],
      },
    }));
  };

  const removeSection = (index) => {
    setConfig((prev) => ({
      ...prev,
      homepage: {
        ...prev.homepage,
        sections: prev.homepage.sections.filter((_, i) => i !== index),
      },
    }));
  };

  const addManualCollection = () => {
    setConfig((prev) => ({
      ...prev,
      homepage: {
        ...prev.homepage,
        manualCollections: [
          ...(prev.homepage.manualCollections || []),
          { id: `col-${Date.now()}`, title: "New Collection", tmdbIds: "" },
        ],
      },
    }));
  };

  return (
    <div className="space-y-4">
      {/* Default Layout & Quality Features */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard
          title="Default Homepage Layout"
          description="Choose the default experience for visitors and whether they can toggle layouts."
        >
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              {[
                {
                  id: "default",
                  label: "Classic Spotlight",
                  desc: "Full-bleed carousel + Top 10 + Grid",
                },
                {
                  id: "editorial",
                  label: "Editorial Showcase",
                  desc: "Swiss split hero + curated bento grids",
                },
              ].map((opt) => {
                const selected =
                  (homepage.defaultLayout || "default") === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        homepage: { ...prev.homepage, defaultLayout: opt.id },
                      }))
                    }
                    className={`rounded-md border p-3 text-left transition-colors ${
                      selected
                        ? "border-indigo-500/60 bg-indigo-500/10 text-zinc-100"
                        : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <p className="text-xs font-semibold">{opt.label}</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">{opt.desc}</p>
                  </button>
                );
              })}
            </div>

            <label className="flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={homepage.allowLayoutSwitch !== false}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    homepage: {
                      ...prev.homepage,
                      allowLayoutSwitch: e.target.checked,
                    },
                  }))
                }
              />
              Allow visitors to switch layouts in Settings
            </label>

            <div className="pt-2 border-t border-zinc-800/80 space-y-2">
              <p className="text-[11px] font-medium text-zinc-400">
                Default Browse Mode
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "pagination", label: "Paginated Pages" },
                  { id: "infinite", label: "Infinite Scroll" },
                ].map((opt) => {
                  const selected =
                    (homepage.browseMode || "pagination") === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          homepage: { ...prev.homepage, browseMode: opt.id },
                        }))
                      }
                      className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                        selected
                          ? "border-indigo-500/60 bg-indigo-500/10 text-zinc-100"
                          : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <label className="flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={homepage.allowBrowseModeSwitch !== false}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      homepage: {
                        ...prev.homepage,
                        allowBrowseModeSwitch: e.target.checked,
                      },
                    }))
                  }
                />
                Allow visitors to switch Pagination / Infinite Scroll
              </label>
            </div>

            <div className="pt-2 border-t border-border/60 space-y-3">
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Quick Design Sets (applies layout + card + density + corners)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {DESIGN_PRESET_SETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          visual: {
                            ...(prev.visual || {}),
                            borderRadius: preset.borderRadiusPreset,
                          },
                          homepage: {
                            ...prev.homepage,
                            defaultLayout: preset.layout,
                            cardStyle: preset.cardStyle,
                            gridDensity: preset.gridDensity,
                          },
                        }))
                      }
                      className="rounded-lg border border-border/70 bg-background/60 hover:bg-accent/50 hover:border-primary/40 p-2.5 text-left transition-colors"
                    >
                      <p className="text-xs font-semibold text-foreground">
                        {preset.label}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                        {preset.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Media Card Design
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {CARD_STYLE_OPTIONS.map((opt) => {
                    const selected = (homepage.cardStyle || "overlay") === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            homepage: { ...prev.homepage, cardStyle: opt.id },
                          }))
                        }
                        className={`rounded-lg border p-2.5 text-left transition-colors ${
                          selected
                            ? "border-primary/60 bg-primary/10 text-foreground"
                            : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <p className="text-xs font-semibold truncate">
                          {opt.label}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Grid Density
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {GRID_DENSITY_OPTIONS.map((opt) => {
                    const selected =
                      (homepage.gridDensity || "comfortable") === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            homepage: { ...prev.homepage, gridDensity: opt.id },
                          }))
                        }
                        className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? "border-primary/60 bg-primary/10 text-primary"
                            : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Homepage Features & Modules"
          description="Toggle quality-of-life modules and discovery rows on the public homepage."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              ["showHeroTrailers", "Hero Spotlight YouTube Trailers"],
              ["heroAutoplay", "Hero Spotlight Auto-Advance"],
              ["showQuickFilters", "Quick Media Filters (All/Movies/TV)"],
              ["showRecommended", "Because You Watched Row"],
              ["showTopRatedRow", "Top Rated Movies Row"],
              ["showRatings", "Show TMDB Rating Badges"],
              ["compactGrid", "Compact Row Card Density"],
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300"
              >
                <input
                  type="checkbox"
                  checked={
                    key === "compactGrid"
                      ? Boolean(features[key])
                      : features[key] !== false
                  }
                  onChange={(e) => updateFeature(key, e.target.checked)}
                />
                {label}
              </label>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Spotlight Carousel Manager */}
      <SectionCard
        title="Spotlight Carousel Manager"
        description="Curate and reorder hero carousel slides (#1 is the first image visitors see / LCP hero). Leave empty to use daily trending automatically."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {onOpenSpotlight && (
              <button
                type="button"
                onClick={onOpenSpotlight}
                className={adminBtnSecondary}
              >
                <Sparkles size={13} /> Open Spotlight Studio
              </button>
            )}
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
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={() => onSave(config, "Updated spotlight carousel")}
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-4">
          <form onSubmit={handleSpotlightSearch} className="flex gap-2">
            <select
              value={spotType}
              onChange={(e) => setSpotType(e.target.value)}
              className={`${adminSelectCls} w-28 shrink-0`}
              aria-label="Spotlight search media type"
            >
              <option value="multi">All</option>
              <option value="movie">Movies</option>
              <option value="tv">TV Shows</option>
            </select>
            <div className="relative flex-1">
              <Search
                size={13}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />
              <input
                type="text"
                value={spotQuery}
                onChange={(e) => setSpotQuery(e.target.value)}
                placeholder="Search movie or TV show..."
                className={`${adminInputCls} pl-8`}
              />
            </div>
            <button
              type="submit"
              disabled={spotSearching || !spotQuery.trim()}
              className={adminBtnSecondary}
            >
              {spotSearching ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                "Search"
              )}
            </button>
          </form>

          <div className="flex gap-2">
            <input
              type="text"
              value={manualSpotToken}
              onChange={(e) => setManualSpotToken(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleManualSpotlightAdd();
                }
              }}
              placeholder="Paste ID (e.g. movie:550 or tv:1399)"
              className={`${adminInputCls} font-mono`}
            />
            <button
              type="button"
              onClick={handleManualSpotlightAdd}
              className={adminBtnSecondary}
            >
              <Plus size={13} /> Add
            </button>
          </div>
        </div>

        {spotResults.length > 0 && (
          <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 rounded-md border border-zinc-800 bg-zinc-950/70 p-2.5">
            {spotResults.map((item) => {
              const mt = item.media_type === "tv" ? "tv" : "movie";
              const key = `${mt}:${item.id}`;
              const alreadyIn = spotlightIds.some(
                (s) => `${s.mediaType === "tv" ? "tv" : "movie"}:${s.id}` === key,
              );
              const title = item.title || item.name || "Untitled";
              return (
                <div
                  key={key}
                  className="flex items-center gap-2.5 rounded border border-zinc-800/80 bg-zinc-900/70 p-2"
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
                    <p className="text-[10px] text-zinc-500 uppercase">
                      {mt} #{item.id}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (alreadyIn) {
                        const existingIdx = spotlightIds.findIndex(
                          (s) =>
                            `${s.mediaType === "tv" ? "tv" : "movie"}:${s.id}` ===
                            key,
                        );
                        if (existingIdx !== -1) removeSpotlight(existingIdx);
                      } else {
                        addSpotlightEntry(mt, item.id, item);
                      }
                    }}
                    className={`rounded border px-2 py-1 text-[10px] font-medium transition-colors ${
                      alreadyIn
                        ? "border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                        : "border-indigo-500/40 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20"
                    }`}
                  >
                    {alreadyIn ? "Remove" : "+ Add"}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {spotlightIds.length === 0 ? (
          <div className="rounded-md border border-dashed border-zinc-800 bg-zinc-950/40 p-6 text-center">
            <Sparkles size={16} className="mx-auto text-zinc-500 mb-2" />
            <p className="text-xs text-zinc-400">
              No custom spotlight slides set — homepage automatically uses daily trending titles.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {spotlightIds.map((entry, idx) => {
              const mt = entry.mediaType === "tv" ? "tv" : "movie";
              const key = `${mt}:${entry.id}`;
              const ov = overrides[key];
              const title = ov?.customTitle || ov?.tmdbTitle || `${mt.toUpperCase()} #${entry.id}`;
              return (
                <div
                  key={`${key}-${idx}`}
                  draggable
                  onDragStart={() => setSpotDragIndex(idx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (spotDragOverIndex !== idx) setSpotDragOverIndex(idx);
                  }}
                  onDragLeave={() => {
                    if (spotDragOverIndex === idx) setSpotDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setSpotDragIndex(null);
                    setSpotDragOverIndex(null);
                  }}
                  onDrop={() => {
                    if (spotDragIndex !== null) moveSpotlight(spotDragIndex, idx);
                    setSpotDragIndex(null);
                    setSpotDragOverIndex(null);
                  }}
                  className={`flex items-center gap-2.5 rounded-md border p-2.5 transition-colors ${
                    spotDragOverIndex === idx && spotDragIndex !== idx
                      ? "border-indigo-400 bg-indigo-500/10"
                      : "border-zinc-800 bg-zinc-950/60"
                  }`}
                >
                  <span
                    className="cursor-grab text-zinc-600 hover:text-zinc-300 p-0.5 shrink-0"
                    title="Drag to reorder"
                  >
                    <GripVertical size={14} />
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-zinc-500 w-6 tabular-nums">
                    #{idx + 1}
                  </span>
                  {ov?.posterPath ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w92${ov.posterPath}`}
                      alt={title}
                      className="h-10 w-7 rounded object-cover bg-zinc-800 shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-7 rounded bg-zinc-800 flex items-center justify-center text-zinc-500 shrink-0">
                      {mt === "tv" ? <Tv size={12} /> : <Film size={12} />}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-zinc-100 truncate">
                        {title}
                      </span>
                      {idx === 0 && (
                        <StatusBadge status="info">Hero Slide #1</StatusBadge>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-500 font-mono">
                      {mt}:{entry.id}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveSpotlight(idx, idx - 1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded border border-zinc-800 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                      aria-label="Move spotlight up"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSpotlight(idx, idx + 1)}
                      disabled={idx === spotlightIds.length - 1}
                      className="p-1.5 rounded border border-zinc-800 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                      aria-label="Move spotlight down"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSpotlight(idx)}
                      className="p-1.5 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
                      aria-label="Remove spotlight slide"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Homepage Section Order & Configuration"
        description="Drag rows or use arrows to reorder sections on the public homepage. Changes take effect immediately after saving."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  homepage: {
                    ...prev.homepage,
                    sections: DEFAULT_SITE_CONFIG.homepage.sections,
                  },
                }))
              }
              className={adminBtnSecondary}
            >
              <RotateCcw size={13} /> Reset Sections
            </button>
            <button
              type="button"
              onClick={addCollectionSection}
              className={adminBtnSecondary}
            >
              <Plus size={13} /> Add Collection Row
            </button>
            <button
              type="button"
              onClick={() => onSave(config, "Updated homepage section layout")}
              disabled={isPending}
              className={adminBtnPrimary}
            >
              {isPending ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              Save Layout
            </button>
          </div>
        }
      >
        <div className="space-y-2.5">
          {sections.map((section, idx) => (
            <div
              key={section.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null) moveSection(dragIndex, idx);
                setDragIndex(null);
              }}
              className={`rounded-md border p-3 transition-colors ${
                section.visible
                  ? "border-zinc-800 bg-zinc-950/60"
                  : "border-zinc-800/50 bg-zinc-950/30 opacity-65"
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className="cursor-grab text-zinc-600 hover:text-zinc-300 p-1"
                    title="Drag to reorder"
                  >
                    <GripVertical size={15} />
                  </span>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, idx - 1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded border border-zinc-800 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                    aria-label="Move up"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, idx + 1)}
                    disabled={idx === sections.length - 1}
                    className="p-1.5 rounded border border-zinc-800 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                    aria-label="Move down"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSection(idx, { visible: !section.visible })
                    }
                    className={`p-1.5 rounded border ${
                      section.visible
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        : "border-zinc-800 bg-zinc-900 text-zinc-500"
                    }`}
                    aria-label="Toggle visibility"
                  >
                    {section.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>
                  <StatusBadge status="neutral">{section.type}</StatusBadge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 flex-1">
                  <input
                    className={adminInputCls}
                    value={section.title}
                    placeholder="Section Title"
                    onChange={(e) =>
                      updateSection(idx, { title: e.target.value })
                    }
                  />
                  <input
                    className={`${adminInputCls} sm:col-span-2`}
                    value={section.description || ""}
                    placeholder="Subtitle / Description"
                    onChange={(e) =>
                      updateSection(idx, { description: e.target.value })
                    }
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={40}
                      className={adminInputCls}
                      value={section.itemLimit || 10}
                      onChange={(e) =>
                        updateSection(idx, {
                          itemLimit: Number(e.target.value) || 10,
                        })
                      }
                      title="Item Limit"
                    />
                    {section.type === "collection" && (
                      <button
                        type="button"
                        onClick={() => removeSection(idx)}
                        className="p-2 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
                        title="Remove section"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {section.type === "collection" && (
                <div className="mt-2.5 pl-8">
                  <select
                    value={section.collectionId || ""}
                    onChange={(e) =>
                      updateSection(idx, { collectionId: e.target.value })
                    }
                    className={`${adminSelectCls} max-w-xs`}
                  >
                    <option value="">Select linked collection...</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Live Structural Preview */}
        <div className="mt-4 rounded-md border border-zinc-800 bg-zinc-950 p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 mb-2.5 flex items-center gap-1.5">
            <LayoutGrid size={12} /> Public Homepage Render Preview
          </p>
          <div className="space-y-1.5">
            {sections
              .filter((s) => s.visible)
              .map((s, i) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded border border-zinc-800/80 bg-zinc-900/70 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] text-zinc-500 tabular-nums w-4">
                      {i + 1}.
                    </span>
                    <span className="font-medium text-zinc-200">{s.title}</span>
                    {s.description && (
                      <span className="text-zinc-500 hidden sm:inline">
                        — {s.description}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-zinc-400 tabular-nums">
                    {s.type} • max {s.itemLimit}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </SectionCard>

      {/* Manual Collections */}
      <SectionCard
        title="Manual Collections"
        description="Define custom TMDB ID lists (e.g. movie:550, tv:1399) to power collection rows."
        actions={
          <button
            type="button"
            onClick={addManualCollection}
            className={adminBtnSecondary}
          >
            <Plus size={13} /> New Collection
          </button>
        }
      >
        {collections.length === 0 ? (
          <p className="text-xs text-zinc-500 py-4 text-center">
            No manual collections yet. Click &ldquo;New Collection&rdquo; to
            create one.
          </p>
        ) : (
          <div className="space-y-2.5">
            {collections.map((col, idx) => (
              <div
                key={col.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center"
              >
                <div className="md:col-span-4">
                  <input
                    className={adminInputCls}
                    placeholder="Collection Title"
                    value={col.title}
                    onChange={(e) => {
                      const next = [...collections];
                      next[idx] = { ...col, title: e.target.value };
                      setConfig((p) => ({
                        ...p,
                        homepage: { ...p.homepage, manualCollections: next },
                      }));
                    }}
                  />
                </div>
                <div className="md:col-span-6">
                  <input
                    className={adminInputCls}
                    placeholder="Comma-separated TMDB IDs (e.g. movie:550, tv:1399, 27205)"
                    value={col.tmdbIds || ""}
                    onChange={(e) => {
                      const next = [...collections];
                      next[idx] = { ...col, tmdbIds: e.target.value };
                      setConfig((p) => ({
                        ...p,
                        homepage: { ...p.homepage, manualCollections: next },
                      }));
                    }}
                  />
                </div>
                <div className="md:col-span-1 text-[11px] font-mono text-zinc-500 tabular-nums text-right">
                  {countCollectionIds(col.tmdbIds)} IDs
                </div>
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      const next = collections.filter((_, i) => i !== idx);
                      setConfig((p) => ({
                        ...p,
                        homepage: { ...p.homepage, manualCollections: next },
                      }));
                    }}
                    className="p-2 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
                    title="Delete collection"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
