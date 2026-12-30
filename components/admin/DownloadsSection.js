"use client";

import React from "react";
import {
  Download,
  ExternalLink,
  Film,
  Tv,
  Save,
  Loader2,
  RotateCcw,
  AlertCircle,
} from "lucide-react";
import {
  SectionCard,
  StatusBadge,
  FieldRow,
  adminInputCls,
  adminBtnPrimary,
  adminBtnSecondary,
} from "./ui";
import {
  DEFAULT_SITE_CONFIG,
  buildDownloadUrl,
  isSafeHttpUrl,
} from "@/lib/config-schema";

export default function DownloadsSection({
  config,
  setConfig,
  onSave,
  onNotify,
  isPending,
}) {
  const downloads = {
    ...DEFAULT_SITE_CONFIG.downloads,
    ...(config?.downloads || {}),
  };

  const updateDownloads = (patch) => {
    setConfig((prev) => ({
      ...prev,
      downloads: {
        ...DEFAULT_SITE_CONFIG.downloads,
        ...(prev.downloads || {}),
        ...patch,
      },
    }));
  };

  const handleReset = () => {
    updateDownloads({ ...DEFAULT_SITE_CONFIG.downloads });
    if (onNotify) onNotify("Reset download settings to defaults (save to apply).");
  };

  const movieUrlValid = isSafeHttpUrl(downloads.movieUrlTemplate);
  const tvUrlValid = isSafeHttpUrl(downloads.tvUrlTemplate);

  const previewMovieUrl = movieUrlValid
    ? buildDownloadUrl(downloads.movieUrlTemplate, { id: 550 })
    : "";
  const previewTvUrl = tvUrlValid
    ? buildDownloadUrl(downloads.tvUrlTemplate, {
        id: 1399,
        season: 1,
        episode: 1,
      })
    : "";

  return (
    <div className="space-y-4">
      <SectionCard
        title="Download Management"
        description="Enable or disable downloads globally or per media type, customize download URL templates, and configure modal behavior."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className={adminBtnSecondary}
            >
              <RotateCcw size={13} /> Reset Defaults
            </button>
            <button
              type="button"
              onClick={() => onSave(config, "Updated download management settings")}
              disabled={isPending || !movieUrlValid || !tvUrlValid}
              className={adminBtnPrimary}
            >
              {isPending ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              Save Downloads
            </button>
          </div>
        }
      >
        <div className="space-y-5">
          {/* Status Summary Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="flex items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={downloads.enabled !== false}
                onChange={(e) => updateDownloads({ enabled: e.target.checked })}
              />
              <div>
                <p className="text-xs font-semibold text-zinc-100">
                  Enable Downloads
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Master switch for the entire site
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 cursor-pointer ${
                downloads.enabled === false ? "opacity-50" : ""
              }`}
            >
              <input
                type="checkbox"
                className="mt-0.5"
                disabled={downloads.enabled === false}
                checked={downloads.movieEnabled !== false}
                onChange={(e) =>
                  updateDownloads({ movieEnabled: e.target.checked })
                }
              />
              <div>
                <p className="text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5">
                  <Film size={12} className="text-indigo-400" /> Movie Downloads
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Show button on movie pages
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 cursor-pointer ${
                downloads.enabled === false ? "opacity-50" : ""
              }`}
            >
              <input
                type="checkbox"
                className="mt-0.5"
                disabled={downloads.enabled === false}
                checked={downloads.tvEnabled !== false}
                onChange={(e) =>
                  updateDownloads({ tvEnabled: e.target.checked })
                }
              />
              <div>
                <p className="text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5">
                  <Tv size={12} className="text-indigo-400" /> TV Downloads
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Show button on episode pages
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={Boolean(downloads.openInNewTab)}
                onChange={(e) =>
                  updateDownloads({ openInNewTab: e.target.checked })
                }
              />
              <div>
                <p className="text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5">
                  <ExternalLink size={12} className="text-zinc-400" /> Open in New Tab
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Skip in-page modal iframe
                </p>
              </div>
            </label>
          </div>

          {/* Live Status Banner */}
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-zinc-800/80 bg-zinc-900/40 px-3 py-2 text-xs">
            <Download size={13} className="text-zinc-400" />
            <span className="text-zinc-400">Current status:</span>
            <StatusBadge status={downloads.enabled ? "success" : "danger"}>
              {downloads.enabled ? "Downloads Enabled" : "Downloads Disabled"}
            </StatusBadge>
            {downloads.enabled && (
              <>
                <StatusBadge status={downloads.movieEnabled ? "info" : "neutral"}>
                  Movies: {downloads.movieEnabled ? "On" : "Off"}
                </StatusBadge>
                <StatusBadge status={downloads.tvEnabled ? "info" : "neutral"}>
                  TV: {downloads.tvEnabled ? "On" : "Off"}
                </StatusBadge>
                <StatusBadge status="neutral">
                  Mode: {downloads.openInNewTab ? "New Tab" : "Modal Iframe"}
                </StatusBadge>
              </>
            )}
          </div>

          {/* URL Templates */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4 space-y-3">
              <FieldRow
                label="Movie Download URL Template"
                hint="Placeholder: {id}"
              >
                <input
                  value={downloads.movieUrlTemplate}
                  onChange={(e) =>
                    updateDownloads({ movieUrlTemplate: e.target.value })
                  }
                  placeholder="https://vidvault.to/movie/{id}"
                  className={`${adminInputCls} font-mono text-xs`}
                />
              </FieldRow>

              {!movieUrlValid ? (
                <p className="text-[11px] text-rose-400 flex items-center gap-1">
                  <AlertCircle size={12} /> URL must start with https:// or http://
                </p>
              ) : (
                <div className="rounded-md border border-zinc-800 bg-zinc-900/60 p-2.5">
                  <div className="flex items-center justify-between text-[10px] text-zinc-500 mb-1">
                    <span>Preview (Fight Club #550)</span>
                    <a
                      href={previewMovieUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-400 hover:underline"
                    >
                      Test <ExternalLink size={10} />
                    </a>
                  </div>
                  <p className="font-mono text-[11px] text-zinc-300 break-all">
                    {previewMovieUrl}
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4 space-y-3">
              <FieldRow
                label="TV Episode Download URL Template"
                hint="{id}, {season}, {episode}"
              >
                <input
                  value={downloads.tvUrlTemplate}
                  onChange={(e) =>
                    updateDownloads({ tvUrlTemplate: e.target.value })
                  }
                  placeholder="https://vidvault.to/tv/{id}/{season}/{episode}"
                  className={`${adminInputCls} font-mono text-xs`}
                />
              </FieldRow>

              {!tvUrlValid ? (
                <p className="text-[11px] text-rose-400 flex items-center gap-1">
                  <AlertCircle size={12} /> URL must start with https:// or http://
                </p>
              ) : (
                <div className="rounded-md border border-zinc-800 bg-zinc-900/60 p-2.5">
                  <div className="flex items-center justify-between text-[10px] text-zinc-500 mb-1">
                    <span>Preview (Game of Thrones #1399 S1E1)</span>
                    <a
                      href={previewTvUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-400 hover:underline"
                    >
                      Test <ExternalLink size={10} />
                    </a>
                  </div>
                  <p className="font-mono text-[11px] text-zinc-300 break-all">
                    {previewTvUrl}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Modal Customization */}
          <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4 space-y-3">
            <h3 className="text-xs font-semibold text-zinc-200">
              Download Dialog Presentation
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldRow label="Provider Name" hint="Shown in subtitle">
                <input
                  value={downloads.providerName}
                  onChange={(e) =>
                    updateDownloads({ providerName: e.target.value })
                  }
                  placeholder="VidVault"
                  className={adminInputCls}
                />
              </FieldRow>

              <FieldRow label="Dialog Title">
                <input
                  value={downloads.modalTitle}
                  onChange={(e) =>
                    updateDownloads({ modalTitle: e.target.value })
                  }
                  placeholder="Download Options"
                  className={adminInputCls}
                />
              </FieldRow>

              <FieldRow
                label="Optional Notice / Subtitle"
                hint="Leave blank for default"
                className="sm:col-span-2"
              >
                <input
                  value={downloads.modalNotice}
                  onChange={(e) =>
                    updateDownloads({ modalNotice: e.target.value })
                  }
                  placeholder="e.g. Use an adblocker for the smoothest download experience."
                  className={adminInputCls}
                />
              </FieldRow>
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
