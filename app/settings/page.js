"use client";

import React, { useEffect, useState } from "react";
import useSettingsStore from "@/components/settings-store";
import { PageContainer } from "@/components/themewrappr";
import { SITE_THEMES } from "@/lib/themes";
import {
  Palette,
  Server,
  MousePointer2,
  AlertTriangle,
  Trash2,
  RotateCcw,
  Check,
  Monitor,
  Tv,
  MessageSquare,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { SquashSwitch } from "@/components/ui/toggle-squash";
import { HoldToConfirmButton } from "@/components/ui/hold-to-confirm";

const ACCENT_COLORS = [
  { name: "Indigo", value: "#6366f1" },
  { name: "Rose", value: "#f43f5e" },
  { name: "Emerald", value: "#10b981" },
  { name: "Amber", value: "#f59e0b" },
  { name: "Sky", value: "#0ea5e9" },
  { name: "Violet", value: "#8b5cf6" },
];

const SettingsPage = () => {
  const settings = useSettingsStore();
  const [mounted, setMounted] = useState(false);
  const [showSavedToast, setShowSavedToast] = useState(false);

  // Dynamic server sources state
  const [movieServers, setMovieServers] = useState([]);
  const [tvServers, setTvServers] = useState([]);
  const [loadingServers, setLoadingServers] = useState(true);
  const [syncingDb, setSyncingDb] = useState(false);

  useEffect(() => {
    setMounted(true);

    const loadCachedOrSync = async () => {
      try {
        const result = await settings.syncWithDatabase(false);
        setMovieServers(result.movieSources || []);
        setTvServers(result.tvSources || []);
      } catch (error) {
        console.error("Failed to load video sources:", error);
      } finally {
        setLoadingServers(false);
      }
    };

    loadCachedOrSync();
  }, []);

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

  if (!mounted) return null;

  const handleReset = () => {
    settings.resetSettings();
    triggerToast();
  };

  const triggerToast = () => {
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 3000);
  };

  const SettingSection = ({ icon: Icon, title, description, children }) => (
    <section className="mb-8 sm:mb-12">
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <div className="w-10 h-10 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground">
          <Icon size={20} />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground font-medium">
            {description}
          </p>
        </div>
      </div>
      <div className="grid gap-4">{children}</div>
    </section>
  );

  const ToggleCard = ({ title, description, value, onToggle, icon: Icon }) => (
    <div
      role="switch"
      tabIndex={0}
      aria-checked={value}
      className="group flex items-center justify-between gap-3 p-4 sm:p-5 bg-card border border-border rounded-2xl hover:border-primary/30 transition-all cursor-pointer"
      onClick={() => {
        onToggle(!value);
        triggerToast();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle(!value);
          triggerToast();
        }
      }}
    >
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        {Icon && (
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${value ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}
          >
            <Icon size={18} />
          </div>
        )}
        <div>
          <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
            {title}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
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

  return (
    <PageContainer>
      <div className="max-w-3xl mx-auto mt-8 sm:mt-16">
        <header className="mb-8 sm:mb-16">
          <div className="flex items-center gap-2 mb-4">
            {/* <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-xs font-mono text-primary uppercase tracking-widest">
              Configuration
            </span> */}
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-black tracking-tighter text-foreground mb-3 sm:mb-4">
            Settings
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg max-w-xl">
            Personalize your viewing experience. These settings are saved
            locally to your browser.
          </p>
        </header>

        {/* THEME SETTINGS */}
        <SettingSection
          icon={Palette}
          title="Theming"
          description="Customize the visual appearance of Cmoon."
        >
          {/* Homepage Layout Selector */}
          <div className="p-4 sm:p-6 bg-card border border-border rounded-2xl mb-4">
            <h3 className="text-sm font-bold text-foreground mb-1 uppercase tracking-wider">
              Homepage Layout
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Choose how the homepage is arranged when you visit.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: null,
                  label: "Site Default",
                  desc: "Use the admin-configured default",
                },
                {
                  id: "default",
                  label: "Classic Spotlight",
                  desc: "Full-screen carousel, Top 10 & filterable grid",
                },
                {
                  id: "editorial",
                  label: "Editorial Showcase",
                  desc: "Swiss split hero & curated section grids",
                },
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
                    className={`min-h-[44px] sm:min-h-0 p-3 sm:p-4 rounded-xl border-2 text-left transition-all ${
                      isActive
                        ? "border-primary bg-primary/10"
                        : "border-border bg-muted/40 hover:border-primary/50"
                    }`}
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                      {opt.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Homepage Browse Mode Selector */}
          <div className="p-4 sm:p-6 bg-card border border-border rounded-2xl mb-4">
            <h3 className="text-sm font-bold text-foreground mb-1 uppercase tracking-wider">
              Homepage Browse Mode
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Choose between numbered page controls or automatic infinite scroll on the homepage.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: null,
                  label: "Site Default",
                  desc: "Use the admin-configured mode",
                },
                {
                  id: "pagination",
                  label: "Paginated Pages",
                  desc: "Navigate page by page with page dock",
                },
                {
                  id: "infinite",
                  label: "Infinite Scroll",
                  desc: "Automatically load more as you scroll",
                },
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
                    className={`min-h-[44px] sm:min-h-0 p-3 sm:p-4 rounded-xl border-2 text-left transition-all ${
                      isActive
                        ? "border-primary bg-primary/10"
                        : "border-border bg-muted/40 hover:border-primary/50"
                    }`}
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-foreground">
                      {opt.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Site Theme Selector */}
          <div className="p-4 sm:p-6 bg-card border border-border rounded-2xl mb-4">
            <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider">
              Site Theme
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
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
                    className={`group relative min-h-[44px] sm:min-h-0 p-2.5 sm:p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${isActive ? "border-primary bg-primary/10 scale-105" : "border-border bg-muted/50 hover:border-primary/50"}`}
                  >
                    <div
                      className="w-full aspect-video rounded-lg border border-border overflow-hidden flex"
                      style={{ background: `hsl(${theme.colors.background})` }}
                    >
                      <div
                        className="w-1/3 h-full"
                        style={{ background: `hsl(${theme.colors.primary})` }}
                      />
                      <div
                        className="w-1/3 h-full"
                        style={{ background: `hsl(${theme.colors.secondary})` }}
                      />
                      <div
                        className="w-1/3 h-full"
                        style={{ background: `hsl(${theme.colors.accent})` }}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-tight ${isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"}`}
                    >
                      {theme.name}
                    </span>
                    {isActive && (
                      <div className="absolute -top-2 -right-2 bg-primary rounded-full p-1 shadow-lg">
                        <Check size={10} className="text-primary-foreground" />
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
                className={`group relative min-h-[44px] sm:min-h-0 p-2.5 sm:p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${settings.siteTheme === "custom" ? "border-primary bg-primary/10 scale-105" : "border-border bg-muted/50 hover:border-primary/50"}`}
              >
                <div
                  className="w-full aspect-video rounded-lg border border-border overflow-hidden flex"
                  style={{ background: `hsl(${settings.customTheme.background})` }}
                >
                  <div
                    className="w-1/2 h-full"
                    style={{ background: `hsl(${settings.customTheme.primary})` }}
                  />
                  <div
                    className="w-1/2 h-full"
                    style={{ background: `hsl(${settings.customTheme.accent})` }}
                  />
                </div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-tight ${settings.siteTheme === "custom" ? "text-primary" : "text-muted-foreground group-hover:text-foreground"}`}
                >
                  Custom
                </span>
                {settings.siteTheme === "custom" && (
                  <div className="absolute -top-2 -right-2 bg-primary rounded-full p-1 shadow-lg">
                    <Check size={10} className="text-primary-foreground" />
                  </div>
                )}
              </button>
            </div>
          </div>

          {/* Custom Theme Builder */}
          {settings.siteTheme === "custom" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="p-4 sm:p-6 bg-card border border-border rounded-2xl mb-4 overflow-hidden"
            >
              <h3 className="text-sm font-bold text-foreground mb-6 uppercase tracking-wider flex items-center gap-2">
                <Palette size={16} className="text-primary" />
                Custom Theme Builder
              </h3>

              <div className="space-y-6 sm:space-y-8">
                {/* Primary Color Picker (The Source) */}
                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-4 block">
                    Brand Color (Material You Inspired)
                  </label>
                  <div className="flex flex-wrap gap-3">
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
                          // Material You style: Derive HSL from a single hex
                          const tempDiv = document.createElement("div");
                          tempDiv.style.color = color;
                          document.body.appendChild(tempDiv);
                          const computedColor = getComputedStyle(tempDiv).color;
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
                              s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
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
                              accent: `${H} ${S}% ${Math.min(L + 20, 90)}%`,
                            });
                            triggerToast();
                          }
                        }}
                        className="w-11 h-11 sm:w-10 sm:h-10 rounded-full border-2 border-border transition-transform hover:scale-110 active:scale-95"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Detailed Controls */}
                  {Object.entries(settings.customTheme).map(([key, value]) => (
                    <div key={key} className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        {key} HSL
                      </label>
                      <input
                        type="text"
                        value={value}
                        onChange={(e) => {
                          settings.setCustomTheme({ [key]: e.target.value });
                        }}
                        className="w-full min-h-[44px] sm:min-h-0 bg-muted border border-border rounded-xl px-4 py-2 text-base sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* <div className="p-4 sm:p-6 bg-card border border-border rounded-2xl mb-4">
            <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider">
              Accent Color
            </h3>
            <div className="flex flex-wrap gap-4">
              {ACCENT_COLORS.map((color) => (
                <button
                  key={color.value}
                  onClick={() => {
                    settings.setAccentColor(color.value);
                    triggerToast();
                  }}
                  className={`w-12 h-12 rounded-full border-2 transition-all flex items-center justify-center ${settings.accentColor === color.value ? "border-primary scale-110" : "border-transparent hover:scale-105"}`}
                  style={{ backgroundColor: color.value }}
                  title={color.name}
                >
                  {settings.accentColor === color.value && (
                    <Check size={20} className="text-white drop-shadow-md" />
                  )}
                </button>
              ))}
            </div>
          </div> */}

          <ToggleCard
            icon={MousePointer2}
            title="Custom Cursor"
            description="Enable the smooth, animated custom cursor."
            value={settings.customCursor}
            onToggle={settings.setCustomCursor}
          />
        </SettingSection>

        {/* SERVER SETTINGS */}
        <SettingSection
          icon={Server}
          title="Servers"
          description="Defaults to admin selection unless customized. Cached on device for 4 hours."
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
            <div className="text-xs text-muted-foreground">
              <span>Last synced: </span>
              <span className="font-medium text-foreground">
                {settings.lastDbSyncAt
                  ? new Date(settings.lastDbSyncAt).toLocaleString()
                  : "Never"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(settings.movieServerUserSet || settings.tvServerUserSet) && (
                <button
                  type="button"
                  onClick={() => {
                    settings.resetToAdminServers();
                    triggerToast();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-xl border border-border bg-muted px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-accent transition-colors"
                >
                  <RotateCcw size={12} />
                  Use Admin Defaults
                </button>
              )}
              <button
                type="button"
                onClick={handleManualSync}
                disabled={syncingDb}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-xl bg-primary text-primary-foreground px-3.5 py-1.5 text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                <RefreshCw
                  size={12}
                  className={syncingDb ? "animate-spin" : ""}
                />
                {syncingDb ? "Syncing..." : "Sync with DB"}
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* Default Movie Server Dropdown */}
            <div className="p-4 sm:p-5 bg-card border border-border rounded-2xl relative">
              <div className="flex items-center gap-2 mb-4 text-muted-foreground">
                <Monitor size={16} />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  Default Movie Server
                </h3>
              </div>
              {loadingServers ? (
                <div className="w-full h-11 bg-muted border border-border rounded-xl px-4 flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 size={14} className="animate-spin text-primary" />
                  Loading Movie Servers...
                </div>
              ) : (
                <select
                  value={settings.defaultMovieServer}
                  onChange={(e) => {
                    settings.setDefaultMovieServer(e.target.value);
                    triggerToast();
                  }}
                  className="w-full min-h-[44px] sm:min-h-0 bg-muted border border-border rounded-xl px-4 py-3 text-base sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all appearance-none cursor-pointer"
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
                    <option className="bg-card">No servers found</option>
                  )}
                </select>
              )}
            </div>

            {/* Default TV Server Dropdown */}
            <div className="p-4 sm:p-5 bg-card border border-border rounded-2xl relative">
              <div className="flex items-center gap-2 mb-4 text-muted-foreground">
                <Tv size={16} />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  Default TV Server
                </h3>
              </div>
              {loadingServers ? (
                <div className="w-full h-11 bg-muted border border-border rounded-xl px-4 flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 size={14} className="animate-spin text-primary" />
                  Loading TV Servers...
                </div>
              ) : (
                <select
                  value={settings.defaultTvServer}
                  onChange={(e) => {
                    settings.setDefaultTvServer(e.target.value);
                    triggerToast();
                  }}
                  className="w-full min-h-[44px] sm:min-h-0 bg-muted border border-border rounded-xl px-4 py-3 text-base sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all appearance-none cursor-pointer"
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
                    <option className="bg-card">No servers found</option>
                  )}
                </select>
              )}
            </div>
          </div>
        </SettingSection>

        {/* UI & PLAYER SETTINGS */}
        <SettingSection
          icon={Monitor}
          title="Interface & Player"
          description="Behavioral settings for the platform."
        >
          <ToggleCard
            icon={Trash2}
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
        </SettingSection>

        {/* FEEDBACK SETTINGS */}
        <SettingSection
          icon={MessageSquare}
          title="Feedback Loop"
          description="Configure how you interact with the developer."
        >
          <ToggleCard
            title="Show Feedback Popup"
            description="Automatically show the feedback dialog after some time."
            value={settings.showFeedbackPopup}
            onToggle={settings.setShowFeedbackPopup}
          />
        </SettingSection>

        {/* DANGER ZONE */}
        <div className="mt-12 sm:mt-20 pt-8 sm:pt-10 border-t border-border">
          <HoldToConfirmButton
            onConfirm={handleReset}
            holdingLabel="Keep holding to reset..."
            confirmedLabel="Settings Reset!"
            className="flex items-center gap-2 min-h-[44px] sm:min-h-0 w-full sm:w-auto justify-center px-5 sm:px-6 py-3 rounded-full bg-muted hover:bg-destructive/10 text-muted-foreground hover:text-destructive border border-border hover:border-destructive/20 transition-all text-sm font-bold"
          >
            <RotateCcw size={16} />
            Hold to reset all settings
          </HoldToConfirmButton>
        </div>

        {/* TOAST */}
        <AnimatePresence>
          {showSavedToast && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="fixed bottom-[max(2.5rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[100] w-max max-w-[calc(100vw-2rem)] bg-primary text-primary-foreground px-5 sm:px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 font-bold text-sm"
            >
              <Check size={18} />
              Settings saved automatically
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageContainer>
  );
};

export default SettingsPage;
