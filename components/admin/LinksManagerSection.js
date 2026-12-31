"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Save,
  Loader2,
  Search,
  ExternalLink,
  Link2,
} from "lucide-react";
import {
  CMS_ICON_OPTIONS,
  LINK_CATEGORIES,
  LINK_PLACEMENTS,
  getCmsIcon,
} from "@/lib/cms-icons";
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

export default function LinksManagerSection({
  config,
  setConfig,
  onSave,
  isPending,
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [placementFilter, setPlacementFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const items = config?.links?.items || [];

  const setItems = (next) => {
    const normalized = next.map((item, idx) => ({ ...item, order: idx }));
    setConfig((prev) => ({
      ...prev,
      links: { ...(prev.links || {}), items: normalized },
    }));
  };

  const addLink = () => {
    const id = `lnk-${Date.now()}`;
    const newItem = {
      id,
      label: "New Link",
      url: "/",
      icon: "Link2",
      description: "",
      category: categoryFilter === "all" ? "custom" : categoryFilter,
      placement: placementFilter === "all" ? "footer" : placementFilter,
      order: items.length,
      enabled: true,
      openInNewTab: false,
    };
    setItems([...items, newItem]);
    setEditingId(id);
  };

  const updateItem = (id, patch) => {
    setItems(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const moveItem = (id, delta) => {
    const idx = items.findIndex((i) => i.id === id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setItems(next);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (placementFilter !== "all" && item.placement !== placementFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q)
      );
    });
  }, [items, search, categoryFilter, placementFilter]);

  return (
    <div className="space-y-4">
      <SectionCard
        title="Centralized Link Manager"
        description="Manage all internal and external links across header, footer, mobile menu, contact, and team areas from one place."
        actions={
          <>
            <button
              type="button"
              onClick={addLink}
              className={adminBtnSecondary}
            >
              <Plus size={13} /> Add Link
            </button>
            <button
              type="button"
              onClick={() => onSave(config, "Updated centralized links")}
              disabled={isPending}
              className={adminBtnPrimary}
            >
              {isPending ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              Save Links
            </button>
          </>
        }
      >
        {/* Filter bar */}
        <div className="flex flex-col sm:flex-row gap-2.5 mb-4">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              className={`${adminInputCls} pl-9`}
              placeholder="Search links by name, URL, or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className={`${adminSelectCls} sm:w-44`}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {LINK_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            className={`${adminSelectCls} sm:w-44`}
            value={placementFilter}
            onChange={(e) => setPlacementFilter(e.target.value)}
            aria-label="Filter by placement"
          >
            <option value="all">All Placements</option>
            {LINK_PLACEMENTS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Link2}
            title="No links found"
            description={
              items.length === 0
                ? "Add your first link to start managing site-wide URLs."
                : "Try adjusting your search or filter criteria."
            }
            action={
              items.length === 0 ? (
                <button
                  type="button"
                  onClick={addLink}
                  className={adminBtnPrimary}
                >
                  <Plus size={13} /> Add First Link
                </button>
              ) : null
            }
          />
        ) : (
          <div className="space-y-2.5">
            {filtered.map((item) => {
              const Icon = getCmsIcon(item.icon, Link2);
              const isEditing = editingId === item.id;
              const realIdx = items.findIndex((i) => i.id === item.id);

              return (
                <div
                  key={item.id}
                  className={`rounded-lg border transition-colors ${
                    item.enabled
                      ? "border-border bg-background/60"
                      : "border-border/50 bg-background/30 opacity-70"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2.5 p-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-foreground shrink-0">
                      <Icon size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-foreground truncate">
                          {item.label}
                        </span>
                        <StatusBadge status="neutral">
                          {LINK_CATEGORIES.find((c) => c.id === item.category)
                            ?.label || item.category}
                        </StatusBadge>
                        <StatusBadge status="info">
                          {LINK_PLACEMENTS.find((p) => p.id === item.placement)
                            ?.label || item.placement}
                        </StatusBadge>
                        {item.openInNewTab && (
                          <ExternalLink
                            size={11}
                            className="text-muted-foreground"
                            title="Opens in new tab"
                          />
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground font-mono truncate mt-0.5">
                        {item.url || "(empty URL)"}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveItem(item.id, -1)}
                        disabled={realIdx === 0}
                        className="p-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                        aria-label="Move up"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(item.id, 1)}
                        disabled={realIdx === items.length - 1}
                        className="p-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                        aria-label="Move down"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(item.id, { enabled: !item.enabled })
                        }
                        className={`p-1.5 rounded-md border ${
                          item.enabled
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                            : "border-border text-muted-foreground"
                        }`}
                        aria-label={item.enabled ? "Disable link" : "Enable link"}
                      >
                        {item.enabled ? <Eye size={12} /> : <EyeOff size={12} />}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingId(isEditing ? null : item.id)
                        }
                        className={adminBtnSecondary}
                      >
                        {isEditing ? "Done" : "Edit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10"
                        aria-label="Delete link"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="border-t border-border/70 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-card/40">
                      <FieldRow label="Label">
                        <input
                          className={adminInputCls}
                          value={item.label}
                          onChange={(e) =>
                            updateItem(item.id, { label: e.target.value })
                          }
                        />
                      </FieldRow>
                      <FieldRow label="URL">
                        <input
                          className={`${adminInputCls} font-mono`}
                          placeholder="/about or https://..."
                          value={item.url}
                          onChange={(e) =>
                            updateItem(item.id, { url: e.target.value })
                          }
                        />
                      </FieldRow>
                      <FieldRow label="Icon">
                        <select
                          className={adminSelectCls}
                          value={item.icon || "Link2"}
                          onChange={(e) =>
                            updateItem(item.id, { icon: e.target.value })
                          }
                        >
                          {CMS_ICON_OPTIONS.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </FieldRow>
                      <FieldRow label="Category">
                        <select
                          className={adminSelectCls}
                          value={item.category}
                          onChange={(e) =>
                            updateItem(item.id, { category: e.target.value })
                          }
                        >
                          {LINK_CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </FieldRow>
                      <FieldRow label="Placement">
                        <select
                          className={adminSelectCls}
                          value={item.placement}
                          onChange={(e) =>
                            updateItem(item.id, { placement: e.target.value })
                          }
                        >
                          {LINK_PLACEMENTS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </FieldRow>
                      <FieldRow label="Description (optional)">
                        <input
                          className={adminInputCls}
                          placeholder="Short description..."
                          value={item.description || ""}
                          onChange={(e) =>
                            updateItem(item.id, { description: e.target.value })
                          }
                        />
                      </FieldRow>
                      <label className="flex items-center gap-2 text-xs text-foreground/90 sm:col-span-2">
                        <input
                          type="checkbox"
                          checked={Boolean(item.openInNewTab)}
                          onChange={(e) =>
                            updateItem(item.id, {
                              openInNewTab: e.target.checked,
                            })
                          }
                        />
                        Open link in a new browser tab
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete link?"
        description={`Remove "${deleteTarget?.label}" from the centralized link manager? Remember to save changes to publish.`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          setItems(items.filter((i) => i.id !== deleteTarget.id));
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
