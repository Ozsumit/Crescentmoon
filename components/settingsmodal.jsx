"use client";

import React, { useEffect, useState } from "react";
import useSettingsStore from "@/components/settings-store";
import { SITE_THEMES } from "@/lib/themes";
import {
  CARD_STYLE_OPTIONS,
  GRID_DENSITY_OPTIONS,
  DESIGN_PRESET_SETS,
} from "@/lib/design-presets";
import {
  Palette,
  Server,
  MousePointer2,
  AlertTriangle,
  RotateCcw,
  Check,
  Monitor,
  Tv,
  MessageSquare,
  Loader2,
  X,
  Sliders,
  RefreshCw,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { SquashSwitch } from "@/components/ui/toggle-squash";
import { HoldToConfirmButton } from "@/components/ui/hold-to-confirm";
import { OriginModal } from "@/components/ui/origin-modal";
import { useTabGlide, TabGlideIndicator } from "@/components/ui/tab-pill-glide";

const SettingsModal = ({ isOpen, onClose, origin = null }) => {
  const settings = useSettingsStore();
  const [mounted, setMounted] = useState(false);
  const [showSavedToast, setShowSavedToast] = useState(false);
  const [activeTab, setActiveTab] = useState("theming");

  // Dynamic server sources state
  const [movieServers, setMovieServers] = useState([]);
  const [tvServers, setTvServers] = useState([]);
  const [loadingServers, setLoadingServers] = useState(true);
  const [syncingDb, setSyncingDb] = useState(false);

  useEffect(() => {
    setMounted(true);

    if (!isOpen) return;

    const loadCachedOrSync = async () => {
      try {
        const result = await settings.syncWithDatabase(false);
        setMovieServers(result.movieSources || []);
        setTvServers(result.tvSources || []);
      } catch (error) {
        console.error("Failed to load dynamic video sources:", error);
      } finally {
        setLoadingServers(false);
      }
    };

    loadCachedOrSync();
  }, [isOpen]);

  const handleManualSync = async () => {
    setSyncingDb(true);
    try {
      const result = await settings.syncWithDatabase(true);
      setMovieServers(result.movieSources || []);
      setTvServers(result.tvSources || []);
      triggerToast();
    } catch (error) {
      console.error("Manual DB sync failed:", error);
    } finally {
      setSyncingDb(false);
    }
  };

  const {
    containerRef: settingsTabsRef,
    registerTab: registerSettingsTab,
    indicator: settingsTabIndicator,
  } = useTabGlide(activeTab, [isOpen]);

  if (!mounted) return null;

  const handleReset = () => {
    settings.resetSettings();
    triggerToast();
  };

  const triggerToast = () => {
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 3000);
  };

  const ToggleCard = ({ title, description, value, onToggle, icon: Icon }) => (
    <div
      className="group flex items-center justify-between p-4 bg-card border border-border rounded-xl hover:border-primary/30 transition-all cursor-pointer"
      onClick={() => {
        onToggle(!value);
        triggerToast();
      }}
    >
      <div className="flex items-center gap-3">
        {Icon && (
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
              value
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground"
            }`}
          >
            <Icon size={18} />
          </div>
        )}
        <div>
          <h3 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
            {title}
          </h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {description}
          </p>
        </div>
      </div>
      <SquashSwitch
        checked={value}
        onCheckedChange={(next) => {
          onToggle(next);
          triggerToast();
        }}
        ariaLabel={title}
      />
    </div>
  );

  const tabs = [
    { id: "theming", label: "Theming", icon: Palette },
    { id: "servers", label: "Servers", icon: Server },
    { id: "interface", label: "Interface & Player", icon: Monitor },
    { id: "feedback", label: "Feedback", icon: MessageSquare },
  ];

  return (
    <>
      <OriginModal
        isOpen={isOpen}
        onClose={onClose}
        origin={origin}
        scrollLockId="settings-modal"
        ariaLabel="Settings & Preferences"
        contentClassName="max-w-3xl"
      >
        {/* Modal Outer Container */}
        <div
          className="relative w-full max-w-3xl bg-background border border-border rounded-2xl shadow-2xl flex flex-col max-h-[85dvh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between pl-4 pr-2 sm:px-6 py-2.5 sm:py-4 border-b border-border bg-muted/20 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Sliders size={18} className="text-primary shrink-0" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground truncate">
                Settings & Preferences
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors shrink-0"
              aria-label="Close Settings"
            >
              <X size={18} />
            </button>
          </div>

          {/* Main Body (Sidebar + Tab Area) */}
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-[380px]">
            {/* Sidebar Navigation */}
            <div
              ref={settingsTabsRef}
              className="relative w-full md:w-56 border-b md:border-b-0 md:border-r border-border bg-muted/10 p-2 sm:p-3 flex md:flex-col gap-1.5 overflow-x-auto shrink-0 scrollbar-none"
            >
              <TabGlideIndicator
                indicator={settingsTabIndicator}
                variant="pill"
                className="md:hidden inset-y-2 bg-primary shadow-sm"
              />
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={registerSettingsTab(tab.id)}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative z-10 flex items-center gap-2 sm:gap-3 min-h-[44px] sm:min-h-0 px-3 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 press-feedback ${
                      isActive
                        ? "md:bg-primary text-primary-foreground font-bold"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                    }`}
                  >
                    <Icon size={16} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}

              <div className="hidden md:block mt-auto pt-4 border-t border-border/50">
                <HoldToConfirmButton
                  onConfirm={handleReset}
                  holdingLabel="Hold to confirm..."
                  confirmedLabel="Reset!"
                  className="w-full flex items-center justify-start gap-2 px-3 py-2 rounded-xl text-[11px] font-bold text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <RotateCcw size={14} className="shrink-0" />
                  <span className="truncate">Hold to Reset</span>
                </HoldToConfirmButton>
              </div>
            </div>

            {/* Scrollable Tab Content Container */}
            <div className="flex-1 min-w-0 p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5 sm:space-y-6">
              {/* THEMING TAB */}
              {activeTab === "theming" && (
                <div key="theming" className="space-y-6 tab-panel-enter">
                  <div>
                    <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-1">
                      Site Themes
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Customize the primary look and palette of Cmoon.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {Object.keys(SITE_THEMES).map((themeKey) => {
                      const theme = SITE_THEMES[themeKey];
                      const isActive = settings.siteTheme === themeKey;
                      return (
                        <button
                          key={themeKey}
                          onClick={() => {
                            settings.setSiteTheme(themeKey);
                            triggerToast();
                          }}
                          className={`group relative p-2.5 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                            isActive
                              ? "border-primary bg-primary/10 scale-105"
                              : "border-border bg-muted/50 hover:border-primary/50"
                          }`}
                        >
                          <div
                            className="w-full aspect-video rounded-lg border border-border overflow-hidden flex"
                            style={{
                              background: `hsl(${theme.colors.background})`,
                            }}
                          >
                            <div
                              className="w-1/3 h-full"
                              style={{
                                background: `hsl(${theme.colors.primary})`,
                              }}
                            />
                            <div
                              className="w-1/3 h-full"
                              style={{
                                background: `hsl(${theme.colors.secondary})`,
                              }}
                            />
                            <div
                              className="w-1/3 h-full"
                              style={{
                                background: `hsl(${theme.colors.accent})`,
                              }}
                            />
                          </div>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-tight ${
                              isActive
                                ? "text-primary"
                                : "text-muted-foreground group-hover:text-foreground"
                            }`}
                          >
                            {theme.name}
                          </span>
                          {isActive && (
                            <div className="absolute -top-1.5 -right-1.5 bg-primary rounded-full p-0.5 shadow-lg">
                              <Check
                                size={10}
                                className="text-primary-foreground"
                              />
                            </div>
                          )}
                        </button>
                      );
                    })}

                    {/* Custom Theme Option */}
                    <button
                      onClick={() => {
                        settings.setSiteTheme("custom");
                        triggerToast();
                      }}
                      className={`group relative p-2.5 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                        settings.siteTheme === "custom"
                          ? "border-primary bg-primary/10 scale-105"
                          : "border-border bg-muted/50 hover:border-primary/50"
                      }`}
                    >
                      <div
                        className="w-full aspect-video rounded-lg border border-border overflow-hidden flex"
                        style={{
                          background: `hsl(${settings.customTheme.background})`,
                        }}
                      >
                        <div
                          className="w-1/2 h-full"
                          style={{
                            background: `hsl(${settings.customTheme.primary})`,
                          }}
                        />
                        <div
                          className="w-1/2 h-full"
                          style={{
                            background: `hsl(${settings.customTheme.accent})`,
                          }}
                        />
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-tight ${
                          settings.siteTheme === "custom"
                            ? "text-primary"
                            : "text-muted-foreground group-hover:text-foreground"
                        }`}
                      >
                        Custom
                      </span>
                      {settings.siteTheme === "custom" && (
                        <div className="absolute -top-1.5 -right-1.5 bg-primary rounded-full p-0.5 shadow-lg">
                          <Check
                            size={10}
                            className="text-primary-foreground"
                          />
                        </div>
                      )}
                    </button>
                  </div>

                  {/* Homepage Layout Selector */}
                  <div className="p-4 bg-card border border-border rounded-xl space-y-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Homepage Layout
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Switch between Classic Spotlight and Swiss Editorial Showcase.
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: null, label: "Site Default" },
                        { id: "default", label: "Classic" },
                        { id: "editorial", label: "Editorial" },
                      ].map((opt) => {
                        const isActive =
                          (settings.homepageLayout || null) === opt.id;
                        return (
                          <button
                            key={String(opt.id)}
                            type="button"
                            onClick={() => {
                              settings.setHomepageLayout(opt.id);
                              triggerToast();
                            }}
                            className={`min-h-[44px] sm:min-h-0 rounded-lg border px-2 sm:px-3 py-2 text-xs font-semibold transition-colors ${
                              isActive
                                ? "border-primary bg-primary/15 text-primary"
                                : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Homepage Browse Mode Selector */}
                  <div className="p-4 bg-card border border-border rounded-xl space-y-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Homepage Browse Mode
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Choose Paginated Pages or Infinite Scroll for homepage browsing.
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: null, label: "Site Default" },
                        { id: "pagination", label: "Paginated" },
                        { id: "infinite", label: "Infinite Scroll" },
                      ].map((opt) => {
                        const isActive =
                          (settings.homepageBrowseMode || null) === opt.id;
                        return (
                          <button
                            key={String(opt.id)}
                            type="button"
                            onClick={() => {
                              settings.setHomepageBrowseMode(opt.id);
                              triggerToast();
                            }}
                            className={`min-h-[44px] sm:min-h-0 rounded-lg border px-2 sm:px-3 py-2 text-xs font-semibold transition-colors ${
                              isActive
                                ? "border-primary bg-primary/15 text-primary"
                                : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Theme Builder */}
                  {settings.siteTheme === "custom" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="p-4 bg-card border border-border rounded-xl space-y-4"
                    >
                      <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 block">
                          Brand Color Preset
                        </label>
                        <div className="flex flex-wrap gap-2.5">
                          {[
                            "#6366f1",
                            "#f43f5e",
                            "#10b981",
                            "#f59e0b",
                            "#0ea5e9",
                            "#8b5cf6",
                            "#ec4899",
                            "#71717a",
                          ].map((color) => (
                            <button
                              key={color}
                              onClick={() => {
                                const tempDiv = document.createElement("div");
                                tempDiv.style.color = color;
                                document.body.appendChild(tempDiv);
                                const computedColor =
                                  getComputedStyle(tempDiv).color;
                                document.body.removeChild(tempDiv);

                                const rgb = computedColor.match(/\d+/g);
                                if (rgb) {
                                  const r = rgb[0] / 255;
                                  const g = rgb[1] / 255;
                                  const b = rgb[2] / 255;
                                  const max = Math.max(r, g, b),
                                    min = Math.min(r, g, b);
                                  let h,
                                    s,
                                    l = (max + min) / 2;

                                  if (max === min) {
                                    h = s = 0;
                                  } else {
                                    const d = max - min;
                                    s =
                                      l > 0.5
                                        ? d / (2 - max - min)
                                        : d / (max + min);
                                    switch (max) {
                                      case r:
                                        h = (g - b) / d + (g < b ? 6 : 0);
                                        break;
                                      case g:
                                        h = (b - r) / d + 2;
                                        break;
                                      case b:
                                        h = (r - g) / d + 4;
                                        break;
                                    }
                                    h /= 6;
                                  }

                                  const H = Math.round(h * 360);
                                  const S = Math.round(s * 100);
                                  const L = Math.round(l * 100);

                                  settings.setCustomTheme({
                                    primary: `${H} ${S}% ${L}%`,
                                    background: `${H} ${Math.min(S, 15)}% 4%`,
                                    card: `${H} ${Math.min(S, 10)}% 8%`,
                                    border: `${H} ${Math.min(S, 10)}% 15%`,
                                    foreground: `${H} 5% 95%`,
                                    accent: `${H} ${S}% ${Math.min(
                                      L + 20,
                                      90,
                                    )}%`,
                                  });
                                  triggerToast();
                                }
                              }}
                              className="w-8 h-8 rounded-full border border-border transition-transform hover:scale-110 active:scale-95"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {Object.entries(settings.customTheme).map(
                          ([key, value]) => (
                            <div key={key} className="space-y-1">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                {key} HSL
                              </label>
                              <input
                                type="text"
                                value={value}
                                onChange={(e) => {
                                  settings.setCustomTheme({
                                    [key]: e.target.value,
                                  });
                                }}
                                className="w-full bg-muted border border-border rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                              />
                            </div>
                          ),
                        )}
                      </div>
                    </motion.div>
                  )}

                  <div className="space-y-4 rounded-xl bg-card/80 border border-border/60 p-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-foreground">
                          Corner Style
                        </span>
                        {settings.borderRadiusPreset && (
                          <button
                            type="button"
                            onClick={() => {
                              settings.setBorderRadiusPreset(null);
                              triggerToast();
                            }}
                            className="text-[11px] text-primary hover:underline"
                          >
                            Reset to default
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { id: "sharp", label: "Sharp" },
                          { id: "compact", label: "Compact" },
                          { id: "default", label: "Default" },
                          { id: "soft", label: "Soft" },
                        ].map((opt) => {
                          const active =
                            (settings.borderRadiusPreset || "default") === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                settings.setBorderRadiusPreset(opt.id);
                                triggerToast();
                              }}
                              className={`rounded-lg py-2 text-xs font-medium border transition-colors ${
                                active
                                  ? "border-primary bg-primary/15 text-primary"
                                  : "border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-bold text-foreground block">
                        Text Size
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: "small", label: "Compact (15px)" },
                          { id: "default", label: "Standard (16px)" },
                          { id: "large", label: "Large (17px)" },
                        ].map((opt) => {
                          const active =
                            (settings.fontScale || "default") === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                settings.setFontScale(opt.id);
                                triggerToast();
                              }}
                              className={`rounded-lg py-2 text-xs font-medium border transition-colors ${
                                active
                                  ? "border-primary bg-primary/15 text-primary"
                                  : "border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="space-y-2 pt-2 border-t border-border/50">
                      <span className="text-xs font-bold text-foreground block">
                        Look &amp; Feel Sets
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {DESIGN_PRESET_SETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              settings.applyDesignPreset(preset);
                              triggerToast();
                            }}
                            className="rounded-lg border border-border bg-muted/40 hover:bg-accent hover:border-primary/40 p-2.5 text-left transition-colors"
                          >
                            <p className="text-xs font-semibold text-foreground">
                              {preset.label}
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                              {preset.desc}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-border/50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-foreground">
                          Card Style
                        </span>
                        {settings.cardStyle && (
                          <button
                            type="button"
                            onClick={() => {
                              settings.setCardStyle(null);
                              triggerToast();
                            }}
                            className="text-[11px] text-primary hover:underline"
                          >
                            Auto
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {CARD_STYLE_OPTIONS.map((opt) => {
                          const active = settings.cardStyle === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                settings.setCardStyle(opt.id);
                                triggerToast();
                              }}
                              className={`rounded-lg p-2 text-left border transition-colors ${
                                active
                                  ? "border-primary bg-primary/15 text-primary"
                                  : "border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <p className="text-xs font-semibold">{opt.label}</p>
                              <p className="text-[10px] opacity-80 mt-0.5 leading-snug">
                                {opt.desc}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-border/50">
                      <span className="text-xs font-bold text-foreground block">
                        Grid Density
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {GRID_DENSITY_OPTIONS.map((opt) => {
                          const active =
                            (settings.gridDensity || "comfortable") === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                settings.setGridDensity(opt.id);
                                triggerToast();
                              }}
                              className={`rounded-lg py-2 text-xs font-medium border transition-colors ${
                                active
                                  ? "border-primary bg-primary/15 text-primary"
                                  : "border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <ToggleCard
                    icon={Sliders}
                    title="Reduce Motion"
                    description="Minimize transitions and animations throughout Cmoon."
                    value={Boolean(settings.reducedMotion)}
                    onToggle={settings.setReducedMotion}
                  />

                  <ToggleCard
                    icon={Monitor}
                    title="Show Card Ratings"
                    description="Display TMDB star ratings on movie and series cards."
                    value={settings.showCardRatings !== false}
                    onToggle={settings.setShowCardRatings}
                  />

                  <ToggleCard
                    icon={Tv}
                    title="Show Card Year & Type"
                    description="Display release year and Film / Series label on cards."
                    value={settings.showCardYear !== false}
                    onToggle={settings.setShowCardYear}
                  />

                  <ToggleCard
                    icon={MousePointer2}
                    title="Custom Cursor"
                    description="Enable the smooth, animated custom cursor."
                    value={settings.customCursor}
                    onToggle={settings.setCustomCursor}
                  />
                </div>
              )}

              {/* SERVERS TAB */}
              {activeTab === "servers" && (
                <div key="servers" className="space-y-6 tab-panel-enter">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-1">
                        Streaming Servers
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Uses admin defaults unless changed. Cached 4h on device.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {(settings.movieServerUserSet ||
                        settings.tvServerUserSet) && (
                        <button
                          type="button"
                          onClick={() => {
                            settings.resetToAdminServers();
                            triggerToast();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:bg-accent"
                        >
                          <RotateCcw size={11} /> Admin Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleManualSync}
                        disabled={syncingDb}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-primary-foreground px-3 py-1.5 text-[11px] font-semibold hover:opacity-90 disabled:opacity-50"
                      >
                        <RefreshCw
                          size={11}
                          className={syncingDb ? "animate-spin" : ""}
                        />
                        {syncingDb ? "Syncing..." : "Sync with DB"}
                      </button>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    {/* Default Movie Server Dropdown */}
                    <div className="p-4 bg-card border border-border rounded-xl">
                      <div className="flex items-center gap-2 mb-3 text-muted-foreground">
                        <Monitor size={16} />
                        <h4 className="text-xs font-bold uppercase tracking-wider">
                          Default Movie Server
                        </h4>
                      </div>
                      {loadingServers ? (
                        <div className="w-full h-10 bg-muted border border-border rounded-lg px-3 flex items-center gap-2 text-xs text-muted-foreground">
                          <Loader2
                            size={14}
                            className="animate-spin text-primary"
                          />
                          Loading...
                        </div>
                      ) : (
                        <select
                          value={settings.defaultMovieServer}
                          onChange={(e) => {
                            settings.setDefaultMovieServer(e.target.value);
                            triggerToast();
                          }}
                          className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                        >
                          {movieServers.map((s) => (
                            <option
                              key={s.id || s.name}
                              value={s.name}
                              className="bg-card"
                            >
                              {s.name}
                            </option>
                          ))}
                          {movieServers.length === 0 && (
                            <option className="bg-card">
                              No servers found
                            </option>
                          )}
                        </select>
                      )}
                    </div>

                    {/* Default TV Server Dropdown */}
                    <div className="p-4 bg-card border border-border rounded-xl">
                      <div className="flex items-center gap-2 mb-3 text-muted-foreground">
                        <Tv size={16} />
                        <h4 className="text-xs font-bold uppercase tracking-wider">
                          Default TV Server
                        </h4>
                      </div>
                      {loadingServers ? (
                        <div className="w-full h-10 bg-muted border border-border rounded-lg px-3 flex items-center gap-2 text-xs text-muted-foreground">
                          <Loader2
                            size={14}
                            className="animate-spin text-primary"
                          />
                          Loading...
                        </div>
                      ) : (
                        <select
                          value={settings.defaultTvServer}
                          onChange={(e) => {
                            settings.setDefaultTvServer(e.target.value);
                            triggerToast();
                          }}
                          className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                        >
                          {tvServers.map((s) => (
                            <option
                              key={s.id || s.name}
                              value={s.name}
                              className="bg-card"
                            >
                              {s.name}
                            </option>
                          ))}
                          {tvServers.length === 0 && (
                            <option className="bg-card">
                              No servers found
                            </option>
                          )}
                        </select>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* INTERFACE & PLAYER TAB */}
              {activeTab === "interface" && (
                <div key="interface" className="space-y-4 tab-panel-enter">
                  <div>
                    <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-1">
                      Interface & Player
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Configure behaviors and warnings across the app.
                    </p>
                  </div>

                  <ToggleCard
                    icon={AlertTriangle}
                    title="Data Saver Mode"
                    description="Use smaller card posters (w342) and disable Spotlight video trailers."
                    value={Boolean(settings.dataSaver)}
                    onToggle={settings.setDataSaver}
                  />
                  <ToggleCard
                    icon={Tv}
                    title="Spotlight Autoplay Trailers"
                    description="Play muted YouTube trailers in the hero banner on desktop."
                    value={settings.autoplayTrailers !== false}
                    onToggle={settings.setAutoplayTrailers}
                  />
                  <ToggleCard
                    icon={Sliders}
                    title="Auto-Hide Header on Scroll"
                    description="Slide the top navigation bar out while scrolling down."
                    value={settings.autoHideHeader !== false}
                    onToggle={settings.setAutoHideHeader}
                  />
                  <ToggleCard
                    icon={AlertTriangle}
                    title="Remove Confirmation"
                    description="Ask for confirmation before removing items from continue watching."
                    value={settings.confirmRemove}
                    onToggle={settings.setConfirmRemove}
                  />
                  <ToggleCard
                    icon={AlertTriangle}
                    title="Show Adblock Notice"
                    description="Display a reminder to use an adblocker for third-party sources."
                    value={settings.showAdNotice}
                    onToggle={settings.setShowAdNotice}
                  />

                  <div className="pt-4 mt-4 border-t border-border/60 space-y-3">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Local Data &amp; Storage
                      </h4>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        All progress and favorites are stored only in your browser.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <HoldToConfirmButton
                        onConfirm={() => {
                          try {
                            localStorage.removeItem("mediaProgress");
                            window.dispatchEvent(new Event("storage"));
                          } catch {}
                          triggerToast();
                        }}
                        holdingLabel="Hold to clear..."
                        confirmedLabel="History cleared"
                        className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 rounded-xl border border-border bg-muted/50 text-xs font-semibold text-foreground hover:border-destructive/50 hover:text-destructive transition-colors"
                      >
                        <RotateCcw size={13} />
                        Clear Watch History
                      </HoldToConfirmButton>
                      <HoldToConfirmButton
                        onConfirm={() => {
                          try {
                            localStorage.removeItem("favorites");
                            window.dispatchEvent(new Event("favorites-updated"));
                            window.dispatchEvent(new Event("storage"));
                          } catch {}
                          triggerToast();
                        }}
                        holdingLabel="Hold to clear..."
                        confirmedLabel="Library cleared"
                        className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 rounded-xl border border-border bg-muted/50 text-xs font-semibold text-foreground hover:border-destructive/50 hover:text-destructive transition-colors"
                      >
                        <RotateCcw size={13} />
                        Clear Saved Library
                      </HoldToConfirmButton>
                    </div>
                  </div>
                </div>
              )}

              {/* FEEDBACK TAB */}
              {activeTab === "feedback" && (
                <div key="feedback" className="space-y-4 tab-panel-enter">
                  <div>
                    <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-1">
                      Feedback
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Manage feedback popups.
                    </p>
                  </div>

                  <ToggleCard
                    icon={MessageSquare}
                    title="Show Feedback Popup"
                    description="Automatically show the feedback dialog after spending time on the site."
                    value={settings.showFeedbackPopup}
                    onToggle={settings.setShowFeedbackPopup}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-2 sm:py-3 border-t border-border bg-muted/20 shrink-0">
            <div className="md:hidden">
              <HoldToConfirmButton
                onConfirm={handleReset}
                holdingLabel="Hold..."
                confirmedLabel="Reset!"
                className="flex items-center gap-1.5 min-h-[44px] px-2 rounded-lg text-xs font-bold text-muted-foreground hover:text-destructive transition-colors"
              >
                <RotateCcw size={14} />
                Hold to Reset
              </HoldToConfirmButton>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] sm:min-h-0 px-5 sm:px-4 py-1.5 text-xs font-bold uppercase tracking-wider bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </OriginModal>

      {/* TOAST */}
      <AnimatePresence>
        {showSavedToast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[200] bg-primary text-primary-foreground px-5 py-2.5 rounded-full shadow-2xl flex items-center gap-2 font-bold text-xs whitespace-nowrap max-w-[calc(100vw-2rem)]"
          >
            <Check size={16} />
            Settings saved automatically
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default SettingsModal;
