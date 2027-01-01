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
  Search,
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
    label: "Start Here",
    items: [
      {
        id: "overview",
        label: "Home",
        description: "Quick shortcuts and site status at a glance",
        keywords: "dashboard status overview home",
        icon: LayoutDashboard,
      },
      {
        id: "homepage",
        label: "Homepage",
        description: "Layout, card designs, section order, and presets",
        keywords: "layout cards editorial grid density sections preset",
        icon: LayoutGrid,
      },
      {
        id: "spotlight",
        label: "Hero Banner",
        description: "Featured movies and shows in the top carousel",
        keywords: "spotlight carousel hero banner slider",
        icon: Sparkles,
      },
      {
        id: "content",
        label: "Movies & Shows",
        description: "Override titles, hide items, or curate TMDB entries",
        keywords: "tmdb content movies tv hide override",
        icon: Film,
      },
      {
        id: "discovery",
        label: "Browse Rows",
        description: "Moods, streaming services, world cinema, and decades",
        keywords: "discovery moods services world decades premiered",
        icon: Compass,
      },
    ],
  },
  {
    label: "Website Content",
    items: [
      {
        id: "navigation",
        label: "Top Menu",
        description: "Desktop header links and dropdown menus",
        keywords: "header menu navbar navigation dropdown",
        icon: Navigation,
      },
      {
        id: "footer",
        label: "Footer",
        description: "Footer columns, copyright text, and toggles",
        keywords: "footer copyright columns bottom",
        icon: PanelBottom,
      },
      {
        id: "links",
        label: "All Links",
        description: "Manage legal, contact, support, and custom URLs",
        keywords: "links urls legal privacy terms contact",
        icon: Link2,
      },
      {
        id: "social",
        label: "Social Media",
        description: "Discord, Instagram, X, GitHub, and other profiles",
        keywords: "social discord instagram twitter x youtube github tiktok",
        icon: Share2,
      },
      {
        id: "team",
        label: "Team Page",
        description: "Edit member profiles shown on /team and homepage",
        keywords: "team members bio founder",
        icon: Users,
      },
      {
        id: "media",
        label: "Images & Files",
        description: "Upload and manage images stored in Vercel Blob",
        keywords: "media upload images blob files",
        icon: ImageIcon,
      },
    ],
  },
  {
    label: "Playback & Settings",
    items: [
      {
        id: "sources",
        label: "Video Servers",
        description: "Add, reorder, enable, or set default streaming servers",
        keywords: "video sources servers embed player stream",
        icon: PlayCircle,
      },
      {
        id: "downloads",
        label: "Downloads",
        description: "Download links and desktop/mobile app buttons",
        keywords: "downloads app mac windows android ios",
        icon: Download,
      },
      {
        id: "feedback",
        label: "User Feedback",
        description: "View and close feedback issues from your private repo",
        keywords: "feedback bugs issues github reports",
        icon: MessageSquare,
      },
      {
        id: "settings",
        label: "Site Settings",
        description: "Brand, banner, changelog, theme, SEO, and password",
        keywords: "settings announcement banner changelog password seo theme logo maintenance",
        icon: Settings,
      },
      {
        id: "health",
        label: "Health & Logs",
        description: "Clear caches and review recent admin activity",
        keywords: "health cache logs activity status",
        icon: Activity,
      },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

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
  const [navSearch, setNavSearch] = useState("");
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
          // Optimistically prepend log entry instead of firing a redundant getActivityLogs round trip
          if (res.logEntry) {
            setLogs((prev) => [res.logEntry, ...(prev || [])].slice(0, 50));
          }
          // Update zustand cached site config in memory without forcing a full DB sync request
          try {
            const store = useSettingsStore.getState();
            if (store && typeof useSettingsStore.setState === "function") {
              useSettingsStore.setState({
                cachedSiteConfig: res.config,
                lastDbSyncAt: Date.now(),
              });
            }
          } catch {
            /* ignore */
          }
          notify("Changes saved and published.");
        } else {
          notify(res.error || "Failed to save configuration.", "error");
        }
      });
    },
    [config, notify],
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

        {/* Quick Jump Search */}
        {!sidebarCollapsed && (
          <div className="px-2.5 pt-2.5">
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/70 pointer-events-none"
              />
              <input
                type="text"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Find a setting..."
                aria-label="Filter admin sections"
                className="w-full rounded-lg border border-border/60 bg-background/70 pl-8 pr-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-ring/40"
              />
            </div>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="p-2.5 space-y-4" aria-label="Admin Navigation">
          {NAV_GROUPS.map((group) => {
            const q = navSearch.trim().toLowerCase();
            const visibleItems = q
              ? group.items.filter(
                  (item) =>
                    item.label.toLowerCase().includes(q) ||
                    item.description.toLowerCase().includes(q) ||
                    (item.keywords || "").toLowerCase().includes(q),
                )
              : group.items;
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.label}>
                {!sidebarCollapsed && (
                  <p className="px-2.5 mb-1.5 text-[10px] font-mono font-semibold uppercase tracking-widest text-muted-foreground/70">
                    {group.label}
                  </p>
                )}
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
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
                        title={
                          sidebarCollapsed
                            ? item.label
                            : item.description
                        }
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
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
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
          {activeNav !== "overview" && activeMeta?.description && (
            <div className="mb-4 pb-3 border-b border-border/40">
              <h1 className="font-display text-lg font-bold tracking-tight text-foreground">
                {activeMeta.label}
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                {activeMeta.description}
              </p>
            </div>
          )}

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
