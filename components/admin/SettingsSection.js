"use client";

import React, { useState } from "react";
import { Save, Loader2, Megaphone, RotateCcw, KeyRound, ShieldCheck, Sparkles, Plus, Trash2, Copy, Upload, FileJson, Check, Eye, ArrowUp, ArrowDown, Wrench, Zap } from "lucide-react";
import { SITE_THEMES } from "@/lib/themes";
import {
  CHATGPT_CHANGELOG_PROMPT,
  parseChangelogInput,
} from "@/lib/changelog-parser";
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
  changeAdminPassword,
  resetAdminPasswordToEnv,
} from "@/app/abmin/action";

const SETTINGS_TABS = [
  { id: "general", label: "General" },
  { id: "appearance", label: "Appearance" },
  { id: "playback", label: "Playback" },
  { id: "seo", label: "SEO" },
  { id: "performance", label: "Performance" },
  { id: "integrations", label: "Integrations" },
  { id: "security", label: "Security" },
];

export default function SettingsSection({
  config,
  setConfig,
  overview,
  sources = [],
  onSave,
  onNotify,
  isPending,
  initialSubTab = "general",
}) {
  const [subTab, setSubTab] = useState(initialSubTab);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const [promptCopied, setPromptCopied] = useState(false);
  const [showChangelogPreview, setShowChangelogPreview] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [customPwActive, setCustomPwActive] = useState(
    Boolean(overview?.customPasswordActive),
  );

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    const res = await changeAdminPassword({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    setSavingPassword(false);
    if (res.success) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setCustomPwActive(true);
      onNotify?.("Admin password updated securely.");
    } else {
      onNotify?.(res.error || "Failed to update password.", "error");
    }
  };

  const handleResetToEnv = async () => {
    if (!currentPassword) {
      onNotify?.("Enter your current password to reset to env default.", "error");
      return;
    }
    setSavingPassword(true);
    const res = await resetAdminPasswordToEnv({ currentPassword });
    setSavingPassword(false);
    if (res.success) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setCustomPwActive(false);
      onNotify?.("Reverted to ADMIN_PASSWORD environment variable.");
    } else {
      onNotify?.(res.error || "Failed to reset password.", "error");
    }
  };

  const movieSources = sources.filter((s) => s.type === "movie");
  const tvSources = sources.filter((s) => s.type === "tv");
  const ann = config.general.announcement || {
    id: "ann-default",
    enabled: Boolean(config.general.announcementEnabled),
    title: "",
    text: config.general.announcementText || "",
    link: config.general.announcementLink || "",
    linkLabel: "Learn more",
    variant: "info",
    displayStyle: "banner",
    frequency: "every_visit",
  };

  const updateAnnouncement = (patch) => {
    setConfig((p) => {
      const nextAnn = { ...(p.general.announcement || ann), ...patch };
      return {
        ...p,
        general: {
          ...p.general,
          announcementEnabled: nextAnn.enabled,
          announcementText: nextAnn.text,
          announcementLink: nextAnn.link,
          announcement: nextAnn,
        },
      };
    });
  };

  const changelog = config.general.changelog || {
    enabled: false,
    version: "1.0.0",
    title: "What's New",
    subtitle: "Recent updates and improvements on Cmoon.",
    badgeLabel: "Update",
    ctaLabel: "Got it",
    autoOpen: true,
    entries: [],
  };

  const updateChangelog = (patch) => {
    setConfig((p) => ({
      ...p,
      general: {
        ...p.general,
        changelog: { ...(p.general.changelog || changelog), ...patch },
      },
    }));
  };

  const updateChangelogEntry = (idx, patch) => {
    const next = (changelog.entries || []).map((entry, i) =>
      i === idx ? { ...entry, ...patch } : entry,
    );
    updateChangelog({ entries: next });
  };

  const addChangelogEntry = () => {
    const next = [
      ...(changelog.entries || []),
      {
        id: `cl-${Date.now()}`,
        type: "new",
        title: "",
        description: "",
      },
    ];
    updateChangelog({ entries: next });
  };

  const removeChangelogEntry = (idx) => {
    const next = (changelog.entries || []).filter((_, i) => i !== idx);
    updateChangelog({ entries: next });
  };

  const moveChangelogEntry = (idx, delta) => {
    const list = [...(changelog.entries || [])];
    const target = idx + delta;
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(target, 0, moved);
    updateChangelog({ entries: list });
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(CHATGPT_CHANGELOG_PROMPT);
      setPromptCopied(true);
      onNotify?.("ChatGPT prompt copied to clipboard.");
      setTimeout(() => setPromptCopied(false), 2000);
    } catch {
      onNotify?.("Could not access clipboard. Copy manually.", "error");
    }
  };

  const handleImportFile = async (file) => {
    if (!file) return;
    if (file.size > 512 * 1024) {
      setImportError("File must be under 512 KB.");
      return;
    }
    const text = await file.text();
    setImportText(text);
    setImportError("");
  };

  const handleApplyImport = (mode = "replace") => {
    const result = parseChangelogInput(importText);
    if (!result.ok) {
      setImportError(result.error);
      return;
    }
    setImportError("");
    const { entries: importedEntries, ...metaPatch } = result.patch;
    const nextEntries =
      importedEntries && importedEntries.length > 0
        ? mode === "append"
          ? [...(changelog.entries || []), ...importedEntries].slice(0, 30)
          : importedEntries
        : changelog.entries || [];
    updateChangelog({
      ...metaPatch,
      entries: nextEntries,
    });
    setImportOpen(false);
    setImportText("");
    onNotify?.(
      `Imported ${result.format.toUpperCase()} changelog (${result.count} ${result.count === 1 ? "entry" : "entries"}). Remember to Save Settings.`,
    );
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="Application Settings"
        description="Centralized configuration persisted in Neon PostgreSQL and cached site-wide."
        actions={
          <button
            type="button"
            onClick={() =>
              onSave(config, `Updated ${subTab} application settings`)
            }
            disabled={isPending}
            className={adminBtnPrimary}
          >
            {isPending ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Save size={13} />
            )}
            Save Settings
          </button>
        }
      >
        {/* Sub-navigation */}
        <div className="flex flex-wrap gap-1 border-b border-zinc-800 pb-3 mb-5">
          {SETTINGS_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                subTab === t.id
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* GENERAL */}
        {subTab === "general" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldRow label="Site Name">
                <input
                  className={adminInputCls}
                  value={config.general.siteName}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      general: { ...p.general, siteName: e.target.value },
                    }))
                  }
                />
              </FieldRow>
              <FieldRow label="Short Brand Name">
                <input
                  className={adminInputCls}
                  value={config.general.shortName}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      general: { ...p.general, shortName: e.target.value },
                    }))
                  }
                />
              </FieldRow>
              <FieldRow label="Default Language">
                <select
                  className={adminSelectCls}
                  value={config.general.defaultLanguage || "en-US"}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      general: {
                        ...p.general,
                        defaultLanguage: e.target.value,
                      },
                    }))
                  }
                >
                  <option value="en-US">English (en-US)</option>
                  <option value="es-ES">Spanish (es-ES)</option>
                  <option value="fr-FR">French (fr-FR)</option>
                  <option value="de-DE">German (de-DE)</option>
                  <option value="ja-JP">Japanese (ja-JP)</option>
                </select>
              </FieldRow>
              <FieldRow label="Site Description" className="md:col-span-2">
                <textarea
                  rows={2}
                  className={adminInputCls}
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
              </FieldRow>
            </div>

            <div className="border-t border-zinc-800 pt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Announcement Creator */}
              <div className="lg:col-span-2 space-y-3 rounded-md border border-zinc-800 bg-zinc-950/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Megaphone size={14} className="text-indigo-400" />
                    <span className="text-xs font-semibold text-zinc-100">
                      Announcement Creator
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        updateAnnouncement({ id: `ann-${Date.now()}` })
                      }
                      title="Generate a new announcement ID so users who dismissed it once will see it again"
                      className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-100"
                    >
                      <RotateCcw size={11} /> Reset Seen State
                    </button>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                      <input
                        type="checkbox"
                        checked={Boolean(ann.enabled)}
                        onChange={(e) =>
                          updateAnnouncement({ enabled: e.target.checked })
                        }
                      />
                      Active
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <FieldRow label="Badge / Title (optional)">
                    <input
                      className={adminInputCls}
                      placeholder="e.g. NEW"
                      value={ann.title || ""}
                      onChange={(e) =>
                        updateAnnouncement({ title: e.target.value })
                      }
                    />
                  </FieldRow>
                  <FieldRow label="Display Style">
                    <select
                      className={adminSelectCls}
                      value={ann.displayStyle || "banner"}
                      onChange={(e) =>
                        updateAnnouncement({ displayStyle: e.target.value })
                      }
                    >
                      <option value="banner">Top Banner</option>
                      <option value="modal">Popup Modal</option>
                    </select>
                  </FieldRow>
                  <FieldRow label="Show Frequency">
                    <select
                      className={adminSelectCls}
                      value={ann.frequency || "every_visit"}
                      onChange={(e) =>
                        updateAnnouncement({ frequency: e.target.value })
                      }
                    >
                      <option value="every_visit">Every Visit</option>
                      <option value="once">One Time Only</option>
                      <option value="every_third">Every 3rd Visit</option>
                    </select>
                  </FieldRow>
                </div>

                <FieldRow label="Announcement Message">
                  <input
                    className={adminInputCls}
                    placeholder="Write your announcement message..."
                    value={ann.text || ""}
                    onChange={(e) =>
                      updateAnnouncement({ text: e.target.value })
                    }
                  />
                </FieldRow>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <FieldRow label="Variant">
                    <select
                      className={adminSelectCls}
                      value={ann.variant || "info"}
                      onChange={(e) =>
                        updateAnnouncement({ variant: e.target.value })
                      }
                    >
                      <option value="info">Info (Indigo)</option>
                      <option value="promo">Promo (Dark)</option>
                      <option value="warning">Warning (Amber)</option>
                      <option value="success">Success (Emerald)</option>
                    </select>
                  </FieldRow>
                  <FieldRow label="CTA Link (optional)">
                    <input
                      className={adminInputCls}
                      placeholder="https://... or /movie"
                      value={ann.link || ""}
                      onChange={(e) =>
                        updateAnnouncement({ link: e.target.value })
                      }
                    />
                  </FieldRow>
                  <FieldRow label="CTA Label">
                    <input
                      className={adminInputCls}
                      placeholder="Learn more"
                      value={ann.linkLabel || ""}
                      onChange={(e) =>
                        updateAnnouncement({ linkLabel: e.target.value })
                      }
                    />
                  </FieldRow>
                </div>
              </div>

              <div className="space-y-2.5 rounded-md border border-rose-500/20 bg-rose-500/5 p-3.5">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-rose-300">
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
                  rows={5}
                  className={adminInputCls}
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

            {/* Full-Width Changelog Dialog Creator */}
            <div className="rounded-2xl border border-border/60 bg-background/50 p-4 sm:p-5 space-y-4">
              {/* Top Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/50">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                    <Sparkles size={15} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-semibold text-foreground">
                      Changelog Dialog Creator
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      Write release notes manually or paste JSON / Markdown generated by ChatGPT.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowChangelogPreview((v) => !v)}
                    className={adminBtnSecondary}
                  >
                    <Eye size={13} />
                    {showChangelogPreview ? "Hide Preview" : "Preview"}
                  </button>
                  <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={changelog.autoOpen !== false}
                      onChange={(e) =>
                        updateChangelog({ autoOpen: e.target.checked })
                      }
                    />
                    Auto-open once
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(changelog.enabled)}
                      onChange={(e) =>
                        updateChangelog({ enabled: e.target.checked })
                      }
                    />
                    Enabled
                  </label>
                </div>
              </div>

              <div className={`grid grid-cols-1 gap-5 ${showChangelogPreview ? "xl:grid-cols-12" : ""}`}>
                {/* Editor Column */}
                <div className={`space-y-4 ${showChangelogPreview ? "xl:col-span-7" : ""}`}>
                  {/* Meta fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <FieldRow label="Version">
                      <input
                        className={`${adminInputCls} font-mono`}
                        placeholder="e.g. 2.6.0"
                        value={changelog.version || ""}
                        onChange={(e) =>
                          updateChangelog({ version: e.target.value })
                        }
                      />
                    </FieldRow>
                    <FieldRow label="Dialog Title">
                      <input
                        className={adminInputCls}
                        placeholder="What's New"
                        value={changelog.title || ""}
                        onChange={(e) =>
                          updateChangelog({ title: e.target.value })
                        }
                      />
                    </FieldRow>
                    <FieldRow label="Badge Label">
                      <input
                        className={adminInputCls}
                        placeholder="Update"
                        value={changelog.badgeLabel || ""}
                        onChange={(e) =>
                          updateChangelog({ badgeLabel: e.target.value })
                        }
                      />
                    </FieldRow>
                    <FieldRow label="Subtitle" className="sm:col-span-2">
                      <input
                        className={adminInputCls}
                        placeholder="Short one-line summary of this release."
                        value={changelog.subtitle || ""}
                        onChange={(e) =>
                          updateChangelog({ subtitle: e.target.value })
                        }
                      />
                    </FieldRow>
                    <FieldRow label="Button Label">
                      <input
                        className={adminInputCls}
                        placeholder="Got it"
                        value={changelog.ctaLabel || ""}
                        onChange={(e) =>
                          updateChangelog({ ctaLabel: e.target.value })
                        }
                      />
                    </FieldRow>
                  </div>

                  {/* Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Entries ({(changelog.entries || []).length})
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyPrompt}
                        className={adminBtnSecondary}
                      >
                        {promptCopied ? (
                          <Check size={12} className="text-emerald-400" />
                        ) : (
                          <Copy size={12} />
                        )}
                        {promptCopied ? "Prompt Copied" : "Copy ChatGPT Prompt"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setImportOpen((v) => !v);
                          setImportError("");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/20 whitespace-nowrap transition-colors"
                      >
                        <FileJson size={13} /> Import JSON / MD
                      </button>
                      <button
                        type="button"
                        onClick={addChangelogEntry}
                        className={adminBtnSecondary}
                      >
                        <Plus size={13} /> Add Entry
                      </button>
                    </div>
                  </div>

                  {/* Importer Panel */}
                  {importOpen && (
                    <div className="rounded-xl border border-primary/25 bg-card p-3.5 space-y-2.5 shadow-[0_8px_24px_-12px_hsl(var(--primary)/0.25)]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] text-muted-foreground">
                          Paste JSON or Markdown output from ChatGPT, or upload a <code className="text-primary">.json</code> / <code className="text-primary">.md</code> file.
                        </p>
                        <label className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-muted/70 px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:bg-accent whitespace-nowrap cursor-pointer transition-colors">
                          <Upload size={11} /> Upload File
                          <input
                            type="file"
                            accept=".json,.md,.markdown,.txt,application/json,text/markdown,text/plain"
                            className="sr-only"
                            onChange={(e) => {
                              handleImportFile(e.target.files?.[0]);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>

                      <textarea
                        rows={7}
                        className={`${adminInputCls} font-mono text-xs`}
                        placeholder={`{\n  "version": "2.6.0",\n  "title": "What's New",\n  "entries": [\n    { "type": "new", "title": "Feature", "description": "..." }\n  ]\n}\n\n— or Markdown:\n## v2.6.0 - What's New\n### New\n- **Feature**: Description\n### Fixed\n- **Bug fix**: Description`}
                        value={importText}
                        onChange={(e) => {
                          setImportText(e.target.value);
                          if (importError) setImportError("");
                        }}
                      />

                      {importError && (
                        <p className="text-[11px] text-rose-400">
                          {importError}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setImportOpen(false);
                            setImportError("");
                          }}
                          className={adminBtnSecondary}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyImport("append")}
                          className={adminBtnSecondary}
                        >
                          Append Entries
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyImport("replace")}
                          className={adminBtnPrimary}
                        >
                          Replace Changelog
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Entry Cards */}
                  <div className="space-y-2.5">
                    {(changelog.entries || []).length === 0 ? (
                      <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                        No entries yet. Click <strong>Add Entry</strong> or <strong>Import JSON / MD</strong> to get started.
                      </div>
                    ) : (
                      (changelog.entries || []).map((entry, idx) => (
                        <div
                          key={entry.id || idx}
                          className="rounded-xl border border-border/60 bg-card/70 p-3 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1 rounded-lg bg-muted/60 p-0.5">
                              {[
                                { id: "new", label: "New", activeCls: "bg-primary/15 text-primary border-primary/25" },
                                { id: "improved", label: "Improved", activeCls: "bg-sky-500/15 text-sky-400 border-sky-500/25" },
                                { id: "fixed", label: "Fixed", activeCls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25" },
                              ].map((t) => {
                                const selected = (entry.type || "new") === t.id;
                                return (
                                  <button
                                    key={t.id}
                                    type="button"
                                    onClick={() =>
                                      updateChangelogEntry(idx, { type: t.id })
                                    }
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                                      selected
                                        ? t.activeCls
                                        : "border-transparent text-muted-foreground hover:text-foreground"
                                    }`}
                                  >
                                    {t.label}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => moveChangelogEntry(idx, -1)}
                                disabled={idx === 0}
                                aria-label="Move entry up"
                                className="p-1.5 rounded-md border border-border/60 text-muted-foreground hover:text-foreground disabled:opacity-30"
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveChangelogEntry(idx, 1)}
                                disabled={idx === (changelog.entries || []).length - 1}
                                aria-label="Move entry down"
                                className="p-1.5 rounded-md border border-border/60 text-muted-foreground hover:text-foreground disabled:opacity-30"
                              >
                                <ArrowDown size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeChangelogEntry(idx)}
                                aria-label="Remove entry"
                                className="p-1.5 rounded-md text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>

                          <input
                            className={adminInputCls}
                            placeholder="Entry title (e.g. Faster Mobile Cards)"
                            value={entry.title || ""}
                            onChange={(e) =>
                              updateChangelogEntry(idx, { title: e.target.value })
                            }
                          />
                          <textarea
                            rows={2}
                            className={adminInputCls}
                            placeholder="Short user-facing description..."
                            value={entry.description || ""}
                            onChange={(e) =>
                              updateChangelogEntry(idx, {
                                description: e.target.value,
                              })
                            }
                          />
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Live Preview Column */}
                {showChangelogPreview && (
                  <div className="xl:col-span-5">
                    <div className="sticky top-20 rounded-2xl border border-border bg-card shadow-[0_18px_48px_-20px_hsl(var(--primary)/0.25)] overflow-hidden">
                      <div className="px-5 py-4 border-b border-border/70 bg-muted/20 space-y-1">
                        <div className="flex items-center gap-2">
                          {changelog.badgeLabel && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/15 text-primary border border-primary/25">
                              {changelog.badgeLabel}
                            </span>
                          )}
                          <span className="text-[11px] font-mono text-muted-foreground">
                            v{changelog.version || "1.0.0"}
                          </span>
                        </div>
                        <h4 className="font-display text-lg font-black tracking-tight text-foreground">
                          {changelog.title || "What's New"}
                        </h4>
                        {changelog.subtitle && (
                          <p className="text-xs text-muted-foreground">
                            {changelog.subtitle}
                          </p>
                        )}
                      </div>

                      <div className="p-4 space-y-2.5 max-h-80 overflow-y-auto">
                        {(changelog.entries || []).length > 0 ? (
                          (changelog.entries || []).map((entry, idx) => {
                            const isFixed = entry.type === "fixed";
                            const isImp = entry.type === "improved";
                            const BadgeIcon = isFixed
                              ? Wrench
                              : isImp
                                ? Zap
                                : Sparkles;
                            const badgeCls = isFixed
                              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/25"
                              : isImp
                                ? "bg-sky-500/15 text-sky-400 border-sky-500/25"
                                : "bg-primary/15 text-primary border-primary/25";
                            return (
                              <div
                                key={entry.id || idx}
                                className="flex items-start gap-2.5 p-3 rounded-xl bg-background/60 border border-border/60"
                              >
                                <span
                                  className={`mt-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider shrink-0 ${badgeCls}`}
                                >
                                  <BadgeIcon size={10} />
                                  {entry.type || "new"}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-foreground">
                                    {entry.title || "Untitled update"}
                                  </p>
                                  {entry.description && (
                                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                                      {entry.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <p className="text-xs text-muted-foreground text-center py-6">
                            Preview entries will appear here.
                          </p>
                        )}
                      </div>

                      <div className="px-4 py-3 border-t border-border/70 bg-muted/15 flex justify-end">
                        <span className="inline-flex h-8 items-center px-4 rounded-full bg-primary text-primary-foreground text-[11px] font-bold uppercase tracking-wider">
                          {changelog.ctaLabel || "Got it"}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-zinc-800 pt-4">
              <p className="text-xs font-medium text-zinc-300 mb-2.5">
                Application Feature Flags
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {Object.entries(config.general.featureFlags || {}).map(
                  ([key, val]) => (
                    <label
                      key={key}
                      className="flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300"
                    >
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
        )}

        {/* APPEARANCE */}
        {subTab === "appearance" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldRow label="Custom Logo URL">
                <input
                  className={adminInputCls}
                  placeholder="https://... (leave blank for default)"
                  value={config.visual.logoUrl}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      visual: { ...p.visual, logoUrl: e.target.value },
                    }))
                  }
                />
              </FieldRow>
              <FieldRow label="Favicon URL">
                <input
                  className={adminInputCls}
                  placeholder="/favicon.ico"
                  value={config.visual.faviconUrl || "/favicon.ico"}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      visual: { ...p.visual, faviconUrl: e.target.value },
                    }))
                  }
                />
              </FieldRow>
              <FieldRow label="Default Site Theme">
                <select
                  className={adminSelectCls}
                  value={config.visual.defaultTheme || "midnight"}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      visual: { ...p.visual, defaultTheme: e.target.value },
                    }))
                  }
                >
                  {Object.entries(SITE_THEMES).map(([id, theme]) => (
                    <option key={id} value={id}>
                      {theme.name} ({theme.type})
                    </option>
                  ))}
                </select>
              </FieldRow>
              <FieldRow label="Default Accent Color">
                <div className="flex gap-2">
                  <input
                    type="color"
                    className="h-9 w-12 rounded border border-zinc-800 bg-zinc-950 cursor-pointer"
                    value={config.visual.accentColor}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        visual: { ...p.visual, accentColor: e.target.value },
                      }))
                    }
                  />
                  <input
                    className={adminInputCls}
                    value={config.visual.accentColor}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        visual: { ...p.visual, accentColor: e.target.value },
                      }))
                    }
                  />
                </div>
              </FieldRow>
              <FieldRow label="Border Radius Preset">
                <select
                  className={adminSelectCls}
                  value={config.visual.borderRadius || "default"}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      visual: { ...p.visual, borderRadius: e.target.value },
                    }))
                  }
                >
                  <option value="sharp">Sharp (0.375rem)</option>
                  <option value="compact">Compact (0.75rem)</option>
                  <option value="default">Default (1.5rem)</option>
                  <option value="soft">Soft (1.75rem)</option>
                </select>
              </FieldRow>
              <FieldRow label="Section Spacing Preset">
                <select
                  className={adminSelectCls}
                  value={config.visual.sectionSpacing || "default"}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      visual: { ...p.visual, sectionSpacing: e.target.value },
                    }))
                  }
                >
                  <option value="compact">Compact</option>
                  <option value="default">Default</option>
                  <option value="spacious">Spacious</option>
                </select>
              </FieldRow>
              <FieldRow label="Footer Tagline" className="md:col-span-2">
                <input
                  className={adminInputCls}
                  value={config.visual.footerTagline}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      visual: { ...p.visual, footerTagline: e.target.value },
                    }))
                  }
                />
              </FieldRow>
            </div>

            <div className="border-t border-zinc-800 pt-4">
              <p className="text-xs font-medium text-zinc-300 mb-2.5">
                Header Navigation Links
              </p>
              <div className="flex flex-wrap gap-3">
                {[
                  ["showNavHome", "Home"],
                  ["showNavMovies", "Movies"],
                  ["showNavSeries", "Series"],
                  ["showNavFavorites", "Favorites"],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300"
                  >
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
          </div>
        )}

        {/* PLAYBACK */}
        {subTab === "playback" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldRow label="Default Movie Source">
                <select
                  className={adminSelectCls}
                  value={config.player.defaultMovieServer}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      player: {
                        ...p.player,
                        defaultMovieServer: e.target.value,
                      },
                    }))
                  }
                >
                  {movieSources.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name} {!s.active ? "(Disabled)" : ""}
                    </option>
                  ))}
                  {movieSources.length === 0 && (
                    <option value={config.player.defaultMovieServer}>
                      {config.player.defaultMovieServer}
                    </option>
                  )}
                </select>
              </FieldRow>

              <FieldRow label="Default TV Source">
                <select
                  className={adminSelectCls}
                  value={config.player.defaultTvServer}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      player: { ...p.player, defaultTvServer: e.target.value },
                    }))
                  }
                >
                  {tvSources.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name} {!s.active ? "(Disabled)" : ""}
                    </option>
                  ))}
                  {tvSources.length === 0 && (
                    <option value={config.player.defaultTvServer}>
                      {config.player.defaultTvServer}
                    </option>
                  )}
                </select>
              </FieldRow>

              <FieldRow label="Preferred Subtitle Language">
                <select
                  className={adminSelectCls}
                  value={config.player.preferredSubtitleLang || "en"}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      player: {
                        ...p.player,
                        preferredSubtitleLang: e.target.value,
                      },
                    }))
                  }
                >
                  <option value="en">English (en)</option>
                  <option value="es">Spanish (es)</option>
                  <option value="fr">French (fr)</option>
                  <option value="ja">Japanese (ja)</option>
                  <option value="off">Off</option>
                </select>
              </FieldRow>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              {[
                ["autoplay", "Autoplay Video"],
                ["autoplayNextEpisode", "Autoplay Next Episode"],
                ["introSkipping", "Enable Intro Skipping (where supported)"],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300"
                >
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
        )}

        {/* SEO */}
        {subTab === "seo" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldRow label="Title Template">
                <input
                  className={adminInputCls}
                  value={config.general.seoTitleTemplate}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      general: {
                        ...p.general,
                        seoTitleTemplate: e.target.value,
                      },
                    }))
                  }
                />
              </FieldRow>
              <FieldRow label="Open Graph Image URL">
                <input
                  className={adminInputCls}
                  value={config.seo?.ogImageUrl || "/og-banner.jpg"}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      seo: { ...p.seo, ogImageUrl: e.target.value },
                    }))
                  }
                />
              </FieldRow>
              <FieldRow label="Meta Keywords (comma-separated)" className="md:col-span-2">
                <input
                  className={adminInputCls}
                  value={config.seo?.keywords || ""}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      seo: { ...p.seo, keywords: e.target.value },
                    }))
                  }
                />
              </FieldRow>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={config.seo?.robotsIndex !== false}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      seo: { ...p.seo, robotsIndex: e.target.checked },
                    }))
                  }
                />
                Allow Search Indexing (robots: index)
              </label>
              <label className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={config.seo?.robotsFollow !== false}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      seo: { ...p.seo, robotsFollow: e.target.checked },
                    }))
                  }
                />
                Allow Link Following (robots: follow)
              </label>
            </div>
          </div>
        )}

        {/* PERFORMANCE */}
        {subTab === "performance" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldRow
              label="Site Config Cache TTL (seconds)"
              hint="60 – 86400"
            >
              <input
                type="number"
                min={60}
                max={86400}
                className={adminInputCls}
                value={config.performance?.configCacheTtl ?? 3600}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    performance: {
                      ...p.performance,
                      configCacheTtl: Number(e.target.value) || 3600,
                    },
                  }))
                }
              />
            </FieldRow>
            <FieldRow
              label="TMDB Revalidation TTL (seconds)"
              hint="60 – 86400"
            >
              <input
                type="number"
                min={60}
                max={86400}
                className={adminInputCls}
                value={config.performance?.tmdbRevalidateSeconds ?? 3600}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    performance: {
                      ...p.performance,
                      tmdbRevalidateSeconds: Number(e.target.value) || 3600,
                    },
                  }))
                }
              />
            </FieldRow>
            <div className="md:col-span-2">
              <label className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/60 px-3 py-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={config.performance?.enableImageLazyLoading !== false}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      performance: {
                        ...p.performance,
                        enableImageLazyLoading: e.target.checked,
                      },
                    }))
                  }
                />
                Enable lazy loading for offscreen poster/backdrop images
              </label>
            </div>
          </div>
        )}

        {/* INTEGRATIONS */}
        {subTab === "integrations" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-md border border-zinc-800 bg-zinc-950/60 p-3.5 flex items-center justify-between">
              <div>
                <p className="font-medium text-zinc-200">Neon PostgreSQL</p>
                <p className="text-zinc-500 mt-0.5">
                  Primary database for config, sources & logs
                </p>
              </div>
              <StatusBadge status={overview?.dbConnected ? "success" : "danger"}>
                {overview?.dbConnected ? "Connected" : "Disconnected"}
              </StatusBadge>
            </div>
            <div className="rounded-md border border-zinc-800 bg-zinc-950/60 p-3.5 flex items-center justify-between">
              <div>
                <p className="font-medium text-zinc-200">TMDB API</p>
                <p className="text-zinc-500 mt-0.5">
                  Server-side metadata & search integration
                </p>
              </div>
              <StatusBadge
                status={overview?.tmdbConfigured ? "success" : "danger"}
              >
                {overview?.tmdbConfigured ? "Configured" : "Missing Key"}
              </StatusBadge>
            </div>
            <div className="rounded-md border border-zinc-800 bg-zinc-950/60 p-3.5 flex items-center justify-between">
              <div>
                <p className="font-medium text-zinc-200">Vercel Blob Storage</p>
                <p className="text-zinc-500 mt-0.5">
                  Media Library asset uploads
                </p>
              </div>
              <StatusBadge
                status={overview?.blobConfigured ? "success" : "warning"}
              >
                {overview?.blobConfigured ? "Configured" : "Not Set"}
              </StatusBadge>
            </div>
            <div className="rounded-md border border-zinc-800 bg-zinc-950/60 p-3.5 flex items-center justify-between">
              <div>
                <p className="font-medium text-zinc-200">Admin Session Auth</p>
                <p className="text-zinc-500 mt-0.5">
                  HttpOnly signed cookie verification
                </p>
              </div>
              <StatusBadge
                status={overview?.adminConfigured ? "success" : "danger"}
              >
                {overview?.adminConfigured ? "Enforced" : "Unconfigured"}
              </StatusBadge>
            </div>
          </div>
        )}

        {/* SECURITY */}
        {subTab === "security" && (
          <div className="max-w-lg space-y-5">
            <div className="flex items-center justify-between rounded-md border border-zinc-800 bg-zinc-950/60 p-3.5 text-xs">
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={16} className="text-indigo-400 shrink-0" />
                <div>
                  <p className="font-medium text-zinc-200">
                    Password Source:{" "}
                    {customPwActive
                      ? "Custom Database / KV Hash"
                      : "Environment Variable (ADMIN_PASSWORD)"}
                  </p>
                  <p className="text-zinc-500 mt-0.5">
                    Stored as a salted PBKDF2-SHA256 hash. Never exposed to the
                    client.
                  </p>
                </div>
              </div>
              <StatusBadge status={customPwActive ? "info" : "neutral"}>
                {customPwActive ? "Custom" : "Env Default"}
              </StatusBadge>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-3.5">
              <FieldRow label="Current Password">
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current admin password"
                  className={adminInputCls}
                />
              </FieldRow>

              <FieldRow label="New Password" hint="Minimum 8 characters">
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new admin password"
                  className={adminInputCls}
                />
              </FieldRow>

              <FieldRow label="Confirm New Password">
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new admin password"
                  className={adminInputCls}
                />
              </FieldRow>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className={adminBtnPrimary}
                >
                  {savingPassword ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <KeyRound size={13} />
                  )}
                  Update Admin Password
                </button>

                {customPwActive && (
                  <button
                    type="button"
                    disabled={savingPassword}
                    onClick={handleResetToEnv}
                    className={adminBtnSecondary}
                  >
                    <RotateCcw size={13} />
                    Reset to Env Password
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
