"use client";

import React, { useState, useMemo } from "react";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Play,
  Film,
  Tv,
  X,
  Check,
  Loader2,
  ExternalLink,
  AlertCircle,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Copy,
  Star,
  Save,
  RotateCcw,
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
} from "./ui";
import {
  saveVideoSource,
  deleteVideoSource,
  bulkToggleVideoSources,
  reorderVideoSources,
} from "@/app/abmin/action";

const FEATURE_PRESETS = [
  "Recommended",
  "Fast",
  "Multi-Language",
  "Multi-sub",
  "Clean UI",
  "Backup",
  "Ads",
];

const EMPTY_SOURCE = {
  id: null,
  name: "",
  url: "",
  params: "",
  type: "movie",
  priority: 0,
  active: true,
  icon: "Play",
  features: [],
  description: "",
  paramStyle: "query",
  download: false,
  parseUrl: false,
};

function simulateSourceUrl(form) {
  const url = form.url?.trim() || "";
  const params = form.params?.trim() || "";
  if (!url) return "";
  const base = url.endsWith("/") ? url : `${url}/`;

  if (form.type === "movie") {
    switch (form.paramStyle) {
      case "path-slash":
      case "path-hyphen-mapi":
        return `${base}550`;
      default:
        return `${base}550${params}`;
    }
  } else {
    switch (form.paramStyle) {
      case "path-hyphen-mapi":
        return `${base}1399-1-1`;
      case "cinesrc":
        return `${base}1399?s=1&e=1`;
      default:
        return `${base}1399/1/1${params ? `?${params.replace(/^\?/, "")}` : ""}`;
    }
  }
}

export default function VideoSourcesSection({
  sources,
  setSources,
  config = null,
  onSetDefaultServer = null,
  onNotify,
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("movie");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState(EMPTY_SOURCE);
  const [saving, setSaving] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [pendingOrder, setPendingOrder] = useState(null); // Map-like object: { [id]: priority }

  const effectivePriority = (source) =>
    pendingOrder && pendingOrder[source.id] !== undefined
      ? pendingOrder[source.id]
      : Number(source.priority) || 0;

  const hasOrderChanges = Boolean(
    pendingOrder && Object.keys(pendingOrder).length > 0,
  );

  const defaultMovieServer = config?.player?.defaultMovieServer || "";
  const defaultTvServer = config?.player?.defaultTvServer || "";

  const isDefaultServer = (source) => {
    const target =
      source.type === "tv" ? defaultTvServer : defaultMovieServer;
    return (
      Boolean(target) &&
      source.name.trim().toLowerCase() === target.trim().toLowerCase()
    );
  };

  const sortedSources = useMemo(() => {
    return [...(sources || [])].sort((a, b) => {
      const pa =
        pendingOrder && pendingOrder[a.id] !== undefined
          ? pendingOrder[a.id]
          : Number(a.priority) || 0;
      const pb =
        pendingOrder && pendingOrder[b.id] !== undefined
          ? pendingOrder[b.id]
          : Number(b.priority) || 0;
      if (pb !== pa) return pb - pa;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  }, [sources, pendingOrder]);

  const canReorder =
    typeFilter !== "all" && statusFilter === "all" && search.trim() === "";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedSources.filter((s) => {
      if (typeFilter !== "all" && s.type !== typeFilter) return false;
      if (statusFilter === "active" && !s.active) return false;
      if (statusFilter === "inactive" && s.active) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.url.toLowerCase().includes(q) ||
        (Array.isArray(s.features) &&
          s.features.some((f) => f.toLowerCase().includes(q)))
      );
    });
  }, [sortedSources, search, typeFilter, statusFilter]);

  const applyReorderedList = (list) => {
    const total = list.length;
    const nextPatch = { ...(pendingOrder || {}) };
    list.forEach((item, index) => {
      // Top row gets highest priority: e.g. 100, 90, 80...
      nextPatch[item.id] = (total - index) * 10;
    });
    setPendingOrder(nextPatch);
  };

  const moveSource = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= filtered.length || fromIdx === toIdx) return;
    const nextList = [...filtered];
    const [moved] = nextList.splice(fromIdx, 1);
    nextList.splice(toIdx, 0, moved);
    applyReorderedList(nextList);
  };

  const nudgePriority = (source, delta) => {
    const current = effectivePriority(source);
    setPendingOrder((prev) => ({
      ...(prev || {}),
      [source.id]: current + delta,
    }));
  };

  const handleSaveOrder = async () => {
    if (!hasOrderChanges) return;
    const items = Object.entries(pendingOrder).map(([id, priority]) => ({
      id,
      priority: Number(priority) || 0,
    }));
    const prevOrder = pendingOrder;
    setSavingOrder(true);
    const res = await reorderVideoSources(items);
    setSavingOrder(false);
    if (res.success) {
      if (res.sources) setSources(res.sources);
      setPendingOrder(null);
      onNotify(`Saved priority order for ${items.length} source(s).`);
    } else {
      setPendingOrder(prevOrder);
      onNotify(res.error || "Failed to save priority order.", "error");
    }
  };

  const openCreate = () => {
    const nextPriority =
      filtered.length > 0 ? effectivePriority(filtered[0]) + 10 : 10;
    setFormData({
      ...EMPTY_SOURCE,
      type: typeFilter === "tv" ? "tv" : "movie",
      priority: nextPriority,
    });
    setModalOpen(true);
  };

  const openEdit = (source) => {
    setFormData({
      ...EMPTY_SOURCE,
      ...source,
      priority: effectivePriority(source),
      features: Array.isArray(source.features) ? source.features : [],
    });
    setModalOpen(true);
  };

  const openDuplicate = (source) => {
    setFormData({
      ...EMPTY_SOURCE,
      ...source,
      id: null,
      name: `${source.name} Copy`,
      priority: Math.max(0, effectivePriority(source) - 1),
      features: Array.isArray(source.features) ? source.features : [],
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveVideoSource({
      ...formData,
      priority: Number(formData.priority) || 0,
    });
    setSaving(false);
    if (res.success) {
      if (res.sources) setSources(res.sources);
      onNotify(
        formData.id
          ? `Updated source "${formData.name}"`
          : `Created source "${formData.name}"`,
      );
      setModalOpen(false);
    } else {
      onNotify(res.error || "Failed to save video source.", "error");
    }
  };

  const handleToggleActive = async (source) => {
    setSaving(true);
    const res = await saveVideoSource({ ...source, active: !source.active });
    setSaving(false);
    if (res.success) {
      if (res.sources) setSources(res.sources);
      onNotify(
        `${source.name} ${!source.active ? "enabled" : "disabled"}.`,
      );
    } else {
      onNotify(res.error || "Failed to toggle source.", "error");
    }
  };

  const handleBulkToggle = async (active) => {
    if (selectedIds.length === 0) return;
    setSaving(true);
    const res = await bulkToggleVideoSources(selectedIds, active);
    setSaving(false);
    if (res.success) {
      if (res.sources) setSources(res.sources);
      onNotify(
        `${active ? "Enabled" : "Disabled"} ${selectedIds.length} source(s).`,
      );
      setSelectedIds([]);
    } else {
      onNotify(res.error || "Bulk update failed.", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setSaving(true);
    const res = await deleteVideoSource(deleteId);
    setSaving(false);
    if (res.success) {
      if (res.sources) setSources(res.sources);
      onNotify("Video source deleted.");
      setDeleteId(null);
    } else {
      onNotify(res.error || "Delete failed.", "error");
    }
  };

  const toggleFeature = (feat) => {
    setFormData((f) => {
      const curr = Array.isArray(f.features) ? f.features : [];
      return {
        ...f,
        features: curr.includes(feat)
          ? curr.filter((x) => x !== feat)
          : [...curr, feat],
      };
    });
  };

  const simulatedUrl = simulateSourceUrl(formData);

  return (
    <div className="space-y-4">
      <SectionCard
        title="Video & Streaming Providers"
        description="Manage embed endpoints, URL parameter styles, priorities, and active states for Movie and TV players."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {hasOrderChanges && (
              <>
                <button
                  type="button"
                  onClick={() => setPendingOrder(null)}
                  disabled={savingOrder}
                  className={adminBtnSecondary}
                >
                  <RotateCcw size={13} /> Reset Order
                </button>
                <button
                  type="button"
                  onClick={handleSaveOrder}
                  disabled={savingOrder}
                  className={adminBtnPrimary}
                >
                  {savingOrder ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Save size={13} />
                  )}
                  Save Priority Order
                </button>
              </>
            )}
            {selectedIds.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => handleBulkToggle(true)}
                  disabled={saving}
                  className={adminBtnSecondary}
                >
                  Enable ({selectedIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkToggle(false)}
                  disabled={saving}
                  className={adminBtnSecondary}
                >
                  Disable ({selectedIds.length})
                </button>
              </>
            )}
            <button
              type="button"
              onClick={openCreate}
              className={adminBtnPrimary}
            >
              <Plus size={13} /> Add Source
            </button>
          </div>
        }
      >
        {/* Quick Reorder Type Tabs + Toolbar */}
        <div className="flex flex-col sm:flex-row gap-2 mb-3">
          <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-950 p-0.5 shrink-0">
            {[
              { id: "movie", label: "Movie Sources" },
              { id: "tv", label: "TV Sources" },
              { id: "all", label: "All" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-2.5 py-1.5 rounded text-[11px] font-medium transition-colors ${
                  typeFilter === tab.id
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search providers by name, URL, or tag..."
              className={`${adminInputCls} pl-9`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`${adminSelectCls} sm:w-32`}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Disabled</option>
          </select>
        </div>

        <p className="text-[11px] text-zinc-500 mb-3">
          {canReorder
            ? "Drag rows or use arrows to reorder playback priority (top = #1 in player), then click Save Priority Order."
            : "Tip: Select the Movies or TV tab above to drag-and-drop reorder servers, or nudge priorities inline."}
          {hasOrderChanges && (
            <span className="ml-2 text-amber-300 font-medium">
              • Unsaved priority changes
            </span>
          )}
        </p>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Play}
            title="No video sources found"
            description="Add a streaming embed provider or adjust your search filters."
            action={
              <button
                type="button"
                onClick={openCreate}
                className={adminBtnPrimary}
              >
                <Plus size={13} /> Add Video Source
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <th className="py-2.5 pr-3 w-8">
                    <input
                      type="checkbox"
                      aria-label="Select all sources"
                      checked={
                        filtered.length > 0 &&
                        filtered.every((s) => selectedIds.includes(s.id))
                      }
                      onChange={(e) =>
                        setSelectedIds(
                          e.target.checked ? filtered.map((s) => s.id) : [],
                        )
                      }
                    />
                  </th>
                  <th className="py-2.5 pr-4">Provider</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Param Style</th>
                  <th className="py-2.5 pr-4">Priority / Order</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-xs">
                {filtered.map((source, idx) => {
                  const priorityVal = effectivePriority(source);
                  const isDirtyRow =
                    pendingOrder && pendingOrder[source.id] !== undefined;
                  const isDefault = isDefaultServer(source);

                  return (
                  <tr
                    key={source.id}
                    draggable={canReorder}
                    onDragStart={() => {
                      if (canReorder) setDraggedId(source.id);
                    }}
                    onDragOver={(e) => {
                      if (canReorder) {
                        e.preventDefault();
                        if (dragOverId !== source.id) setDragOverId(source.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverId === source.id) setDragOverId(null);
                    }}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    onDrop={() => {
                      if (!canReorder || !draggedId || draggedId === source.id) {
                        setDraggedId(null);
                        setDragOverId(null);
                        return;
                      }
                      const fromIdx = filtered.findIndex((s) => s.id === draggedId);
                      moveSource(fromIdx, idx);
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    className={`hover:bg-zinc-900/60 transition-colors ${
                      !source.active ? "opacity-60" : ""
                    } ${draggedId === source.id ? "bg-indigo-500/10 opacity-50" : ""} ${
                      dragOverId === source.id && draggedId !== source.id
                        ? "border-t-2 border-indigo-400 bg-indigo-500/5"
                        : ""
                    }`}
                  >
                    <td className="py-2.5 pr-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(source.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked
                              ? [...prev, source.id]
                              : prev.filter((id) => id !== source.id),
                          )
                        }
                      />
                    </td>
                    <td className="py-2.5 pr-4">
                      <div className="flex items-start gap-2 min-w-0">
                        {canReorder && (
                          <span
                            className="cursor-grab text-zinc-600 hover:text-zinc-300 mt-0.5 shrink-0"
                            title="Drag to reorder"
                          >
                            <GripVertical size={14} />
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                              #{idx + 1}
                            </span>
                            <span className="font-medium text-zinc-100">
                              {source.name}
                            </span>
                            {isDefault && (
                              <StatusBadge status="info">
                                <span className="inline-flex items-center gap-1">
                                  <Star size={9} className="fill-current" /> Default
                                </span>
                              </StatusBadge>
                            )}
                            {Array.isArray(source.features) &&
                              source.features.slice(0, 2).map((f) => (
                                <StatusBadge key={f} status="neutral">
                                  {f}
                                </StatusBadge>
                              ))}
                          </div>
                          <p className="text-[11px] text-zinc-500 font-mono truncate max-w-[260px] mt-0.5">
                            {source.url}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge status={source.type === "tv" ? "info" : "neutral"}>
                        {source.type === "tv" ? (
                          <span className="inline-flex items-center gap-1">
                            <Tv size={10} /> TV
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Film size={10} /> Movie
                          </span>
                        )}
                      </StatusBadge>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-zinc-400">
                      {source.paramStyle}
                    </td>
                    <td className="py-2.5 pr-4">
                      <div className="inline-flex items-center gap-1">
                        {canReorder && (
                          <>
                            <button
                              type="button"
                              onClick={() => moveSource(idx, idx - 1)}
                              disabled={idx === 0}
                              title="Move up"
                              className="p-1 rounded border border-zinc-800 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                            >
                              <ArrowUp size={11} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSource(idx, idx + 1)}
                              disabled={idx === filtered.length - 1}
                              title="Move down"
                              className="p-1 rounded border border-zinc-800 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                            >
                              <ArrowDown size={11} />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => nudgePriority(source, -5)}
                          title="Decrease priority by 5"
                          className="px-1.5 py-0.5 rounded border border-zinc-800 text-[10px] text-zinc-400 hover:text-zinc-100"
                        >
                          −5
                        </button>
                        <span
                          className={`min-w-[2.2rem] text-center font-mono tabular-nums ${
                            isDirtyRow
                              ? "text-amber-300 font-semibold"
                              : "text-zinc-200"
                          }`}
                        >
                          {priorityVal}
                        </span>
                        <button
                          type="button"
                          onClick={() => nudgePriority(source, 5)}
                          title="Increase priority by 5"
                          className="px-1.5 py-0.5 rounded border border-zinc-800 text-[10px] text-zinc-400 hover:text-zinc-100"
                        >
                          +5
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge
                        status={source.active ? "success" : "danger"}
                      >
                        {source.active ? "Active" : "Disabled"}
                      </StatusBadge>
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        {onSetDefaultServer && (
                          <button
                            type="button"
                            onClick={() => onSetDefaultServer(source)}
                            title={
                              isDefault
                                ? "Current default server"
                                : `Set as default ${source.type} server`
                            }
                            className={`p-1.5 rounded transition-colors ${
                              isDefault
                                ? "text-amber-400 bg-amber-500/10"
                                : "text-zinc-400 hover:text-amber-300 hover:bg-zinc-800"
                            }`}
                          >
                            <Star
                              size={13}
                              className={isDefault ? "fill-current" : ""}
                            />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleActive(source)}
                          title={source.active ? "Disable" : "Enable"}
                          className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                        >
                          {source.active ? (
                            <Eye size={13} />
                          ) : (
                            <EyeOff size={13} />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openDuplicate(source)}
                          title="Duplicate source"
                          className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(source)}
                          title="Edit source"
                          className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(source.id)}
                          title="Delete source"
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
      </SectionCard>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-xl rounded-lg border border-zinc-800 bg-zinc-900 p-5 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-sm font-semibold text-zinc-100">
                {formData.id ? "Edit Video Source" : "New Video Source"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-zinc-500 hover:text-zinc-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldRow label="Provider Name">
                <input
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="e.g. VidSrc Pro"
                  className={adminInputCls}
                />
              </FieldRow>

              <FieldRow label="Media Type">
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, type: e.target.value }))
                  }
                  className={adminSelectCls}
                >
                  <option value="movie">Movie</option>
                  <option value="tv">TV Series</option>
                </select>
              </FieldRow>

              <FieldRow label="Base Embed URL" className="sm:col-span-2">
                <input
                  required
                  value={formData.url}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, url: e.target.value }))
                  }
                  placeholder="https://vidsrc.to/embed/movie/"
                  className={`${adminInputCls} font-mono`}
                />
              </FieldRow>

              <FieldRow label="Parameter Style">
                <select
                  value={formData.paramStyle}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, paramStyle: e.target.value }))
                  }
                  className={adminSelectCls}
                >
                  <option value="query">query (?key=val)</option>
                  <option value="path-slash">path-slash (/id/s/e)</option>
                  <option value="path-hyphen-mapi">
                    path-hyphen-mapi (/id-s-e)
                  </option>
                  <option value="cinesrc">cinesrc (/id?s=1&e=1)</option>
                </select>
              </FieldRow>

              <FieldRow label="Priority (higher = first)">
                <input
                  type="number"
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, priority: e.target.value }))
                  }
                  className={adminInputCls}
                />
              </FieldRow>

              <FieldRow label="Extra Query Params (optional)">
                <input
                  value={formData.params || ""}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, params: e.target.value }))
                  }
                  placeholder="?autoplay=1"
                  className={`${adminInputCls} font-mono`}
                />
              </FieldRow>

              <FieldRow label="Icon Name (Lucide)">
                <input
                  value={formData.icon || "Play"}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, icon: e.target.value }))
                  }
                  placeholder="Play, Crown, Webhook..."
                  className={adminInputCls}
                />
              </FieldRow>

              <FieldRow label="Description" className="sm:col-span-2">
                <input
                  value={formData.description || ""}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Short note shown in player server selector"
                  className={adminInputCls}
                />
              </FieldRow>
            </div>

            {/* Feature Tags */}
            <div>
              <span className="block text-xs font-medium text-zinc-300 mb-2">
                Feature Badges
              </span>
              <div className="flex flex-wrap gap-1.5">
                {FEATURE_PRESETS.map((feat) => {
                  const selected = formData.features?.includes(feat);
                  return (
                    <button
                      key={feat}
                      type="button"
                      onClick={() => toggleFeature(feat)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        selected
                          ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-300"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {feat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Flags */}
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={Boolean(formData.active)}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, active: e.target.checked }))
                  }
                />
                Active on site
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={Boolean(formData.download)}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, download: e.target.checked }))
                  }
                />
                Supports Download
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={Boolean(formData.parseUrl)}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, parseUrl: e.target.checked }))
                  }
                />
                Parse URL
              </label>
            </div>

            {/* Endpoint Simulator */}
            {simulatedUrl && (
              <div className="rounded-md border border-zinc-800 bg-zinc-950 p-3">
                <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1">
                  <span className="flex items-center gap-1">
                    <AlertCircle size={11} /> Resolved Endpoint Preview (
                    {formData.type === "movie"
                      ? "Fight Club #550"
                      : "Game of Thrones #1399 S1E1"}
                    )
                  </span>
                  <a
                    href={simulatedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-400 hover:underline"
                  >
                    Test in tab <ExternalLink size={10} />
                  </a>
                </div>
                <p className="font-mono text-[11px] text-zinc-300 break-all">
                  {simulatedUrl}
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-zinc-800 pt-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className={adminBtnSecondary}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className={adminBtnPrimary}
              >
                {saving ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Check size={13} />
                )}
                {formData.id ? "Save Changes" : "Create Source"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Video Source"
        description="This permanently removes the streaming provider from PostgreSQL and invalidates the video-sources cache."
        confirmLabel="Delete Source"
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
