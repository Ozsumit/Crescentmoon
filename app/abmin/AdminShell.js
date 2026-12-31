"use client";

import React, { useState, useTransition, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import {
  LayoutDashboard,
  Film,
  Sparkles,
  LayoutGrid,
  Compass,
  PlayCircle,
  Download,
  Image as ImageIcon,
  Settings,
  MessageSquare,
  Activity,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Save,
  Loader2,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Link2,
  Share2,
  Users,
  Navigation,
  PanelBottom,
  Palette,
} from "lucide-react";
import {
  saveAdminConfig,
  invalidateSystemCaches,
  getActivityLogs,
} from "./action";
import {
  ToastBanner,
  adminBtnPrimary,
  adminBtnSecondary,
} from "@/components/admin/ui";
import useSettingsStore from "@/components/settings-store";
import { SITE_THEMES } from "@/lib/themes";
import OverviewSection from "@/components/admin/OverviewSection";

const TabFallback = () => (
  <div className="flex items-center gap-2 py-12 text-xs text-muted-foreground">
    <Loader2 size={14} className="animate-spin" /> Loading workspace...
  </div>
);

const ContentSection = dynamic(
  () => import("@/components/admin/ContentSection"),
  { loading: TabFallback },
);
const SpotlightSection = dynamic(
  () => import("@/components/admin/SpotlightSection"),
  { loading: TabFallback },
);
const HomepageSection = dynamic(
  () => import("@/components/admin/HomepageSection"),
  { loading: TabFallback },
);
const DiscoverySectionsManager = dynamic(
  () => import("@/components/admin/DiscoverySectionsManager"),
  { loading: TabFallback },
);
const VideoSourcesSection = dynamic(
  () => import("@/components/admin/VideoSourcesSection"),
  { loading: TabFallback },
);
const DownloadsSection = dynamic(
  () => import("@/components/admin/DownloadsSection"),
  { loading: TabFallback },
);
const MediaLibrarySection = dynamic(
  () => import("@/components/admin/MediaLibrarySection"),
  { loading: TabFallback },
);
const SettingsSection = dynamic(
  () => import("@/components/admin/SettingsSection"),
  { loading: TabFallback },
);
const FeedbackSection = dynamic(
  () => import("@/components/admin/FeedbackSection"),
  { loading: TabFallback },
);
const SystemHealthSection = dynamic(
  () => import("@/components/admin/SystemHealthSection"),
  { loading: TabFallback },
);
const LinksManagerSection = dynamic(
  () => import("@/components/admin/LinksManagerSection"),
  { loading: TabFallback },
);
const SocialMediaSection = dynamic(
  () => import("@/components/admin/SocialMediaSection"),
  { loading: TabFallback },
);
const NavigationSection = dynamic(
  () => import("@/components/admin/NavigationSection"),
  { loading: TabFallback },
);
const TeamSection = dynamic(() => import("@/components/admin/TeamSection"), {
  loading: TabFallback,
});
const FooterSection = dynamic(
  () => import("@/components/admin/FooterSection"),
  { loading: TabFallback },
);

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "appearance", label: "Website Appearance", icon: Palette },
    ],
  },
  {
    label: "Site & CMS",
    items: [
      { id: "homepage", label: "Homepage Builder", icon: LayoutGrid },
      { id: "navigation", label: "Navigation", icon: Navigation },
      { id: "links", label: "Link Manager", icon: Link2 },
      { id: "social", label: "Social Media", icon: Share2 },
      { id: "team", label: "Team", icon: Users },
      { id: "footer", label: "Footer", icon: PanelBottom },
    ],
  },
  {
    label: "Content & Media",
    items: [
      { id: "spotlight", label: "Spotlight Studio", icon: Sparkles },
      { id: "content", label: "Content & TMDB", icon: Film },
      { id: "discovery", label: "Discovery Rows", icon: Compass },
      { id: "media", label: "Media Library", icon: ImageIcon },
    ],
  },
  {
    label: "Streaming & Ops",
    items: [
      { id: "sources", label: "Video Sources", icon: PlayCircle },
      { id: "downloads", label: "Downloads", icon: Download },
      { id: "feedback", label: "Feedback", icon: MessageSquare },
      { id: "settings", label: "System Settings", icon: Settings },
      { id: "health", label: "System & Logs", icon: Activity },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const CONFIG_DIRTY_IDS = new Set([
  "homepage",
  "spotlight",
  "discovery",
  "downloads",
  "navigation",
  "links",
  "social",
  "team",
  "footer",
  "appearance",
  "settings",
]);

export default function AdminShell({
  initialConfig,
  initialSources,
  initialFeedback,
  initialOverview,
  initialLogs,
}) {
  const router = useRouter();
  const { siteTheme } = useSettingsStore();
  const currentTheme = SITE_THEMES[siteTheme] || SITE_THEMES.midnight;

  const [activeNav, setActiveNav] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [savedConfig, setSavedConfig] = useState(initialConfig);
  const [config, setConfig] = useState(initialConfig);
  const [sources, setSources] = useState(initialSources || []);
  const [feedbacks, setFeedbacks] = useState(initialFeedback || []);
  const [logs, setLogs] = useState(initialLogs || []);

  const [toast, setToast] = useState(null);
  const [isPending, startTransition] = useTransition();

  const isDirty = JSON.stringify(config) !== JSON.stringify(savedConfig);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const refreshRecentLogs = useCallback(async () => {
    const fresh = await getActivityLogs("all", 50).catch(() => null);
    if (fresh) setLogs(fresh);
  }, []);

  const handleSaveConfig = useCallback(
    (nextConfig = config, summary = "") => {
      startTransition(async () => {
        const res = await saveAdminConfig(nextConfig, summary);
        if (res.success) {
          setConfig(res.config);
          setSavedConfig(res.config);
          useSettingsStore.getState().syncWithDatabase(true).catch(() => {});
          notify("Changes saved and published.");
          refreshRecentLogs();
        } else {
          notify(res.error || "Failed to save configuration.", "error");
        }
      });
    },
    [config, notify, refreshRecentLogs],
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        if (!isDirty || isPending) return;
        e.preventDefault();
        handleSaveConfig(config, "Saved configuration changes");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDirty, isPending, config, handleSaveConfig]);

  const handleSetDefaultServer = useCallback(
    (source) => {
      if (!source?.name) return;
      const field =
        source.type === "tv" ? "defaultTvServer" : "defaultMovieServer";
      const nextConfig = {
        ...config,
        player: {
          ...(config.player || {}),
          [field]: source.name,
        },
      };
      handleSaveConfig(
        nextConfig,
        `Set default ${source.type} server to "${source.name}"`,
      );
    },
    [config, handleSaveConfig],
  );

  const handleInvalidateCaches = useCallback(
    (target = "all") => {
      startTransition(async () => {
        const res = await invalidateSystemCaches(target);
        if (res.success) {
          useSettingsStore.getState().syncWithDatabase(true).catch(() => {});
          notify(`Purged cache: ${target}`);
          refreshRecentLogs();
        } else {
          notify(res.error || "Cache purge failed.", "error");
        }
      });
    },
    [notify, refreshRecentLogs],
  );

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const activeMeta =
    ALL_NAV_ITEMS.find((item) => item.id === activeNav) || ALL_NAV_ITEMS[0];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-card/60">
      <div className="flex-1 overflow-y-auto min-h-0">
        {/* Brand */}
        <div className="flex h-14 items-center justify-between border-b border-border/80 px-3 shrink-0">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <Image
                src={currentTheme.type === "light" ? "/logo-dark.svg" : "/logo.svg"}
                alt="Cmoon"
                width={22}
                height={22}
                className="shrink-0"
              />
              <div className="flex flex-col leading-none min-w-0">
                <span className="font-display text-xs font-bold tracking-tight text-foreground uppercase truncate">
                  {config?.general?.shortName || "Cmoon"}
                </span>
                <span className="text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
                  Admin
                </span>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors"
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen size={15} />
            ) : (
              <PanelLeftClose size={15} />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-muted-foreground hover:text-foreground"
            aria-label="Close navigation"
          >
            <X size={15} />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="p-2.5 space-y-4" aria-label="Admin Navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!sidebarCollapsed && (
                <p className="px-2.5 mb-1.5 text-[10px] font-mono font-semibold uppercase tracking-widest text-muted-foreground/70">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveNav(item.id);
                        setMobileNavOpen(false);
                      }}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? "bg-primary/15 text-primary border border-primary/20"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent/50 border border-transparent"
                      }`}
                    >
                      <Icon size={15} className="shrink-0" />
                      {!sidebarCollapsed && (
                        <span className="truncate flex-1 text-left">
                          {item.label}
                        </span>
                      )}
                      {isDirty && CONFIG_DIRTY_IDS.has(item.id) && (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0"
                          title="Unsaved changes"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Footer Actions */}
      <div className="border-t border-border/80 p-2.5 space-y-1 shrink-0">
        <Link
          href="/"
          target="_blank"
          className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
        >
          <ExternalLink size={14} className="shrink-0" />
          {!sidebarCollapsed && <span>View Public Site</span>}
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut size={14} className="shrink-0" />
          {!sidebarCollapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Persistent Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-border/80 transition-all duration-200 ${
          sidebarCollapsed ? "w-14" : "w-60"
        }`}
      >
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-background border-r border-border h-full">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Context Header */}
        <header className="sticky top-0 z-30 h-14 border-b border-border/80 bg-background/85 backdrop-blur-md px-4 md:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/60"
              aria-label="Open navigation"
            >
              <Menu size={16} />
            </button>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="font-mono uppercase tracking-wider text-[10px]">
                Admin
              </span>
              <ChevronRight size={13} />
              <span className="font-display font-semibold text-foreground truncate">
                {activeMeta.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isDirty ? (
              <>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-amber-400 mr-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  Unsaved changes
                </span>
                <button
                  type="button"
                  onClick={() => setConfig(savedConfig)}
                  disabled={isPending}
                  className={adminBtnSecondary}
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSaveConfig(config, "Saved configuration changes")
                  }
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
              </>
            ) : (
              <span className="hidden sm:inline-block text-[11px] text-muted-foreground font-mono">
                ⌘S to save
              </span>
            )}
          </div>
        </header>

        {/* Workspace Body */}
        <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto">
          {activeNav === "overview" && (
            <OverviewSection
              overview={initialOverview}
              config={config}
              sources={sources}
              feedbacks={feedbacks}
              logs={logs}
              onNavigate={setActiveNav}
              onInvalidateCaches={handleInvalidateCaches}
              isPending={isPending}
            />
          )}

          {activeNav === "appearance" && (
            <SettingsSection
              config={config}
              setConfig={setConfig}
              overview={initialOverview}
              sources={sources}
              onSave={handleSaveConfig}
              onNotify={notify}
              isPending={isPending}
              initialSubTab="appearance"
            />
          )}

          {activeNav === "homepage" && (
            <HomepageSection
              config={config}
              setConfig={setConfig}
              onSave={handleSaveConfig}
              onNotify={notify}
              onOpenSpotlight={() => setActiveNav("spotlight")}
              isPending={isPending}
            />
          )}

          {activeNav === "navigation" && (
            <NavigationSection
              config={config}
              setConfig={setConfig}
              onSave={handleSaveConfig}
              isPending={isPending}
            />
          )}

          {activeNav === "links" && (
            <LinksManagerSection
              config={config}
              setConfig={setConfig}
              onSave={handleSaveConfig}
              isPending={isPending}
            />
          )}

          {activeNav === "social" && (
            <SocialMediaSection
              config={config}
              setConfig={setConfig}
              onSave={handleSaveConfig}
              isPending={isPending}
            />
          )}

          {activeNav === "team" && (
            <TeamSection
              config={config}
              setConfig={setConfig}
              onSave={handleSaveConfig}
              onNotify={notify}
              isPending={isPending}
              blobConfigured={initialOverview?.blobConfigured}
            />
          )}

          {activeNav === "footer" && (
            <FooterSection
              config={config}
              setConfig={setConfig}
              onSave={handleSaveConfig}
              isPending={isPending}
              onNavigate={setActiveNav}
            />
          )}

          {activeNav === "spotlight" && (
            <SpotlightSection
              config={config}
              setConfig={setConfig}
              onSave={handleSaveConfig}
              onConfigReplaced={(freshCfg) => {
                setConfig(freshCfg);
                setSavedConfig(freshCfg);
                refreshRecentLogs();
              }}
              onNotify={notify}
              isPending={isPending}
            />
          )}

          {activeNav === "content" && (
            <ContentSection
              config={config}
              onUpdateConfig={(nextCfg, summary) =>
                handleSaveConfig(nextCfg, summary)
              }
              onConfigReplaced={(freshCfg) => {
                setConfig(freshCfg);
                setSavedConfig(freshCfg);
                refreshRecentLogs();
              }}
              onNotify={notify}
              isPending={isPending}
            />
          )}

          {activeNav === "discovery" && (
            <DiscoverySectionsManager
              config={config}
              setConfig={setConfig}
              onSave={handleSaveConfig}
              onNotify={notify}
              isPending={isPending}
            />
          )}

          {activeNav === "sources" && (
            <VideoSourcesSection
              sources={sources}
              config={config}
              onSetDefaultServer={handleSetDefaultServer}
              setSources={(next) => {
                setSources(next);
                useSettingsStore.getState().syncWithDatabase(true).catch(() => {});
                refreshRecentLogs();
              }}
              onNotify={notify}
            />
          )}

          {activeNav === "downloads" && (
            <DownloadsSection
              config={config}
              setConfig={setConfig}
              onSave={handleSaveConfig}
              onNotify={notify}
              isPending={isPending}
            />
          )}

          {activeNav === "media" && (
            <MediaLibrarySection
              blobConfigured={initialOverview?.blobConfigured}
              onNotify={notify}
            />
          )}

          {activeNav === "settings" && (
            <SettingsSection
              config={config}
              setConfig={setConfig}
              overview={initialOverview}
              sources={sources}
              onSave={handleSaveConfig}
              onNotify={notify}
              isPending={isPending}
              initialSubTab="general"
            />
          )}

          {activeNav === "feedback" && (
            <FeedbackSection
              feedbacks={feedbacks}
              setFeedbacks={(next) => {
                setFeedbacks(next);
                refreshRecentLogs();
              }}
              onNotify={notify}
            />
          )}

          {activeNav === "health" && (
            <SystemHealthSection
              overview={initialOverview}
              logs={logs}
              setLogs={setLogs}
              onInvalidateCaches={handleInvalidateCaches}
              isPending={isPending}
            />
          )}
        </main>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
