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

export default function HomepageSection({
  config,
  setConfig,
  onSave,
  isPending,
}) {
  const [dragIndex, setDragIndex] = useState(null);

  const homepage = config?.homepage || {};
  const features = homepage.features || {};
  const sections = homepage.sections || [];
  const collections = homepage.manualCollections || [];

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
          </div>
        </SectionCard>

        <SectionCard
          title="Homepage Features & Modules"
          description="Toggle quality-of-life modules and discovery rows on the public homepage."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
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

      <SectionCard
        title="Homepage Section Order & Configuration"
        description="Drag rows or use arrows to reorder sections on the public homepage. Changes take effect immediately after saving."
        actions={
          <div className="flex items-center gap-2">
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
                <div className="md:col-span-7">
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
