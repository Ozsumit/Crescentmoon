"use client";

import React from "react";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  Loader2,
  ExternalLink,
} from "lucide-react";
import {
  SectionCard,
  FieldRow,
  ToggleSwitch,
  adminInputCls,
  adminBtnPrimary,
  adminBtnSecondary,
} from "./ui";

export default function FooterSection({
  config,
  setConfig,
  onSave,
  isPending,
  onNavigate,
}) {
  const footer = config?.footer || {
    description: config?.visual?.footerTagline || "",
    showSocialLinks: true,
    showMoviePick: true,
    showApps: true,
    showFeedback: true,
    copyrightText: "© {year} VASS INC. / COMSIC",
    contactEmail: "",
    contactNote: "",
    customContent: "",
    watermarkText: "CRESCENT",
    columns: [],
    legalLinks: [],
  };

  const columns = footer.columns || [];

  const updateFooter = (patch) => {
    setConfig((prev) => ({
      ...prev,
      visual:
        patch.description !== undefined
          ? { ...(prev.visual || {}), footerTagline: patch.description }
          : prev.visual,
      footer: { ...(prev.footer || footer), ...patch },
    }));
  };

  const addColumn = () => {
    updateFooter({
      columns: [
        ...columns,
        {
          id: `col-${Date.now()}`,
          title: "New Column",
          links: [],
        },
      ],
    });
  };

  const updateColumn = (colId, patch) => {
    updateFooter({
      columns: columns.map((c) => (c.id === colId ? { ...c, ...patch } : c)),
    });
  };

  const removeColumn = (colId) => {
    updateFooter({ columns: columns.filter((c) => c.id !== colId) });
  };

  const moveColumn = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= columns.length) return;
    const next = [...columns];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    updateFooter({ columns: next });
  };

  const addLinkToColumn = (colId) => {
    const col = columns.find((c) => c.id === colId);
    if (!col) return;
    updateColumn(colId, {
      links: [
        ...(col.links || []),
        {
          id: `fl-${Date.now()}`,
          label: "New Link",
          href: "/",
          openInNewTab: false,
        },
      ],
    });
  };

  const updateLinkInColumn = (colId, linkId, patch) => {
    const col = columns.find((c) => c.id === colId);
    if (!col) return;
    updateColumn(colId, {
      links: (col.links || []).map((l) =>
        l.id === linkId ? { ...l, ...patch } : l,
      ),
    });
  };

  const removeLinkFromColumn = (colId, linkId) => {
    const col = columns.find((c) => c.id === colId);
    if (!col) return;
    updateColumn(colId, {
      links: (col.links || []).filter((l) => l.id !== linkId),
    });
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="Footer Branding & Content"
        description="Customize the website footer, copyright line, visibility toggles, and navigation columns."
        actions={
          <button
            type="button"
            onClick={() => onSave(config, "Updated footer configuration")}
            disabled={isPending}
            className={adminBtnPrimary}
          >
            {isPending ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Save size={13} />
            )}
            Save Footer
          </button>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <FieldRow label="Footer Description / Tagline" className="md:col-span-2">
              <input
                className={adminInputCls}
                value={footer.description || ""}
                onChange={(e) => updateFooter({ description: e.target.value })}
              />
            </FieldRow>
            <FieldRow
              label="Copyright Text"
              hint="Supports {year} placeholder"
            >
              <input
                className={adminInputCls}
                value={footer.copyrightText || ""}
                onChange={(e) =>
                  updateFooter({ copyrightText: e.target.value })
                }
              />
            </FieldRow>
            <FieldRow label="Background Watermark Text">
              <input
                className={adminInputCls}
                placeholder="CRESCENT"
                value={footer.watermarkText || ""}
                onChange={(e) =>
                  updateFooter({ watermarkText: e.target.value })
                }
              />
            </FieldRow>
            <FieldRow label="Contact Email (optional)">
              <input
                className={adminInputCls}
                placeholder="hello@example.com"
                value={footer.contactEmail || ""}
                onChange={(e) => updateFooter({ contactEmail: e.target.value })}
              />
            </FieldRow>
            <FieldRow label="Custom Footer Note (optional)">
              <input
                className={adminInputCls}
                placeholder="Short legal or community notice..."
                value={footer.customContent || ""}
                onChange={(e) =>
                  updateFooter({ customContent: e.target.value })
                }
              />
            </FieldRow>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-border/70">
            <ToggleSwitch
              id="ft-social"
              checked={footer.showSocialLinks !== false}
              onChange={(val) => updateFooter({ showSocialLinks: val })}
              label="Social Links"
            />
            <ToggleSwitch
              id="ft-apps"
              checked={footer.showApps !== false}
              onChange={(val) => updateFooter({ showApps: val })}
              label="App Downloads"
            />
            <ToggleSwitch
              id="ft-feedback"
              checked={footer.showFeedback !== false}
              onChange={(val) => updateFooter({ showFeedback: val })}
              label="Feedback Form"
            />
            <ToggleSwitch
              id="ft-pick"
              checked={footer.showMoviePick !== false}
              onChange={(val) => updateFooter({ showMoviePick: val })}
              label="Creator's Pick"
            />
          </div>

          {onNavigate && (
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground pt-1">
              <span>Social icons are pulled from</span>
              <button
                type="button"
                onClick={() => onNavigate("social")}
                className="text-primary underline underline-offset-2 inline-flex items-center gap-1"
              >
                Social Media <ExternalLink size={11} />
              </button>
              <span>and downloads from</span>
              <button
                type="button"
                onClick={() => onNavigate("downloads")}
                className="text-primary underline underline-offset-2 inline-flex items-center gap-1"
              >
                Downloads <ExternalLink size={11} />
              </button>
            </div>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title={`Footer Columns (${columns.length})`}
        description="Add, reorder, edit, or remove footer link columns (up to 6 columns)."
        actions={
          <button
            type="button"
            onClick={addColumn}
            disabled={columns.length >= 6}
            className={adminBtnSecondary}
          >
            <Plus size={13} /> Add Column
          </button>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {columns.map((col, idx) => (
            <div
              key={col.id}
              className="rounded-lg border border-border bg-background/60 p-3.5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <input
                  className={`${adminInputCls} font-semibold`}
                  value={col.title}
                  onChange={(e) =>
                    updateColumn(col.id, { title: e.target.value })
                  }
                  placeholder="Column title"
                />
                <button
                  type="button"
                  onClick={() => moveColumn(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 shrink-0"
                  aria-label="Move column left"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => moveColumn(idx, 1)}
                  disabled={idx === columns.length - 1}
                  className="p-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 shrink-0"
                  aria-label="Move column right"
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => removeColumn(col.id)}
                  className="p-1.5 rounded-md text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 shrink-0"
                  aria-label="Delete column"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              <div className="space-y-2">
                {(col.links || []).map((link) => (
                  <div
                    key={link.id}
                    className="rounded-md border border-border/80 bg-card/60 p-2 space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        className={`${adminInputCls} py-1.5 text-xs`}
                        placeholder="Link label"
                        value={link.label}
                        onChange={(e) =>
                          updateLinkInColumn(col.id, link.id, {
                            label: e.target.value,
                          })
                        }
                      />
                      <button
                        type="button"
                        onClick={() => removeLinkFromColumn(col.id, link.id)}
                        className="p-1.5 rounded text-muted-foreground hover:text-rose-400 shrink-0"
                        aria-label="Remove link"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <input
                      className={`${adminInputCls} py-1 text-[11px] font-mono`}
                      placeholder="/path or https://..."
                      value={link.href}
                      onChange={(e) =>
                        updateLinkInColumn(col.id, link.id, {
                          href: e.target.value,
                        })
                      }
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => addLinkToColumn(col.id)}
                  className={`${adminBtnSecondary} w-full`}
                >
                  <Plus size={12} /> Add Link
                </button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
