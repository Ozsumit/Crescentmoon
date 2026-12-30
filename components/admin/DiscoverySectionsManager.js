"use client";

import React, { useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Save,
  Loader2,
  RotateCcw,
  Sparkles,
  Tv,
  Globe,
  Clock,
  Flame,
  Wand2,
} from "lucide-react";
import {
  SectionCard,
  FieldRow,
  adminInputCls,
  adminSelectCls,
  adminBtnPrimary,
  adminBtnSecondary,
} from "./ui";
import { DEFAULT_DISCOVERY_CONFIG } from "@/lib/config-schema";
import { populateDiscoveryArtworkAdmin } from "@/app/abmin/action";

const TABS = [
  { id: "moods", label: "Moods", icon: Sparkles },
  { id: "services", label: "Services", icon: Tv },
  { id: "world", label: "Around the World", icon: Globe },
  { id: "timeMachine", label: "Time Machine", icon: Clock },
  { id: "justPremiered", label: "Just Premiered", icon: Flame },
];

const MOOD_ICON_OPTIONS = [
  "Brain",
  "Heart",
  "Zap",
  "Mountain",
  "BookOpen",
  "Fingerprint",
  "Smile",
  "Sparkles",
  "Timer",
  "Camera",
  "Flame",
  "Film",
  "Tv",
  "Compass",
  "Globe",
  "Clock",
  "Star",
];

function previewImageSrc(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("/")) return `https://image.tmdb.org/t/p/w300${s}`;
  return "";
}

export default function DiscoverySectionsManager({
  config,
  setConfig,
  onSave,
  onNotify = null,
  isPending,
}) {
  const [activeTab, setActiveTab] = useState("moods");
  const [populating, setPopulating] = useState(false);

  const discovery = config?.homepage?.discovery || DEFAULT_DISCOVERY_CONFIG;
  const section = discovery[activeTab] || DEFAULT_DISCOVERY_CONFIG[activeTab];
  const items = section.items || [];

  const handleAutoPopulate = async (targetKey) => {
    setPopulating(true);
    try {
      const res = await populateDiscoveryArtworkAdmin(discovery, targetKey);
      if (res.success && res.discovery) {
        setConfig((prev) => ({
          ...prev,
          homepage: {
            ...prev.homepage,
            discovery: res.discovery,
          },
        }));
        if (onNotify) {
          onNotify(
            `Populated ${res.filledCount} card image(s) from TMDB. Click "Save Changes" to publish.`,
            "success",
          );
        }
      } else if (onNotify) {
        onNotify(res.error || "Could not populate images from TMDB.", "error");
      }
    } finally {
      setPopulating(false);
    }
  };

  const updateSection = (patch) => {
    setConfig((prev) => ({
      ...prev,
      homepage: {
        ...prev.homepage,
        discovery: {
          ...DEFAULT_DISCOVERY_CONFIG,
          ...(prev.homepage?.discovery || {}),
          [activeTab]: {
            ...DEFAULT_DISCOVERY_CONFIG[activeTab],
            ...(prev.homepage?.discovery?.[activeTab] || {}),
            ...patch,
          },
        },
      },
    }));
  };

  const updateItem = (index, patch) => {
    const next = [...items];
    next[index] = { ...next[index], ...patch };
    updateSection({ items: next });
  };

  const moveItem = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= items.length || fromIndex === toIndex) return;
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    updateSection({ items: next });
  };

  const removeItem = (index) => {
    updateSection({ items: items.filter((_, i) => i !== index) });
  };

  const addItem = () => {
    const stamp = Date.now();
    let newItem;
    if (activeTab === "moods") {
      newItem = {
        id: `mood-${stamp}`,
        title: "New Mood",
        subtitle: "Short description",
        icon: "Sparkles",
        imageUrl: "",
        mediaType: "movie",
        genres: "",
        maxRuntime: 0,
        visible: true,
      };
    } else if (activeTab === "services") {
      newItem = {
        id: `svc-${stamp}`,
        name: "New Service",
        providerId: "",
        imageUrl: "",
        visible: true,
      };
    } else if (activeTab === "world") {
      newItem = {
        id: `lang-${stamp}`,
        name: "New Language",
        language: "en",
        imageUrl: "",
        visible: true,
      };
    } else {
      newItem = {
        id: `dec-${stamp}`,
        label: "2020s",
        startDate: "2020-01-01",
        endDate: "2029-12-31",
        imageUrl: "",
        visible: true,
      };
    }
    updateSection({ items: [...items, newItem] });
  };

  const resetCurrentTab = () => {
    updateSection(DEFAULT_DISCOVERY_CONFIG[activeTab]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? "border-indigo-500/60 bg-indigo-500/10 text-zinc-100"
                    : "border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-100"
                }`}
              >
                <Icon size={13} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetCurrentTab}
            className={adminBtnSecondary}
          >
            <RotateCcw size={13} /> Reset Tab
          </button>
          <button
            type="button"
            onClick={() => onSave(config, `Updated ${activeTab} discovery section`)}
            disabled={isPending}
            className={adminBtnPrimary}
          >
            {isPending ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Save size={13} />
            )}
            Save Changes
          </button>
        </div>
      </div>

      {/* Section Heading Settings */}
      <SectionCard
        title="Section Header"
        description="Customize the eyebrow label, main heading, and subtitle shown above this section. Visibility and order are controlled in Homepage Builder."
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <FieldRow label="Eyebrow" hint="Optional">
            <input
              className={adminInputCls}
              value={section.eyebrow || ""}
              placeholder="Beyond the Charts"
              onChange={(e) => updateSection({ eyebrow: e.target.value })}
            />
          </FieldRow>
          <FieldRow label="Title">
            <input
              className={adminInputCls}
              value={section.title || ""}
              onChange={(e) => updateSection({ title: e.target.value })}
            />
          </FieldRow>
          <FieldRow label="Subtitle">
            <input
              className={adminInputCls}
              value={section.subtitle || ""}
              onChange={(e) => updateSection({ subtitle: e.target.value })}
            />
          </FieldRow>
        </div>

        {activeTab === "justPremiered" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-zinc-800/80">
            <FieldRow label="Lookback Window (days)" hint="7–365">
              <input
                type="number"
                min={7}
                max={365}
                className={adminInputCls}
                value={section.daysBack || 90}
                onChange={(e) =>
                  updateSection({ daysBack: Number(e.target.value) || 90 })
                }
              />
            </FieldRow>
            <FieldRow label="Max Titles Shown" hint="4–30">
              <input
                type="number"
                min={4}
                max={30}
                className={adminInputCls}
                value={section.itemLimit || 14}
                onChange={(e) =>
                  updateSection({ itemLimit: Number(e.target.value) || 14 })
                }
              />
            </FieldRow>
          </div>
        )}
      </SectionCard>

      {/* Cards Editor */}
      {activeTab !== "justPremiered" && (
        <SectionCard
          title="Cards"
          description="Leave the Image URL blank to automatically fetch matching artwork from TMDB. You can paste a full https:// URL or a TMDB path like /abc123.jpg."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleAutoPopulate(activeTab)}
                disabled={populating || isPending}
                className={adminBtnSecondary}
              >
                {populating ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Wand2 size={13} />
                )}
                Auto-fill from TMDB
              </button>
              <button
                type="button"
                onClick={() => handleAutoPopulate("all")}
                disabled={populating || isPending}
                className={adminBtnSecondary}
              >
                Fill All Sections
              </button>
              <button
                type="button"
                onClick={addItem}
                className={adminBtnSecondary}
              >
                <Plus size={13} /> Add Card
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            {items.map((item, idx) => {
              const thumb = previewImageSrc(item.imageUrl);
              return (
                <div
                  key={item.id}
                  className={`rounded-md border p-3 transition-colors ${
                    item.visible !== false
                      ? "border-zinc-800 bg-zinc-950/60"
                      : "border-zinc-800/50 bg-zinc-950/30 opacity-60"
                  }`}
                >
                  <div className="flex flex-col xl:flex-row gap-3">
                    {/* Thumbnail & Reorder */}
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="h-12 w-20 rounded border border-zinc-800 bg-zinc-900 overflow-hidden flex items-center justify-center text-[10px] text-zinc-500">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          "Auto TMDB"
                        )}
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => moveItem(idx, idx - 1)}
                          disabled={idx === 0}
                          className="p-1 rounded border border-zinc-800 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                          aria-label="Move up"
                        >
                          <ArrowUp size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, idx + 1)}
                          disabled={idx === items.length - 1}
                          className="p-1 rounded border border-zinc-800 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                          aria-label="Move down"
                        >
                          <ArrowDown size={11} />
                        </button>
                      </div>
                    </div>

                    {/* Editable Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 flex-1">
                      {activeTab === "moods" && (
                        <>
                          <input
                            className={adminInputCls}
                            placeholder="Title"
                            value={item.title || ""}
                            onChange={(e) =>
                              updateItem(idx, { title: e.target.value })
                            }
                          />
                          <input
                            className={adminInputCls}
                            placeholder="Subtitle"
                            value={item.subtitle || ""}
                            onChange={(e) =>
                              updateItem(idx, { subtitle: e.target.value })
                            }
                          />
                          <select
                            className={adminSelectCls}
                            value={item.icon || "Sparkles"}
                            onChange={(e) =>
                              updateItem(idx, { icon: e.target.value })
                            }
                          >
                            {MOOD_ICON_OPTIONS.map((ic) => (
                              <option key={ic} value={ic}>
                                Icon: {ic}
                              </option>
                            ))}
                          </select>
                          <select
                            className={adminSelectCls}
                            value={item.mediaType || "movie"}
                            onChange={(e) =>
                              updateItem(idx, { mediaType: e.target.value })
                            }
                          >
                            <option value="movie">Movies</option>
                            <option value="tv">TV Shows</option>
                          </select>
                          <input
                            className={`${adminInputCls} font-mono`}
                            placeholder="TMDB Genre IDs (e.g. 878,53)"
                            value={item.genres || ""}
                            onChange={(e) =>
                              updateItem(idx, { genres: e.target.value })
                            }
                          />
                          <input
                            type="number"
                            min={0}
                            max={300}
                            className={adminInputCls}
                            placeholder="Max runtime (0 = any)"
                            value={item.maxRuntime || 0}
                            onChange={(e) =>
                              updateItem(idx, {
                                maxRuntime: Number(e.target.value) || 0,
                              })
                            }
                          />
                          <input
                            className={`${adminInputCls} sm:col-span-2`}
                            placeholder="Custom image URL or /tmdb-path.jpg (blank = auto)"
                            value={item.imageUrl || ""}
                            onChange={(e) =>
                              updateItem(idx, { imageUrl: e.target.value })
                            }
                          />
                        </>
                      )}

                      {activeTab === "services" && (
                        <>
                          <input
                            className={adminInputCls}
                            placeholder="Service Name"
                            value={item.name || ""}
                            onChange={(e) =>
                              updateItem(idx, { name: e.target.value })
                            }
                          />
                          <input
                            className={`${adminInputCls} font-mono`}
                            placeholder="TMDB Provider ID (e.g. 8)"
                            value={item.providerId || ""}
                            onChange={(e) =>
                              updateItem(idx, { providerId: e.target.value })
                            }
                          />
                          <input
                            className={`${adminInputCls} sm:col-span-2`}
                            placeholder="Custom image URL or /tmdb-path.jpg (blank = auto)"
                            value={item.imageUrl || ""}
                            onChange={(e) =>
                              updateItem(idx, { imageUrl: e.target.value })
                            }
                          />
                        </>
                      )}

                      {activeTab === "world" && (
                        <>
                          <input
                            className={adminInputCls}
                            placeholder="Display Name"
                            value={item.name || ""}
                            onChange={(e) =>
                              updateItem(idx, { name: e.target.value })
                            }
                          />
                          <input
                            className={`${adminInputCls} font-mono`}
                            placeholder="ISO Language (e.g. ko, ja)"
                            value={item.language || ""}
                            onChange={(e) =>
                              updateItem(idx, { language: e.target.value })
                            }
                          />
                          <input
                            className={`${adminInputCls} sm:col-span-2`}
                            placeholder="Custom image URL or /tmdb-path.jpg (blank = auto)"
                            value={item.imageUrl || ""}
                            onChange={(e) =>
                              updateItem(idx, { imageUrl: e.target.value })
                            }
                          />
                        </>
                      )}

                      {activeTab === "timeMachine" && (
                        <>
                          <input
                            className={adminInputCls}
                            placeholder="Decade Label (e.g. 1990s)"
                            value={item.label || ""}
                            onChange={(e) =>
                              updateItem(idx, { label: e.target.value })
                            }
                          />
                          <input
                            className={`${adminInputCls} font-mono`}
                            placeholder="Start YYYY-MM-DD"
                            value={item.startDate || ""}
                            onChange={(e) =>
                              updateItem(idx, { startDate: e.target.value })
                            }
                          />
                          <input
                            className={`${adminInputCls} font-mono`}
                            placeholder="End YYYY-MM-DD"
                            value={item.endDate || ""}
                            onChange={(e) =>
                              updateItem(idx, { endDate: e.target.value })
                            }
                          />
                          <input
                            className={adminInputCls}
                            placeholder="Custom image URL or /path.jpg"
                            value={item.imageUrl || ""}
                            onChange={(e) =>
                              updateItem(idx, { imageUrl: e.target.value })
                            }
                          />
                        </>
                      )}
                    </div>

                    {/* Visibility & Delete */}
                    <div className="flex xl:flex-col items-center justify-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(idx, { visible: item.visible === false })
                        }
                        className={`p-1.5 rounded border ${
                          item.visible !== false
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            : "border-zinc-800 bg-zinc-900 text-zinc-500"
                        }`}
                        aria-label="Toggle card visibility"
                      >
                        {item.visible !== false ? (
                          <Eye size={13} />
                        ) : (
                          <EyeOff size={13} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="p-1.5 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
                        aria-label="Delete card"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
