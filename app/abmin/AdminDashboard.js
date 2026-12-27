"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  LayoutGrid,
  Palette,
  PlayCircle,
  MessageSquare,
  Save,
  LogOut,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Database,
  Globe,
  ShieldCheck,
  Loader2,
  Plus,
} from "lucide-react";
import SourceManagement from "./SourceManagement";
import { saveAdminConfig, deleteFeedback } from "./action";

const TABS = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "homepage", label: "Homepage & Content", icon: LayoutGrid },
  { id: "visual", label: "Visual & General", icon: Palette },
  { id: "player", label: "Player & Sources", icon: PlayCircle },
  { id: "feedback", label: "Feedback", icon: MessageSquare },
];

const cardCls =
  "bg-white dark:bg-[#161618] border border-neutral-200 dark:border-neutral-800 rounded-[2rem] p-6 md:p-8 shadow-sm";
const inputCls =
  "w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#1f1f23] text-neutral-900 dark:text-neutral-100 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all";
const labelCls =
  "block text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5";

function parseIdList(str) {
  return String(str || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseTypedIdList(str) {
  return parseIdList(str)
    .map((token) => {
      if (token.includes(":")) {
        const [type, id] = token.split(":");
        return {
          mediaType: type.trim() === "tv" ? "tv" : "movie",
          id: id.trim(),
        };
      }
      return { mediaType: "movie", id: token };
    })
    .filter((entry) => /^\d+$/.test(entry.id));
}

function formatTypedIdList(arr) {
  if (!Array.isArray(arr)) return "";
  return arr.map((e) => `${e.mediaType || "movie"}:${e.id}`).join(", ");
}

export default function AdminDashboard({
  initialConfig,
  initialSources,
  initialFeedback,
  initialOverview,
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [config, setConfig] = useState(initialConfig);
  const [feedbacks, setFeedbacks] = useState(initialFeedback || []);
  const [toast, setToast] = useState(null);
  const [isPending, startTransition] = useTransition();
  const [dragIndex, setDragIndex] = useState(null);

  const [spotlightText, setSpotlightText] = useState(() =>
    formatTypedIdList(initialConfig?.homepage?.spotlightIds),
  );
  const [featuredMoviesText, setFeaturedMoviesText] = useState(() =>
    (initialConfig?.homepage?.featuredMovieIds || []).join(", "),
  );
  const [featuredTvText, setFeaturedTvText] = useState(() =>
    (initialConfig?.homepage?.featuredTvIds || []).join(", "),
  );
  const [featuredAnimeText, setFeaturedAnimeText] = useState(() =>
    (initialConfig?.homepage?.featuredAnimeIds || []).join(", "),
  );
  const [hiddenIdsText, setHiddenIdsText] = useState(() =>
    (initialConfig?.homepage?.hiddenTmdbIds || []).join(", "),
  );

  const notify = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSaveConfig = (nextConfigOverride) => {
    const payload = nextConfigOverride || {
      ...config,
      homepage: {
        ...config.homepage,
        spotlightIds: parseTypedIdList(spotlightText),
        featuredMovieIds: parseIdList(featuredMoviesText),
        featuredTvIds: parseIdList(featuredTvText),
        featuredAnimeIds: parseIdList(featuredAnimeText),
        hiddenTmdbIds: parseIdList(hiddenIdsText),
      },
    };

    startTransition(async () => {
      const res = await saveAdminConfig(payload);
      if (res.success) {
        setConfig(res.config);
        notify("Configuration saved and cache invalidated.");
      } else {
        notify(res.error || "Failed to save configuration.", "error");
      }
    });
  };

  const handleDeleteFeedback = (id) => {
    startTransition(async () => {
      const res = await deleteFeedback(id);
      if (res.success) {
        setFeedbacks((prev) => prev.filter((f) => f.id !== id));
        notify("Feedback entry deleted.");
      } else {
        notify(res.error || "Failed to delete feedback.", "error");
      }
    });
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const moveSection = (fromIndex, toIndex) => {
    if (
      toIndex < 0 ||
      toIndex >= config.homepage.sections.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const next = [...config.homepage.sections];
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

  const { dbStats, runtimeMetrics, hasDatabase, hasTmdbKey } =
    initialOverview || {};

  return (
    <div className="space-y-8 text-neutral-900 dark:text-neutral-100">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-slate-900 dark:text-white">
            Admin Panel
          </h1>
          <p className="text-sm text-neutral-500 font-medium">
            Site configuration, streaming sources, caching & telemetry
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161618] text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors self-start sm:self-auto"
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-sm font-semibold ${
            toast.type === "error"
              ? "bg-rose-600 text-white border-rose-500"
              : "bg-slate-900 text-white border-slate-700"
          }`}
        >
          {toast.type === "error" ? (
            <AlertTriangle size={16} />
          ) : (
            <CheckCircle2 size={16} className="text-emerald-400" />
          )}
          {toast.message}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-white dark:bg-[#161618] p-2 rounded-2xl border border-neutral-200 dark:border-neutral-800">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                active
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              }`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ─── TAB 1: OVERVIEW ─── */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={cardCls}>
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2">
                <span>Video Sources</span>
                <PlayCircle size={16} className="text-indigo-500" />
              </div>
              <p className="text-3xl font-black">
                {dbStats?.sources?.active ?? 0}
                <span className="text-sm font-medium text-neutral-400 ml-1">
                  / {dbStats?.sources?.total ?? 0} active
                </span>
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                {dbStats?.sources?.movies ?? 0} Movies • {dbStats?.sources?.tv ?? 0} TV
              </p>
            </div>

            <div className={cardCls}>
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2">
                <span>User Feedback</span>
                <MessageSquare size={16} className="text-emerald-500" />
              </div>
              <p className="text-3xl font-black">
                {dbStats?.feedbackCount ?? feedbacks.length}
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                Cached aggregate count
              </p>
            </div>

            <div className={cardCls}>
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2">
                <span>TMDB Cache Hit Rate</span>
                <Globe size={16} className="text-sky-500" />
              </div>
              <p className="text-3xl font-black">
                {runtimeMetrics?.tmdbCacheHitRate ?? 0}%
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                {runtimeMetrics?.tmdbRequests ?? 0} live requests •{" "}
                {runtimeMetrics?.tmdbCacheHits ?? 0} deduped
              </p>
            </div>

            <div className={cardCls}>
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2">
                <span>DB Queries (Isolate)</span>
                <Database size={16} className="text-amber-500" />
              </div>
              <p className="text-3xl font-black">
                {runtimeMetrics?.dbQueries ?? 0}
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                Config cache hits: {runtimeMetrics?.configCacheHits ?? 0}
              </p>
            </div>
          </div>

          <div className={cardCls}>
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <ShieldCheck size={18} className="text-indigo-500" />
              Application Health & Environment
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-[#1f1f23] border border-neutral-200 dark:border-neutral-800">
                <p className="text-xs font-bold uppercase text-neutral-400 mb-1">
                  Neon PostgreSQL
                </p>
                <p className="font-semibold flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      hasDatabase ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                  />
                  {hasDatabase ? "Configured & Pooled" : "Missing DATABASE_URL"}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-[#1f1f23] border border-neutral-200 dark:border-neutral-800">
                <p className="text-xs font-bold uppercase text-neutral-400 mb-1">
                  TMDB Integration
                </p>
                <p className="font-semibold flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      hasTmdbKey ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                  />
                  {hasTmdbKey ? "Active (Cached + Deduped)" : "Missing API Key"}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-[#1f1f23] border border-neutral-200 dark:border-neutral-800">
                <p className="text-xs font-bold uppercase text-neutral-400 mb-1">
                  Site Status
                </p>
                <p className="font-semibold">
                  {config.general.maintenanceMode
                    ? "Maintenance Mode Active"
                    : "Live & Operational"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 2: HOMEPAGE & CONTENT ─── */}
      {activeTab === "homepage" && (
        <div className="space-y-6">
          <div className={cardCls}>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold">Homepage Sections</h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Drag rows or use arrows to reorder sections. Toggle visibility
                  or customize titles and item limits.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSaveConfig()}
                disabled={isPending}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-indigo-700 transition disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                Save Changes
              </button>
            </div>

            <div className="space-y-3">
              {config.homepage.sections.map((section, idx) => (
                <div
                  key={section.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null) moveSection(dragIndex, idx);
                    setDragIndex(null);
                  }}
                  className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#1f1f23] flex flex-col lg:flex-row lg:items-center gap-4 cursor-grab active:cursor-grabbing"
                >
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveSection(idx, idx - 1)}
                      disabled={idx === 0}
                      className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 disabled:opacity-30"
                      aria-label="Move up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, idx + 1)}
                      disabled={idx === config.homepage.sections.length - 1}
                      className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 disabled:opacity-30"
                      aria-label="Move down"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSection(idx, { visible: !section.visible })
                      }
                      className={`p-2 rounded-lg border ${
                        section.visible
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                          : "bg-neutral-200/50 text-neutral-400 border-neutral-300"
                      }`}
                      aria-label="Toggle visibility"
                    >
                      {section.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                    <div>
                      <label className={labelCls}>Title ({section.type})</label>
                      <input
                        className={inputCls}
                        value={section.title}
                        onChange={(e) =>
                          updateSection(idx, { title: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Description</label>
                      <input
                        className={inputCls}
                        value={section.description || ""}
                        onChange={(e) =>
                          updateSection(idx, { description: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Item Limit</label>
                      <input
                        type="number"
                        min={1}
                        max={40}
                        className={inputCls}
                        value={section.itemLimit || 10}
                        onChange={(e) =>
                          updateSection(idx, {
                            itemLimit: Number(e.target.value) || 10,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Live Order Preview */}
            <div className="mt-6 p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/20">
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-500 mb-2">
                Layout Preview Order
              </p>
              <div className="flex flex-wrap gap-2">
                {config.homepage.sections
                  .filter((s) => s.visible)
                  .map((s, i) => (
                    <span
                      key={s.id}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-[#1f1f23] border border-neutral-200 dark:border-neutral-700"
                    >
                      {i + 1}. {s.title} ({s.itemLimit})
                    </span>
                  ))}
              </div>
            </div>
          </div>

          {/* Content Curation */}
          <div className={cardCls}>
            <h2 className="text-xl font-bold mb-4">
              Featured & Curated TMDB IDs
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>
                  Spotlight IDs (e.g. movie:550, tv:1399)
                </label>
                <input
                  className={inputCls}
                  placeholder="Leave empty for automatic trending"
                  value={spotlightText}
                  onChange={(e) => setSpotlightText(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>
                  Hidden TMDB IDs (comma-separated)
                </label>
                <input
                  className={inputCls}
                  placeholder="e.g. 12345, 67890"
                  value={hiddenIdsText}
                  onChange={(e) => setHiddenIdsText(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Featured Movie TMDB IDs</label>
                <input
                  className={inputCls}
                  value={featuredMoviesText}
                  onChange={(e) => setFeaturedMoviesText(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Featured TV TMDB IDs</label>
                <input
                  className={inputCls}
                  value={featuredTvText}
                  onChange={(e) => setFeaturedTvText(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Featured Anime TMDB IDs</label>
                <input
                  className={inputCls}
                  value={featuredAnimeText}
                  onChange={(e) => setFeaturedAnimeText(e.target.value)}
                />
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold">Manual Collections</span>
                <button
                  type="button"
                  onClick={addManualCollection}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-bold"
                >
                  <Plus size={14} /> Add Collection
                </button>
              </div>
              <div className="space-y-3">
                {(config.homepage.manualCollections || []).map((col, idx) => (
                  <div
                    key={col.id}
                    className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center"
                  >
                    <input
                      className={inputCls}
                      placeholder="Collection Title"
                      value={col.title}
                      onChange={(e) => {
                        const next = [...config.homepage.manualCollections];
                        next[idx] = { ...col, title: e.target.value };
                        setConfig((p) => ({
                          ...p,
                          homepage: { ...p.homepage, manualCollections: next },
                        }));
                      }}
                    />
                    <input
                      className={inputCls}
                      placeholder="TMDB IDs (movie:550, tv:1399)"
                      value={col.tmdbIds || ""}
                      onChange={(e) => {
                        const next = [...config.homepage.manualCollections];
                        next[idx] = { ...col, tmdbIds: e.target.value };
                        setConfig((p) => ({
                          ...p,
                          homepage: { ...p.homepage, manualCollections: next },
                        }));
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = config.homepage.manualCollections.filter(
                          (_, i) => i !== idx,
                        );
                        setConfig((p) => ({
                          ...p,
                          homepage: { ...p.homepage, manualCollections: next },
                        }));
                      }}
                      className="text-xs font-bold text-rose-500 hover:underline text-left"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 3: VISUAL & GENERAL ─── */}
      {activeTab === "visual" && (
        <div className="space-y-6">
          <div className={cardCls}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Branding, Visuals & SEO</h2>
              <button
                type="button"
                onClick={() => handleSaveConfig()}
                disabled={isPending}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-indigo-700 transition disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                Save Settings
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Site Name</label>
                <input
                  className={inputCls}
                  value={config.general.siteName}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      general: { ...p.general, siteName: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Short Name / SEO Brand</label>
                <input
                  className={inputCls}
                  value={config.general.shortName}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      general: { ...p.general, shortName: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelCls}>Site Description (SEO)</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={config.general.siteDescription}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      general: {
                        ...p.general,
                        siteDescription: e.target.value,
                      },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Custom Logo URL (optional)</label>
                <input
                  className={inputCls}
                  placeholder="https://..."
                  value={config.visual.logoUrl}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      visual: { ...p.visual, logoUrl: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Default Accent Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    className="h-10 w-14 rounded-lg border border-neutral-200 cursor-pointer"
                    value={config.visual.accentColor}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        visual: { ...p.visual, accentColor: e.target.value },
                      }))
                    }
                  />
                  <input
                    className={inputCls}
                    value={config.visual.accentColor}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        visual: { ...p.visual, accentColor: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
              <div className="md:col-span-2">
                <label className={labelCls}>Footer Tagline</label>
                <input
                  className={inputCls}
                  value={config.visual.footerTagline}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      visual: { ...p.visual, footerTagline: e.target.value },
                    }))
                  }
                />
              </div>
            </div>

            {/* Navigation Visibility */}
            <div className="mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-800">
              <p className={labelCls}>Navigation Visibility</p>
              <div className="flex flex-wrap gap-4 mt-2">
                {[
                  ["showNavHome", "Home"],
                  ["showNavMovies", "Movies"],
                  ["showNavSeries", "Series"],
                  ["showNavFavorites", "Favorites"],
                ].map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(config.visual[key])}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          visual: { ...p.visual, [key]: e.target.checked },
                        }))
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            {/* Announcement & Maintenance */}
            <div className="mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <label className="inline-flex items-center gap-2 text-sm font-bold">
                  <input
                    type="checkbox"
                    checked={Boolean(config.general.announcementEnabled)}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        general: {
                          ...p.general,
                          announcementEnabled: e.target.checked,
                        },
                      }))
                    }
                  />
                  Enable Announcement Banner
                </label>
                <input
                  className={inputCls}
                  placeholder="Announcement text..."
                  value={config.general.announcementText}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      general: {
                        ...p.general,
                        announcementText: e.target.value,
                      },
                    }))
                  }
                />
                <input
                  className={inputCls}
                  placeholder="Optional link URL..."
                  value={config.general.announcementLink}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      general: {
                        ...p.general,
                        announcementLink: e.target.value,
                      },
                    }))
                  }
                />
              </div>

              <div className="space-y-3">
                <label className="inline-flex items-center gap-2 text-sm font-bold text-rose-600 dark:text-rose-400">
                  <input
                    type="checkbox"
                    checked={Boolean(config.general.maintenanceMode)}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        general: {
                          ...p.general,
                          maintenanceMode: e.target.checked,
                        },
                      }))
                    }
                  />
                  Enable Maintenance Mode
                </label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={config.general.maintenanceMessage}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      general: {
                        ...p.general,
                        maintenanceMessage: e.target.value,
                      },
                    }))
                  }
                />
              </div>
            </div>

            {/* Feature Flags */}
            <div className="mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-800">
              <p className={labelCls}>Feature Flags</p>
              <div className="flex flex-wrap gap-4 mt-2">
                {Object.entries(config.general.featureFlags || {}).map(
                  ([key, val]) => (
                    <label key={key} className="inline-flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={Boolean(val)}
                        onChange={(e) =>
                          setConfig((p) => ({
                            ...p,
                            general: {
                              ...p.general,
                              featureFlags: {
                                ...p.general.featureFlags,
                                [key]: e.target.checked,
                              },
                            },
                          }))
                        }
                      />
                      {key}
                    </label>
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 4: PLAYER & SOURCES ─── */}
      {activeTab === "player" && (
        <div className="space-y-8">
          <div className={cardCls}>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold">Default Player Settings</h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Configure playback defaults applied across Movie and Series
                  pages.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSaveConfig()}
                disabled={isPending}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-indigo-700 transition disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                Save Player Defaults
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className={labelCls}>Default Movie Source Name</label>
                <input
                  className={inputCls}
                  value={config.player.defaultMovieServer}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      player: { ...p.player, defaultMovieServer: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className={labelCls}>Default TV Source Name</label>
                <input
                  className={inputCls}
                  value={config.player.defaultTvServer}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      player: { ...p.player, defaultTvServer: e.target.value },
                    }))
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              {[
                ["autoplay", "Autoplay Video"],
                ["autoplayNextEpisode", "Autoplay Next Episode"],
                ["introSkipping", "Enable Intro Skipping (where supported)"],
              ].map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={Boolean(config.player[key])}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        player: { ...p.player, [key]: e.target.checked },
                      }))
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <SourceManagement initialSources={initialSources} />
        </div>
      )}

      {/* ─── TAB 5: FEEDBACK ─── */}
      {activeTab === "feedback" && (
        <section className={`${cardCls} overflow-x-auto`}>
          <h2 className="text-xl font-bold mb-6">User Feedback</h2>
          <table className="w-full text-left">
            <thead>
              <tr className="text-neutral-400 text-[11px] uppercase tracking-[0.2em]">
                <th className="pb-4 font-semibold">Type</th>
                <th className="pb-4 font-semibold">Rating</th>
                <th className="pb-4 font-semibold">Email</th>
                <th className="pb-4 font-semibold">Message</th>
                <th className="pb-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {feedbacks.map((f) => (
                <tr
                  key={f.id}
                  className="border-t border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors"
                >
                  <td className="py-4 pr-4">
                    <span className="text-[10px] font-bold tracking-widest uppercase bg-neutral-100 dark:bg-neutral-800 px-3 py-1 rounded-full">
                      {f.type}
                    </span>
                  </td>
                  <td className="py-4 pr-4 text-sm">
                    {f.rating ? `${f.rating}/5` : "—"}
                  </td>
                  <td className="py-4 pr-4 text-sm opacity-70">
                    {f.email || "—"}
                  </td>
                  <td className="py-4 pr-4 text-sm max-w-md">{f.message}</td>
                  <td className="py-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteFeedback(f.id)}
                      disabled={isPending}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-500/10 transition"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </td>
                </tr>
              ))}
              {feedbacks.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-neutral-400"
                  >
                    No feedback found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
