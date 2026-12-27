"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Film,
  Tv,
  Plus,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
  Star,
  Edit3,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Check,
  Layers,
} from "lucide-react";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  ConfirmDialog,
  FieldRow,
  adminInputCls,
  adminSelectCls,
  adminBtnPrimary,
  adminBtnSecondary,
  adminBtnDanger,
} from "./ui";
import {
  searchTmdbAdmin,
  getTmdbItemDetailsAdmin,
  refreshContentOverrideMetadata,
} from "@/app/abmin/action";

const PAGE_SIZE = 10;

export default function ContentSection({
  config,
  onUpdateConfig,
  onConfigReplaced,
  onNotify,
  isPending,
}) {
  // TMDB Search & Import state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchType, setSearchType] = useState("multi");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Curated Table state
  const [tableSearch, setTableSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("syncedAt");
  const [page, setPage] = useState(1);

  // Edit Drawer & Bulk Selection
  const [editingKey, setEditingKey] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [confirmRemoveKey, setConfirmRemoveKey] = useState(null);
  const [syncingKey, setSyncingKey] = useState(null);

  const homepage = config?.homepage || {};
  const overrides = homepage.contentOverrides || {};
  const spotlightSet = useMemo(
    () =>
      new Set(
        (homepage.spotlightIds || []).map(
          (s) => `${s.mediaType || "movie"}:${s.id}`,
        ),
      ),
    [homepage.spotlightIds],
  );
  const featuredMovieSet = useMemo(
    () => new Set((homepage.featuredMovieIds || []).map(String)),
    [homepage.featuredMovieIds],
  );
  const featuredTvSet = useMemo(
    () => new Set((homepage.featuredTvIds || []).map(String)),
    [homepage.featuredTvIds],
  );
  const hiddenSet = useMemo(
    () => new Set((homepage.hiddenTmdbIds || []).map(String)),
    [homepage.hiddenTmdbIds],
  );

  // Build unified list of all curated/overridden items
  const allEntries = useMemo(() => {
    const map = new Map();

    for (const [key, val] of Object.entries(overrides)) {
      map.set(key, { ...val, key });
    }

    for (const s of homepage.spotlightIds || []) {
      const mt = s.mediaType === "tv" ? "tv" : "movie";
      const key = `${mt}:${s.id}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          id: String(s.id),
          mediaType: mt,
          tmdbTitle: `TMDB #${s.id}`,
          status: "published",
          featured: true,
        });
      }
    }

    for (const id of homepage.featuredMovieIds || []) {
      const key = `movie:${id}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          id: String(id),
          mediaType: "movie",
          tmdbTitle: `Movie #${id}`,
          status: "published",
          featured: true,
        });
      }
    }

    for (const id of homepage.featuredTvIds || []) {
      const key = `tv:${id}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          id: String(id),
          mediaType: "tv",
          tmdbTitle: `TV #${id}`,
          status: "published",
          featured: true,
        });
      }
    }

    for (const id of homepage.hiddenTmdbIds || []) {
      const mKey = `movie:${id}`;
      const tKey = `tv:${id}`;
      if (!map.has(mKey) && !map.has(tKey)) {
        map.set(mKey, {
          key: mKey,
          id: String(id),
          mediaType: "movie",
          tmdbTitle: `Hidden #${id}`,
          status: "hidden",
          featured: false,
        });
      }
    }

    return Array.from(map.values());
  }, [overrides, homepage]);

  const filteredEntries = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return allEntries
      .filter((item) => {
        if (typeFilter !== "all" && item.mediaType !== typeFilter) return false;
        const effectiveStatus = hiddenSet.has(item.id)
          ? "hidden"
          : item.status || "published";
        if (statusFilter !== "all" && effectiveStatus !== statusFilter)
          return false;
        if (!q) return true;
        return (
          (item.tmdbTitle || "").toLowerCase().includes(q) ||
          (item.customTitle || "").toLowerCase().includes(q) ||
          String(item.id).includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "title") {
          return (a.customTitle || a.tmdbTitle || "").localeCompare(
            b.customTitle || b.tmdbTitle || "",
          );
        }
        if (sortBy === "rating") {
          return (b.voteAverage || 0) - (a.voteAverage || 0);
        }
        return String(b.syncedAt || "").localeCompare(String(a.syncedAt || ""));
      });
  }, [allEntries, tableSearch, typeFilter, statusFilter, sortBy, hiddenSet]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const paginatedEntries = filteredEntries.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  const handleTmdbSearch = async (e) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    const res = await searchTmdbAdmin(searchQuery, searchType, 1);
    setSearching(false);
    if (res.success) {
      setSearchResults(res.results || []);
    } else {
      onNotify(res.error || "TMDB search failed.", "error");
    }
  };

  const handlePreviewItem = async (mediaType, id) => {
    setLoadingPreview(true);
    const res = await getTmdbItemDetailsAdmin(mediaType, id);
    setLoadingPreview(false);
    if (res.success) {
      setPreviewItem(res.item);
    } else {
      onNotify(res.error || "Failed to load TMDB details.", "error");
    }
  };

  const importItem = (item, target = "override") => {
    const mediaType = item.media_type === "tv" ? "tv" : "movie";
    const id = String(item.id);
    const key = `${mediaType}:${id}`;
    const existing = overrides[key] || {};

    const nextOverride = {
      ...existing,
      id,
      mediaType,
      tmdbTitle: item.title || item.name || `TMDB #${id}`,
      posterPath: item.poster_path || existing.posterPath || "",
      backdropPath: item.backdrop_path || existing.backdropPath || "",
      releaseDate:
        item.release_date || item.first_air_date || existing.releaseDate || "",
      voteAverage: Number(item.vote_average) || 0,
      status: target === "hidden" ? "hidden" : existing.status || "published",
      featured: target === "spotlight" || target === "featured" || existing.featured,
      syncedAt: new Date().toISOString(),
    };

    const nextHomepage = {
      ...homepage,
      contentOverrides: {
        ...overrides,
        [key]: nextOverride,
      },
    };

    if (target === "spotlight" && !spotlightSet.has(key)) {
      nextHomepage.spotlightIds = [
        ...(homepage.spotlightIds || []),
        { mediaType, id },
      ];
    } else if (target === "featured") {
      if (mediaType === "movie" && !featuredMovieSet.has(id)) {
        nextHomepage.featuredMovieIds = [
          ...(homepage.featuredMovieIds || []),
          id,
        ];
      } else if (mediaType === "tv" && !featuredTvSet.has(id)) {
        nextHomepage.featuredTvIds = [...(homepage.featuredTvIds || []), id];
      }
    } else if (target === "hidden" && !hiddenSet.has(id)) {
      nextHomepage.hiddenTmdbIds = [...(homepage.hiddenTmdbIds || []), id];
    }

    onUpdateConfig(
      { ...config, homepage: nextHomepage },
      `Imported ${nextOverride.tmdbTitle} (${key}) to ${target}`,
    );
  };

  const handleRefreshMetadata = async (mediaType, id) => {
    const key = `${mediaType}:${id}`;
    setSyncingKey(key);
    const res = await refreshContentOverrideMetadata(mediaType, id);
    setSyncingKey(null);
    if (res.success) {
      onConfigReplaced(res.config);
      onNotify(`Refreshed TMDB metadata for ${key} (custom fields preserved).`);
    } else {
      onNotify(res.error || "Failed to refresh metadata.", "error");
    }
  };

  const openEditor = (entry) => {
    setEditingKey(entry.key);
    setEditDraft({
      ...entry,
      inSpotlight: spotlightSet.has(entry.key),
      inFeatured:
        entry.mediaType === "tv"
          ? featuredTvSet.has(entry.id)
          : featuredMovieSet.has(entry.id),
      isHidden: hiddenSet.has(entry.id),
    });
  };

  const saveEditor = () => {
    if (!editDraft || !editingKey) return;
    const { inSpotlight, inFeatured, isHidden, key, ...overrideFields } =
      editDraft;

    const nextOverrides = {
      ...overrides,
      [editingKey]: {
        ...overrideFields,
        status: isHidden ? "hidden" : overrideFields.status || "published",
      },
    };

    let nextSpotlight = (homepage.spotlightIds || []).filter(
      (s) => `${s.mediaType || "movie"}:${s.id}` !== editingKey,
    );
    if (inSpotlight) {
      nextSpotlight.push({
        mediaType: editDraft.mediaType,
        id: editDraft.id,
      });
    }

    let nextFeaturedMovies = (homepage.featuredMovieIds || []).filter(
      (id) => !(editDraft.mediaType === "movie" && String(id) === editDraft.id),
    );
    let nextFeaturedTv = (homepage.featuredTvIds || []).filter(
      (id) => !(editDraft.mediaType === "tv" && String(id) === editDraft.id),
    );
    if (inFeatured) {
      if (editDraft.mediaType === "movie") nextFeaturedMovies.push(editDraft.id);
      else nextFeaturedTv.push(editDraft.id);
    }

    let nextHidden = (homepage.hiddenTmdbIds || []).filter(
      (id) => String(id) !== editDraft.id,
    );
    if (isHidden) {
      nextHidden.push(editDraft.id);
    }

    onUpdateConfig(
      {
        ...config,
        homepage: {
          ...homepage,
          contentOverrides: nextOverrides,
          spotlightIds: nextSpotlight,
          featuredMovieIds: nextFeaturedMovies,
          featuredTvIds: nextFeaturedTv,
          hiddenTmdbIds: nextHidden,
        },
      },
      `Updated content entry ${editingKey}`,
    );
    setEditingKey(null);
    setEditDraft(null);
  };

  const removeEntry = (key) => {
    const [mediaType, id] = key.split(":");
    const nextOverrides = { ...overrides };
    delete nextOverrides[key];

    onUpdateConfig(
      {
        ...config,
        homepage: {
          ...homepage,
          contentOverrides: nextOverrides,
          spotlightIds: (homepage.spotlightIds || []).filter(
            (s) => `${s.mediaType || "movie"}:${s.id}` !== key,
          ),
          featuredMovieIds: (homepage.featuredMovieIds || []).filter(
            (fid) => !(mediaType === "movie" && String(fid) === id),
          ),
          featuredTvIds: (homepage.featuredTvIds || []).filter(
            (fid) => !(mediaType === "tv" && String(fid) === id),
          ),
          hiddenTmdbIds: (homepage.hiddenTmdbIds || []).filter(
            (hid) => String(hid) !== id,
          ),
        },
      },
      `Removed content entry ${key}`,
    );
    setConfirmRemoveKey(null);
  };

  const handleBulkHide = (hide) => {
    const nextHidden = new Set((homepage.hiddenTmdbIds || []).map(String));
    const nextOverrides = { ...overrides };
    for (const key of selectedKeys) {
      const id = key.split(":")[1];
      if (hide) nextHidden.add(id);
      else nextHidden.delete(id);
      if (nextOverrides[key]) {
        nextOverrides[key] = {
          ...nextOverrides[key],
          status: hide ? "hidden" : "published",
        };
      }
    }
    onUpdateConfig(
      {
        ...config,
        homepage: {
          ...homepage,
          hiddenTmdbIds: Array.from(nextHidden),
          contentOverrides: nextOverrides,
        },
      },
      `${hide ? "Hid" : "Published"} ${selectedKeys.length} content item(s)`,
    );
    setSelectedKeys([]);
  };

  return (
    <div className="space-y-4">
      {/* TMDB Search & Direct Import */}
      <SectionCard
        title="TMDB Catalog Search & Import"
        description="Search movies and TV series on TMDB, preview metadata, and import directly into Spotlight, Featured, or Overrides."
      >
        <form
          onSubmit={handleTmdbSearch}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search TMDB by title (e.g. Inception, Severance)..."
              className={`${adminInputCls} pl-9`}
            />
          </div>
          <select
            value={searchType}
            onChange={(e) => setSearchType(e.target.value)}
            className={`${adminSelectCls} sm:w-36`}
          >
            <option value="multi">Movies & TV</option>
            <option value="movie">Movies Only</option>
            <option value="tv">TV Series Only</option>
          </select>
          <button
            type="submit"
            disabled={searching || !searchQuery.trim()}
            className={adminBtnPrimary}
          >
            {searching ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Search size={14} />
            )}
            Search TMDB
          </button>
        </form>

        {searchResults.length > 0 && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pr-1">
            {searchResults.slice(0, 12).map((item) => {
              const title = item.title || item.name || "Untitled";
              const year = (item.release_date || item.first_air_date || "").slice(
                0,
                4,
              );
              const mt = item.media_type === "tv" ? "tv" : "movie";
              const key = `${mt}:${item.id}`;
              const alreadyAdded = Boolean(overrides[key] || spotlightSet.has(key));

              return (
                <div
                  key={key}
                  className="flex gap-3 rounded-md border border-zinc-800 bg-zinc-950/70 p-2.5"
                >
                  {item.poster_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w92${item.poster_path}`}
                      alt={title}
                      className="h-20 w-14 rounded object-cover shrink-0 bg-zinc-900"
                    />
                  ) : (
                    <div className="h-20 w-14 rounded bg-zinc-900 flex items-center justify-center text-zinc-600 shrink-0">
                      {mt === "tv" ? <Tv size={16} /> : <Film size={16} />}
                    </div>
                  )}
                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-zinc-100 truncate">
                          {title}
                        </p>
                        <StatusBadge status="neutral">{mt.toUpperCase()}</StatusBadge>
                      </div>
                      <p className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                        ID: {item.id} {year ? `• ${year}` : ""}{" "}
                        {item.vote_average ? `• ★ ${item.vote_average.toFixed(1)}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => handlePreviewItem(mt, item.id)}
                        className="rounded border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => importItem(item, "spotlight")}
                        className="rounded border border-indigo-500/30 bg-indigo-500/10 px-2 py-1 text-[11px] text-indigo-300 hover:bg-indigo-500/20"
                      >
                        + Spotlight
                      </button>
                      <button
                        type="button"
                        onClick={() => importItem(item, "featured")}
                        className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-[11px] text-zinc-200 hover:bg-zinc-700"
                      >
                        {alreadyAdded ? "Imported" : "+ Featured"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      {/* Curated & Overridden Content Table */}
      <SectionCard
        title="Curated Content & Metadata Overrides"
        description="Manage Spotlight titles, Featured items, Draft/Hidden visibility, and custom metadata without overwriting manual edits on TMDB sync."
        actions={
          selectedKeys.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400">
                {selectedKeys.length} selected
              </span>
              <button
                type="button"
                onClick={() => handleBulkHide(false)}
                className={adminBtnSecondary}
              >
                <Eye size={12} /> Publish
              </button>
              <button
                type="button"
                onClick={() => handleBulkHide(true)}
                className={adminBtnSecondary}
              >
                <EyeOff size={12} /> Hide
              </button>
            </div>
          )
        }
      >
        {/* Filter Toolbar */}
        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="text"
              value={tableSearch}
              onChange={(e) => {
                setTableSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter curated items by title or TMDB ID..."
              className={`${adminInputCls} pl-9`}
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className={`${adminSelectCls} sm:w-32`}
          >
            <option value="all">All Types</option>
            <option value="movie">Movies</option>
            <option value="tv">TV Series</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className={`${adminSelectCls} sm:w-36`}
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="hidden">Hidden</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className={`${adminSelectCls} sm:w-36`}
          >
            <option value="syncedAt">Recently Synced</option>
            <option value="title">Title A–Z</option>
            <option value="rating">TMDB Rating</option>
          </select>
        </div>

        {paginatedEntries.length === 0 ? (
          <EmptyState
            icon={Film}
            title="No curated content matches your filters"
            description="Use the TMDB search above to import movies or TV series into Spotlight, Featured lists, or custom overrides."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <th className="py-2.5 pr-3 w-8">
                    <input
                      type="checkbox"
                      aria-label="Select all on page"
                      checked={
                        paginatedEntries.length > 0 &&
                        paginatedEntries.every((e) =>
                          selectedKeys.includes(e.key),
                        )
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedKeys(paginatedEntries.map((x) => x.key));
                        } else {
                          setSelectedKeys([]);
                        }
                      }}
                    />
                  </th>
                  <th className="py-2.5 pr-4">Title</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Placements</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Last Synced</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-xs">
                {paginatedEntries.map((entry) => {
                  const displayTitle =
                    entry.customTitle || entry.tmdbTitle || `TMDB #${entry.id}`;
                  const isHidden =
                    hiddenSet.has(entry.id) || entry.status === "hidden";
                  const effectiveStatus = isHidden
                    ? "hidden"
                    : entry.status || "published";

                  return (
                    <tr
                      key={entry.key}
                      className="hover:bg-zinc-900/60 transition-colors"
                    >
                      <td className="py-2.5 pr-3">
                        <input
                          type="checkbox"
                          checked={selectedKeys.includes(entry.key)}
                          onChange={(e) => {
                            setSelectedKeys((prev) =>
                              e.target.checked
                                ? [...prev, entry.key]
                                : prev.filter((k) => k !== entry.key),
                            );
                          }}
                        />
                      </td>
                      <td className="py-2.5 pr-4">
                        <div className="flex items-center gap-2.5">
                          {entry.posterPath ? (
                            <img
                              src={`https://image.tmdb.org/t/p/w92${entry.posterPath}`}
                              alt={displayTitle}
                              className="h-10 w-7 rounded object-cover bg-zinc-800 shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-7 rounded bg-zinc-800 flex items-center justify-center text-zinc-500 shrink-0">
                              {entry.mediaType === "tv" ? (
                                <Tv size={12} />
                              ) : (
                                <Film size={12} />
                              )}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-zinc-100 truncate max-w-[220px]">
                              {displayTitle}
                            </p>
                            <p className="text-[11px] text-zinc-500 tabular-nums">
                              TMDB #{entry.id}
                              {entry.customTitle ? " • Custom Title" : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-4">
                        <StatusBadge status="neutral">
                          {entry.mediaType === "tv" ? "TV" : "Movie"}
                        </StatusBadge>
                      </td>
                      <td className="py-2.5 pr-4">
                        <div className="flex flex-wrap gap-1">
                          {spotlightSet.has(entry.key) && (
                            <StatusBadge status="info">Spotlight</StatusBadge>
                          )}
                          {(entry.mediaType === "tv"
                            ? featuredTvSet.has(entry.id)
                            : featuredMovieSet.has(entry.id)) && (
                            <StatusBadge status="success">Featured</StatusBadge>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 pr-4">
                        <StatusBadge
                          status={
                            effectiveStatus === "published"
                              ? "success"
                              : effectiveStatus === "draft"
                                ? "warning"
                                : "danger"
                          }
                        >
                          {effectiveStatus}
                        </StatusBadge>
                      </td>
                      <td className="py-2.5 pr-4 text-zinc-500 tabular-nums">
                        {entry.syncedAt
                          ? new Date(entry.syncedAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleRefreshMetadata(entry.mediaType, entry.id)
                            }
                            disabled={syncingKey === entry.key}
                            title="Refresh TMDB metadata (preserves custom fields)"
                            className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                          >
                            <RefreshCw
                              size={13}
                              className={
                                syncingKey === entry.key ? "animate-spin" : ""
                              }
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditor(entry)}
                            title="Edit override & placements"
                            className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveKey(entry.key)}
                            title="Remove from curated list"
                            className="p-1.5 rounded text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-zinc-800/80 pt-3 text-xs text-zinc-400">
            <span className="tabular-nums">
              Page {page} of {totalPages} ({filteredEntries.length} items)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className={adminBtnSecondary}
              >
                <ChevronLeft size={13} /> Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className={adminBtnSecondary}
              >
                Next <ChevronRight size={13} />
              </button>
            </div>
          </div>
        )}
      </SectionCard>

      {/* TMDB Preview Modal (including Seasons for TV) */}
      {(previewItem || loadingPreview) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-lg border border-zinc-800 bg-zinc-900 p-5 shadow-2xl max-h-[85vh] overflow-y-auto">
            {loadingPreview ? (
              <div className="flex items-center justify-center py-12 text-xs text-zinc-400 gap-2">
                <Loader2 size={15} className="animate-spin" /> Loading TMDB
                metadata...
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex gap-4">
                    {previewItem.poster_path && (
                      <img
                        src={`https://image.tmdb.org/t/p/w185${previewItem.poster_path}`}
                        alt={previewItem.title || previewItem.name}
                        className="h-32 w-22 rounded object-cover bg-zinc-800 shrink-0"
                      />
                    )}
                    <div>
                      <h3 className="text-base font-semibold text-zinc-100">
                        {previewItem.title || previewItem.name}
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1">
                        TMDB #{previewItem.id} •{" "}
                        {previewItem.media_type.toUpperCase()} •{" "}
                        {previewItem.release_date ||
                          previewItem.first_air_date ||
                          "Unknown Date"}
                      </p>
                      <p className="text-xs text-zinc-300 mt-2 leading-relaxed line-clamp-4">
                        {previewItem.overview || "No overview available."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewItem(null)}
                    className="text-zinc-500 hover:text-zinc-200"
                  >
                    <X size={16} />
                  </button>
                </div>

                {previewItem.media_type === "tv" &&
                  Array.isArray(previewItem.seasons) &&
                  previewItem.seasons.length > 0 && (
                    <div className="mt-4 border-t border-zinc-800 pt-3">
                      <p className="text-xs font-medium text-zinc-300 mb-2 flex items-center gap-1.5">
                        <Layers size={13} /> Seasons ({previewItem.seasons.length})
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                        {previewItem.seasons.map((s) => (
                          <div
                            key={s.id || s.season_number}
                            className="rounded border border-zinc-800 bg-zinc-950/70 px-2.5 py-2 text-xs"
                          >
                            <p className="font-medium text-zinc-200 truncate">
                              {s.name}
                            </p>
                            <p className="text-[11px] text-zinc-500 tabular-nums">
                              {s.episode_count} episodes
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-4">
                  <a
                    href={`/${previewItem.media_type === "tv" ? "series" : "movie"}/${previewItem.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-100"
                  >
                    Open public page <ExternalLink size={12} />
                  </a>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        importItem(previewItem, "spotlight");
                        setPreviewItem(null);
                      }}
                      className={adminBtnPrimary}
                    >
                      <Plus size={13} /> Add to Spotlight
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        importItem(previewItem, "featured");
                        setPreviewItem(null);
                      }}
                      className={adminBtnSecondary}
                    >
                      <Star size={13} /> Add to Featured
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        importItem(previewItem, "hidden");
                        setPreviewItem(null);
                      }}
                      className={adminBtnDanger}
                    >
                      <EyeOff size={13} /> Hide Title
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Edit Content Override Drawer */}
      {editDraft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="h-full w-full max-w-md border-l border-zinc-800 bg-zinc-900 p-5 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">
                  Edit Content Override
                </h3>
                <p className="text-xs text-zinc-500">
                  {editDraft.mediaType.toUpperCase()} #{editDraft.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingKey(null);
                  setEditDraft(null);
                }}
                className="text-zinc-500 hover:text-zinc-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              <FieldRow
                label="Custom Title"
                hint={`TMDB: ${editDraft.tmdbTitle || "—"}`}
              >
                <input
                  type="text"
                  value={editDraft.customTitle || ""}
                  onChange={(e) =>
                    setEditDraft((d) => ({ ...d, customTitle: e.target.value }))
                  }
                  placeholder="Leave blank to use TMDB title"
                  className={adminInputCls}
                />
              </FieldRow>

              <FieldRow label="Custom Overview">
                <textarea
                  rows={3}
                  value={editDraft.customOverview || ""}
                  onChange={(e) =>
                    setEditDraft((d) => ({
                      ...d,
                      customOverview: e.target.value,
                    }))
                  }
                  placeholder="Leave blank to use TMDB overview"
                  className={adminInputCls}
                />
              </FieldRow>

              <FieldRow label="Custom Poster URL">
                <input
                  type="text"
                  value={editDraft.customPoster || ""}
                  onChange={(e) =>
                    setEditDraft((d) => ({
                      ...d,
                      customPoster: e.target.value,
                    }))
                  }
                  placeholder="https://... (optional)"
                  className={adminInputCls}
                />
              </FieldRow>

              <FieldRow label="Custom Backdrop URL">
                <input
                  type="text"
                  value={editDraft.customBackdrop || ""}
                  onChange={(e) =>
                    setEditDraft((d) => ({
                      ...d,
                      customBackdrop: e.target.value,
                    }))
                  }
                  placeholder="https://... (optional)"
                  className={adminInputCls}
                />
              </FieldRow>

              <FieldRow label="Visibility Status">
                <select
                  value={editDraft.isHidden ? "hidden" : editDraft.status || "published"}
                  onChange={(e) => {
                    const v = e.target.value;
                    setEditDraft((d) => ({
                      ...d,
                      status: v,
                      isHidden: v === "hidden",
                    }));
                  }}
                  className={adminSelectCls}
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft (Admin only)</option>
                  <option value="hidden">Hidden from Public</option>
                </select>
              </FieldRow>

              <div className="space-y-2 rounded-md border border-zinc-800 bg-zinc-950/60 p-3">
                <p className="text-xs font-medium text-zinc-300">
                  Homepage Placements
                </p>
                <label className="flex items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={Boolean(editDraft.inSpotlight)}
                    onChange={(e) =>
                      setEditDraft((d) => ({
                        ...d,
                        inSpotlight: e.target.checked,
                      }))
                    }
                  />
                  Include in Spotlight Carousel
                </label>
                <label className="flex items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={Boolean(editDraft.inFeatured)}
                    onChange={(e) =>
                      setEditDraft((d) => ({
                        ...d,
                        inFeatured: e.target.checked,
                      }))
                    }
                  />
                  Include in Featured {editDraft.mediaType === "tv" ? "TV" : "Movies"}
                </label>
              </div>

              <FieldRow label="Internal Notes">
                <input
                  type="text"
                  value={editDraft.notes || ""}
                  onChange={(e) =>
                    setEditDraft((d) => ({ ...d, notes: e.target.value }))
                  }
                  placeholder="Optional editorial note..."
                  className={adminInputCls}
                />
              </FieldRow>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditingKey(null);
                    setEditDraft(null);
                  }}
                  className={adminBtnSecondary}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveEditor}
                  disabled={isPending}
                  className={adminBtnPrimary}
                >
                  <Check size={13} /> Save Override
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmRemoveKey)}
        title="Remove Curated Entry"
        description={`Remove ${confirmRemoveKey} from overrides, Spotlight, Featured, and Hidden lists?`}
        confirmLabel="Remove"
        onConfirm={() => removeEntry(confirmRemoveKey)}
        onCancel={() => setConfirmRemoveKey(null)}
      />
    </div>
  );
}
