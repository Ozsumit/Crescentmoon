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
  Monitor,
  Smartphone,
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

const APP_PLATFORMS = [
  {
    key: "mac",
    title: "macOS",
    subtitle: "Apple Silicon / Intel desktop app",
    placeholder: "https://.../Cmoon.dmg",
    icon: Monitor,
  },
  {
    key: "windows",
    title: "Windows",
    subtitle: "Windows 10 / 11 desktop installer",
    placeholder: "https://.../Cmoon-Setup.exe",
    icon: Monitor,
  },
  {
    key: "android",
    title: "Android",
    subtitle: "Mobile APK or Play Store link",
    placeholder: "https://.../cmoon-release.apk",
    icon: Smartphone,
  },
  {
    key: "ios",
    title: "iOS",
    subtitle: "App Store, TestFlight, or IPA link",
    placeholder: "https://apps.apple.com/...",
    icon: Smartphone,
  },
];

export default function DownloadsSection({
  config,
  setConfig,
  onSave,
  onNotify,
  isPending,
}) {
  const defaultApps = DEFAULT_SITE_CONFIG.downloads.apps;
  const downloads = {
    ...DEFAULT_SITE_CONFIG.downloads,
    ...(config?.downloads || {}),
  };
  const apps = Object.fromEntries(
    Object.entries(defaultApps).map(([k, def]) => [
      k,
      { ...def, ...(config?.downloads?.apps?.[k] || {}) },
    ]),
  );

  const updateDownloads = (patch) => {
    setConfig((prev) => ({
      ...prev,
      downloads: {
        ...DEFAULT_SITE_CONFIG.downloads,
        ...(prev.downloads || {}),
        apps: {
          ...defaultApps,
          ...(prev.downloads?.apps || {}),
        },
        ...patch,
      },
    }));
  };

  const updateApp = (platformKey, patch) => {
    setConfig((prev) => {
      const prevApps = prev.downloads?.apps || {};
      return {
        ...prev,
        downloads: {
          ...DEFAULT_SITE_CONFIG.downloads,
          ...(prev.downloads || {}),
          apps: {
            ...defaultApps,
            ...prevApps,
            [platformKey]: {
              ...defaultApps[platformKey],
              ...(prevApps[platformKey] || {}),
              ...patch,
            },
          },
        },
      };
    });
  };

  const handleReset = () => {
    updateDownloads({
      ...DEFAULT_SITE_CONFIG.downloads,
      apps: { ...defaultApps },
    });
    if (onNotify) onNotify("Reset download settings to defaults (save to apply).");
  };

  const movieUrlValid = isSafeHttpUrl(downloads.movieUrlTemplate);
  const tvUrlValid = isSafeHttpUrl(downloads.tvUrlTemplate);
  const appsValid = APP_PLATFORMS.every(({ key }) => {
    const u = String(apps[key]?.url || "").trim();
    return u === "" || isSafeHttpUrl(u);
  });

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
              disabled={isPending || !movieUrlValid || !tvUrlValid || !appsValid}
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

      {/* Native App Downloads (macOS, Windows, Android, iOS) */}
      <SectionCard
        title="App Downloads (Mobile, Windows & macOS)"
        description="Manage official app download buttons shown in the site footer. Toggle each platform on/off and set its installer or store URL."
        actions={
          <button
            type="button"
            onClick={() =>
              onSave(config, "Updated app download links (macOS/Windows/Mobile)")
            }
            disabled={isPending || !movieUrlValid || !tvUrlValid || !appsValid}
            className={adminBtnPrimary}
          >
            {isPending ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Save size={13} />
            )}
            Save Apps
          </button>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {APP_PLATFORMS.map(({ key, title, subtitle, placeholder, icon: Icon }) => {
            const entry = apps[key] || defaultApps[key];
            const urlTrimmed = String(entry.url || "").trim();
            const isValid = urlTrimmed === "" || isSafeHttpUrl(urlTrimmed);
            const isActive = Boolean(entry.enabled) && Boolean(urlTrimmed) && isValid;

            return (
              <div
                key={key}
                className={`rounded-lg border p-4 space-y-3 transition-colors ${
                  isActive
                    ? "border-zinc-700 bg-zinc-950/80"
                    : "border-zinc-800 bg-zinc-950/40"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-md border border-zinc-800 bg-zinc-900 flex items-center justify-center text-zinc-200 shrink-0">
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs font-semibold text-zinc-100">
                          {title}
                        </h3>
                        <StatusBadge status={isActive ? "success" : "neutral"}>
                          {isActive
                            ? "Visible"
                            : entry.enabled
                              ? "Needs URL"
                              : "Hidden"}
                        </StatusBadge>
                      </div>
                      <p className="text-[11px] text-zinc-500">{subtitle}</p>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs text-zinc-300 shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(entry.enabled)}
                      onChange={(e) =>
                        updateApp(key, { enabled: e.target.checked })
                      }
                    />
                    Enabled
                  </label>
                </div>

                <FieldRow label="Download / Store URL">
                  <input
                    value={entry.url || ""}
                    onChange={(e) => updateApp(key, { url: e.target.value })}
                    placeholder={placeholder}
                    className={`${adminInputCls} font-mono text-xs`}
                  />
                </FieldRow>

                {!isValid && (
                  <p className="text-[11px] text-rose-400 flex items-center gap-1">
                    <AlertCircle size={12} /> URL must start with https:// or http://
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <FieldRow label="Button Label">
                    <input
                      value={entry.label || ""}
                      onChange={(e) => updateApp(key, { label: e.target.value })}
                      placeholder={title}
                      className={adminInputCls}
                    />
                  </FieldRow>
                  <FieldRow label="Format / Subtitle">
                    <input
                      value={entry.format || ""}
                      onChange={(e) => updateApp(key, { format: e.target.value })}
                      placeholder={defaultApps[key].format}
                      className={adminInputCls}
                    />
                  </FieldRow>
                  <FieldRow label="Version (optional)">
                    <input
                      value={entry.version || ""}
                      onChange={(e) => updateApp(key, { version: e.target.value })}
                      placeholder="v2.0.0"
                      className={adminInputCls}
                    />
                  </FieldRow>
                </div>

                {urlTrimmed && isValid && (
                  <div className="flex justify-end pt-1">
                    <a
                      href={urlTrimmed}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:underline"
                    >
                      Test download link <ExternalLink size={10} />
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}
