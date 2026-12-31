"use client";

import React, { useState } from "react";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Save,
  Loader2,
  Navigation,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { CMS_ICON_OPTIONS, getCmsIcon } from "@/lib/cms-icons";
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

export default function NavigationSection({
  config,
  setConfig,
  onSave,
  isPending,
}) {
  const [expandedId, setExpandedId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const items = config?.navigation?.items || [];

  const setItems = (next) => {
    setConfig((prev) => ({
      ...prev,
      navigation: { ...(prev.navigation || {}), items: next },
    }));
  };

  const addNavItem = () => {
    const id = `nav-${Date.now()}`;
    setItems([
      ...items,
      {
        id,
        label: "New Page",
        href: "/",
        icon: "Link2",
        description: "",
        enabled: true,
        openInNewTab: false,
        children: [],
      },
    ]);
    setExpandedId(id);
  };

  const updateItem = (id, patch) => {
    setItems(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const moveItem = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setItems(next);
  };

  const addChild = (parentId) => {
    const parent = items.find((i) => i.id === parentId);
    if (!parent) return;
    updateItem(parentId, {
      children: [
        ...(parent.children || []),
        {
          id: `nav-c-${Date.now()}`,
          label: "Sub-link",
          href: "/",
          icon: "Link2",
          description: "",
          enabled: true,
          openInNewTab: false,
        },
      ],
    });
  };

  const updateChild = (parentId, childId, patch) => {
    const parent = items.find((i) => i.id === parentId);
    if (!parent) return;
    updateItem(parentId, {
      children: (parent.children || []).map((c) =>
        c.id === childId ? { ...c, ...patch } : c,
      ),
    });
  };

  const removeChild = (parentId, childId) => {
    const parent = items.find((i) => i.id === parentId);
    if (!parent) return;
    updateItem(parentId, {
      children: (parent.children || []).filter((c) => c.id !== childId),
    });
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="Header & Mobile Navigation"
        description="Configure top-level navigation links, icons, dropdown sub-menus, visibility, and order. Both the desktop header and fullscreen mobile menu stay in sync automatically."
        actions={
          <>
            <button
              type="button"
              onClick={addNavItem}
              className={adminBtnSecondary}
            >
              <Plus size={13} /> Add Nav Item
            </button>
            <button
              type="button"
              onClick={() => onSave(config, "Updated header navigation")}
              disabled={isPending}
              className={adminBtnPrimary}
            >
              {isPending ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              Save Navigation
            </button>
          </>
        }
      >
        {items.length === 0 ? (
          <EmptyState
            icon={Navigation}
            title="No navigation items"
            description="Add at least one navigation item for visitors to browse the site."
            action={
              <button
                type="button"
                onClick={addNavItem}
                className={adminBtnPrimary}
              >
                <Plus size={13} /> Add Item
              </button>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {items.map((item, idx) => {
              const Icon = getCmsIcon(item.icon);
              const isExpanded = expandedId === item.id;
              const childCount = item.children?.length || 0;

              return (
                <div
                  key={item.id}
                  className={`rounded-lg border transition-colors ${
                    item.enabled
                      ? "border-border bg-background/60"
                      : "border-border/50 bg-background/30 opacity-65"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2.5 p-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : item.id)
                      }
                      className="p-1 text-muted-foreground hover:text-foreground"
                      aria-label="Toggle item settings"
                    >
                      {isExpanded ? (
                        <ChevronDown size={14} />
                      ) : (
                        <ChevronRight size={14} />
                      )}
                    </button>
                    <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-foreground shrink-0">
                      <Icon size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-foreground">
                          {item.label}
                        </span>
                        <span className="text-[11px] font-mono text-muted-foreground">
                          {item.href}
                        </span>
                        {childCount > 0 && (
                          <StatusBadge status="info">
                            {childCount} dropdown item{childCount > 1 ? "s" : ""}
                          </StatusBadge>
                        )}
                        {item.openInNewTab && (
                          <StatusBadge status="neutral">New Tab</StatusBadge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                        aria-label="Move up"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === items.length - 1}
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
                        aria-label="Toggle visibility"
                      >
                        {item.enabled ? <Eye size={12} /> : <EyeOff size={12} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10"
                        aria-label="Delete item"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-border/70 p-4 space-y-4 bg-card/40">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <FieldRow label="Label">
                          <input
                            className={adminInputCls}
                            value={item.label}
                            onChange={(e) =>
                              updateItem(item.id, { label: e.target.value })
                            }
                          />
                        </FieldRow>
                        <FieldRow label="URL / Path">
                          <input
                            className={`${adminInputCls} font-mono`}
                            placeholder="/movie or https://..."
                            value={item.href}
                            onChange={(e) =>
                              updateItem(item.id, { href: e.target.value })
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
                        <FieldRow label="Description (optional)">
                          <input
                            className={adminInputCls}
                            placeholder="Tooltip / dropdown subtitle"
                            value={item.description || ""}
                            onChange={(e) =>
                              updateItem(item.id, {
                                description: e.target.value,
                              })
                            }
                          />
                        </FieldRow>
                      </div>

                      <label className="inline-flex items-center gap-2 text-xs text-foreground/90">
                        <input
                          type="checkbox"
                          checked={Boolean(item.openInNewTab)}
                          onChange={(e) =>
                            updateItem(item.id, {
                              openInNewTab: e.target.checked,
                            })
                          }
                        />
                        Open in new tab
                      </label>

                      {/* Dropdown children */}
                      <div className="pt-3 border-t border-border/60 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                            Dropdown Items ({childCount})
                          </span>
                          <button
                            type="button"
                            onClick={() => addChild(item.id)}
                            className={adminBtnSecondary}
                          >
                            <Plus size={12} /> Add Dropdown Link
                          </button>
                        </div>

                        {(item.children || []).map((child) => (
                          <div
                            key={child.id}
                            className="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-md border border-border bg-background/60 p-2.5 items-center"
                          >
                            <input
                              className={`${adminInputCls} sm:col-span-3`}
                              placeholder="Label"
                              value={child.label}
                              onChange={(e) =>
                                updateChild(item.id, child.id, {
                                  label: e.target.value,
                                })
                              }
                            />
                            <input
                              className={`${adminInputCls} font-mono sm:col-span-4`}
                              placeholder="/path or https://..."
                              value={child.href}
                              onChange={(e) =>
                                updateChild(item.id, child.id, {
                                  href: e.target.value,
                                })
                              }
                            />
                            <input
                              className={`${adminInputCls} sm:col-span-3`}
                              placeholder="Description"
                              value={child.description || ""}
                              onChange={(e) =>
                                updateChild(item.id, child.id, {
                                  description: e.target.value,
                                })
                              }
                            />
                            <div className="sm:col-span-2 flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateChild(item.id, child.id, {
                                    enabled: !child.enabled,
                                  })
                                }
                                className={`p-1.5 rounded-md border ${
                                  child.enabled
                                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                                    : "border-border text-muted-foreground"
                                }`}
                                aria-label="Toggle dropdown item"
                              >
                                {child.enabled ? (
                                  <Eye size={12} />
                                ) : (
                                  <EyeOff size={12} />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeChild(item.id, child.id)}
                                className="p-1.5 rounded-md text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10"
                                aria-label="Remove dropdown item"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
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
        title="Remove navigation item?"
        description={`Delete "${deleteTarget?.label}" from the site navigation?`}
        confirmLabel="Remove"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          setItems(items.filter((i) => i.id !== deleteTarget.id));
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
