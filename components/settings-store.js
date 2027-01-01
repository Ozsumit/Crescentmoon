import { create } from "zustand";
import { persist } from "zustand/middleware";

export const DEVICE_SYNC_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours
let inFlightSyncPromise = null;

const getInitialMovieServer = () => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("defaultServerName") || "Server 1";
  }
  return "Server 1";
};

const getInitialTvServer = () => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("defaultTvServerName") || "server 1";
  }
  return "server 1";
};

const useSettingsStore = create(
  persist(
    (set, get) => ({
      accentColor: "#6366f1",
      defaultMovieServer: getInitialMovieServer(),
      defaultTvServer: getInitialTvServer(),
      movieServerUserSet: false,
      tvServerUserSet: false,
      adminDefaultMovieServer: "Server 1",
      adminDefaultTvServer: "server 1",
      cachedMovieSources: [],
      cachedTvSources: [],
      cachedSiteConfig: null,
      lastDbSyncAt: null,

      confirmRemove: true,
      showAdNotice: true,
      customCursor: false,
      showFeedbackPopup: false,
      feedbackTheme: "classic",
      siteTheme: "space_gray",
      homepageLayout: null, // null = follow admin default ("default" | "editorial")
      homepageBrowseMode: null, // null = follow admin default ("pagination" | "infinite")
      borderRadiusPreset: null, // null = follow admin default ("sharp" | "compact" | "default" | "soft")
      cardStyle: null, // null = auto (editorial layout -> editorial card, else admin default)
      gridDensity: null, // null = follow admin default ("compact" | "comfortable" | "spacious")
      fontScale: "default", // "small" | "default" | "large"
      reducedMotion: false,
      showCardRatings: true,
      showCardYear: true,
      autoplayTrailers: true,
      autoHideHeader: true,
      dataSaver: false,
      customTheme: {
        background: "240 10% 3.9%",
        foreground: "0 0% 98%",
        card: "240 10% 3.9%",
        primary: "240 5.9% 10%",
        border: "240 3.7% 15.9%",
        accent: "240 4.8% 95.9%",
      },

      setAccentColor: (color) => set({ accentColor: color }),

      setDefaultMovieServer: (server) => {
        if (typeof window !== "undefined") {
          localStorage.setItem("defaultServerName", server);
        }
        set({ defaultMovieServer: server, movieServerUserSet: true });
      },

      setDefaultTvServer: (server) => {
        if (typeof window !== "undefined") {
          localStorage.setItem("defaultTvServerName", server);
        }
        set({ defaultTvServer: server, tvServerUserSet: true });
      },

      resetToAdminServers: () => {
        const state = get();
        const adminMovie = state.adminDefaultMovieServer || "Server 1";
        const adminTv = state.adminDefaultTvServer || "server 1";
        if (typeof window !== "undefined") {
          localStorage.setItem("defaultServerName", adminMovie);
          localStorage.setItem("defaultTvServerName", adminTv);
        }
        set({
          defaultMovieServer: adminMovie,
          defaultTvServer: adminTv,
          movieServerUserSet: false,
          tvServerUserSet: false,
        });
      },

      syncWithDatabase: async (force = false) => {
        const state = get();
        const now = Date.now();
        const isFresh =
          state.lastDbSyncAt &&
          now - state.lastDbSyncAt < DEVICE_SYNC_TTL_MS &&
          (state.cachedMovieSources.length > 0 ||
            state.cachedTvSources.length > 0);

        if (!force && isFresh) {
          return {
            movieSources: state.cachedMovieSources,
            tvSources: state.cachedTvSources,
            fromCache: true,
          };
        }

        if (!force && inFlightSyncPromise) {
          return await inFlightSyncPromise;
        }

        const runSync = async () => {
          const res = await fetch(
            force ? "/api/public/sync?force=1" : "/api/public/sync",
          );
          if (!res.ok) {
            throw new Error("Sync failed");
          }
          const data = await res.json();

          const currentState = get();
          const adminMovie =
            data?.playerDefaults?.defaultMovieServer ||
            currentState.adminDefaultMovieServer ||
            "Server 1";
          const adminTv =
            data?.playerDefaults?.defaultTvServer ||
            currentState.adminDefaultTvServer ||
            "server 1";

          const nextMovie = currentState.movieServerUserSet
            ? currentState.defaultMovieServer
            : adminMovie;
          const nextTv = currentState.tvServerUserSet
            ? currentState.defaultTvServer
            : adminTv;

          if (typeof window !== "undefined") {
            if (!currentState.movieServerUserSet) {
              localStorage.setItem("defaultServerName", nextMovie);
            }
            if (!currentState.tvServerUserSet) {
              localStorage.setItem("defaultTvServerName", nextTv);
            }
          }

          set({
            cachedMovieSources: data.movieSources || [],
            cachedTvSources: data.tvSources || [],
            cachedSiteConfig: data.siteConfig || currentState.cachedSiteConfig,
            adminDefaultMovieServer: adminMovie,
            adminDefaultTvServer: adminTv,
            defaultMovieServer: nextMovie,
            defaultTvServer: nextTv,
            lastDbSyncAt: Date.now(),
          });

          return {
            movieSources: data.movieSources || [],
            tvSources: data.tvSources || [],
            fromCache: false,
          };
        };

        inFlightSyncPromise = runSync().finally(() => {
          inFlightSyncPromise = null;
        });

        return await inFlightSyncPromise;
      },

      setConfirmRemove: (confirm) => set({ confirmRemove: confirm }),
      setShowAdNotice: (show) => set({ showAdNotice: show }),
      setCustomCursor: (show) => set({ customCursor: show }),
      setShowFeedbackPopup: (show) => set({ showFeedbackPopup: show }),
      setFeedbackTheme: (theme) => set({ feedbackTheme: theme }),
      setSiteTheme: (theme) => set({ siteTheme: theme }),
      setHomepageLayout: (layout) => set({ homepageLayout: layout }),
      setHomepageBrowseMode: (mode) => set({ homepageBrowseMode: mode }),
      setBorderRadiusPreset: (preset) => set({ borderRadiusPreset: preset }),
      setCardStyle: (style) => set({ cardStyle: style }),
      setGridDensity: (density) => set({ gridDensity: density }),
      applyDesignPreset: (preset) => {
        if (!preset || typeof preset !== "object") return;
        set({
          ...(preset.layout !== undefined ? { homepageLayout: preset.layout } : {}),
          ...(preset.cardStyle !== undefined ? { cardStyle: preset.cardStyle } : {}),
          ...(preset.gridDensity !== undefined ? { gridDensity: preset.gridDensity } : {}),
          ...(preset.borderRadiusPreset !== undefined
            ? { borderRadiusPreset: preset.borderRadiusPreset }
            : {}),
        });
      },
      setFontScale: (scale) => set({ fontScale: scale }),
      setReducedMotion: (enabled) => set({ reducedMotion: Boolean(enabled) }),
      setShowCardRatings: (show) => set({ showCardRatings: Boolean(show) }),
      setShowCardYear: (show) => set({ showCardYear: Boolean(show) }),
      setAutoplayTrailers: (enabled) => set({ autoplayTrailers: Boolean(enabled) }),
      setAutoHideHeader: (enabled) => set({ autoHideHeader: Boolean(enabled) }),
      setDataSaver: (enabled) => set({ dataSaver: Boolean(enabled) }),
      setCustomTheme: (theme) =>
        set((state) => ({
          customTheme: { ...state.customTheme, ...theme },
        })),

      resetSettings: () => {
        const state = get();
        const defaultMovieServer = state.adminDefaultMovieServer || "Server 1";
        const defaultTvServer = state.adminDefaultTvServer || "server 1";

        if (typeof window !== "undefined") {
          localStorage.setItem("defaultServerName", defaultMovieServer);
          localStorage.setItem("defaultTvServerName", defaultTvServer);
        }

        set({
          accentColor: "#6366f1",
          defaultMovieServer,
          defaultTvServer,
          movieServerUserSet: false,
          tvServerUserSet: false,
          confirmRemove: true,
          showAdNotice: true,
          customCursor: false,
          showFeedbackPopup: false,
          feedbackTheme: "classic",
          siteTheme: "space_gray",
          homepageLayout: null,
          homepageBrowseMode: null,
          borderRadiusPreset: null,
          cardStyle: null,
          gridDensity: null,
          fontScale: "default",
          reducedMotion: false,
          showCardRatings: true,
          showCardYear: true,
          autoplayTrailers: true,
          autoHideHeader: true,
          dataSaver: false,
          customTheme: {
            background: "240 10% 3.9%",
            foreground: "0 0% 98%",
            card: "240 10% 3.9%",
            primary: "240 5.9% 10%",
            border: "240 3.7% 15.9%",
            accent: "240 4.8% 95.9%",
          },
        });
      },
    }),
    {
      name: "cmoon-settings-storage",
    },
  ),
);

export default useSettingsStore;
