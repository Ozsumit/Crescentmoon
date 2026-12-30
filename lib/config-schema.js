export const DEFAULT_SITE_CONFIG = {
  general: {
    siteName: "Crescent Moon",
    shortName: "Cmoon",
    siteDescription:
      "Stream movies and TV shows online in HD quality on Cmoon. Fast, responsive and entertainment-focused streaming platform.",
    defaultLanguage: "en-US",
    seoTitleTemplate: "%s | Cmoon",
    maintenanceMode: false,
    maintenanceMessage:
      "Crescent Moon is undergoing scheduled maintenance. Please check back shortly.",
    announcementEnabled: false,
    announcementText: "",
    announcementLink: "",
    announcement: {
      id: "ann-default",
      enabled: false,
      title: "",
      text: "",
      link: "",
      linkLabel: "Learn more",
      variant: "info", // "info" | "promo" | "warning" | "success"
      displayStyle: "banner", // "banner" | "modal"
      frequency: "every_visit", // "once" | "every_visit" | "every_third"
    },
    featureFlags: {
      enableSearch: true,
      enableFavorites: true,
      enableContinueWatching: true,
      enableFeedback: true,
      enableAdNotice: true,
    },
  },
  visual: {
    logoUrl: "",
    faviconUrl: "/favicon.ico",
    defaultTheme: "midnight",
    accentColor: "#6366f1",
    showNavHome: true,
    showNavMovies: true,
    showNavSeries: true,
    showNavFavorites: true,
    footerTagline: "The new standard for digital cinema exploration.",
    socialLinks: {
      github: "",
      instagram: "",
      facebook: "",
      email: "",
    },
  },
  seo: {
    ogImageUrl: "/og-banner.jpg",
    keywords:
      "Cmoon, Crescent Moon, watch movies online, stream tv shows, HD streaming, movies online, anime streaming, tv series",
    robotsIndex: true,
    robotsFollow: true,
  },
  homepage: {
    defaultLayout: "default", // "default" | "editorial"
    allowLayoutSwitch: true,
    browseMode: "pagination", // "pagination" | "infinite"
    allowBrowseModeSwitch: true,
    features: {
      showQuickFilters: true,
      showRecommended: true,
      showTopRatedRow: true,
      showHeroTrailers: true,
      heroAutoplay: true,
      showRatings: true,
      compactGrid: false,
    },
    sections: [
      {
        id: "spotlight",
        type: "spotlight",
        title: "Spotlight",
        description: "Featured trending titles",
        visible: true,
        itemLimit: 10,
      },
      {
        id: "topten",
        type: "topten",
        title: "Top 10 Today",
        description: "Current Leaderboard",
        visible: true,
        itemLimit: 5,
      },
      {
        id: "continue",
        type: "continue_watching",
        title: "Continue Watching",
        description: "Resume where you left off",
        visible: true,
        itemLimit: 12,
      },
      {
        id: "trending",
        type: "trending_grid",
        title: "Trending Now",
        description: "Explore Content",
        visible: true,
        itemLimit: 20,
      },
    ],
    featuredMovieIds: [],
    featuredTvIds: [],
    featuredAnimeIds: [],
    spotlightIds: [],
    hiddenTmdbIds: [],
    manualCollections: [],
    contentOverrides: {},
  },
  player: {
    autoplay: false,
    autoplayNextEpisode: true,
    introSkipping: false,
    defaultMovieServer: "Server 1",
    defaultTvServer: "server 1",
    preferredSubtitleLang: "en",
  },
  downloads: {
    enabled: true,
    movieEnabled: true,
    tvEnabled: true,
    openInNewTab: false,
    providerName: "VidVault",
    movieUrlTemplate: "https://vidvault.to/movie/{id}",
    tvUrlTemplate: "https://vidvault.to/tv/{id}/{season}/{episode}",
    modalTitle: "Download Options",
    modalNotice: "",
    apps: {
      mac: {
        enabled: true,
        label: "macOS",
        format: "Download .dmg",
        url: "https://github.com/Ozsumit/Crescentmoon/releases/download/v2/Cmoon_0.1.0_aarch64.dmg",
        version: "",
      },
      windows: {
        enabled: false,
        label: "Windows",
        format: "Download .exe",
        url: "",
        version: "",
      },
      android: {
        enabled: false,
        label: "Android",
        format: "Download .apk",
        url: "",
        version: "",
      },
      ios: {
        enabled: false,
        label: "iOS",
        format: "App Store / IPA",
        url: "",
        version: "",
      },
    },
  },
  performance: {
    configCacheTtl: 3600,
    tmdbRevalidateSeconds: 3600,
    enableImageLazyLoading: true,
  },
};

const VALID_SECTION_TYPES = new Set([
  "spotlight",
  "topten",
  "continue_watching",
  "trending_grid",
  "collection",
]);

function sanitizeSection(section, index) {
  if (!section || typeof section !== "object") return null;
  const type = VALID_SECTION_TYPES.has(section.type)
    ? section.type
    : "trending_grid";
  return {
    id: String(section.id || `${type}-${index}`).slice(0, 64),
    type,
    title: String(section.title || "Untitled Section").slice(0, 80),
    description: String(section.description || "").slice(0, 200),
    visible: section.visible !== false,
    itemLimit: Math.min(Math.max(Number(section.itemLimit) || 10, 1), 40),
    collectionId: section.collectionId
      ? String(section.collectionId).slice(0, 64)
      : undefined,
  };
}

function sanitizeOverrides(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!/^(movie|tv):\d+$/.test(key) || !val || typeof val !== "object") {
      continue;
    }
    result[key] = {
      id: String(key.split(":")[1]),
      mediaType: key.split(":")[0],
      tmdbTitle: String(val.tmdbTitle || "").slice(0, 200),
      customTitle: String(val.customTitle || "").slice(0, 200),
      customOverview: String(val.customOverview || "").slice(0, 2000),
      customPoster: String(val.customPoster || "").slice(0, 500),
      customBackdrop: String(val.customBackdrop || "").slice(0, 500),
      posterPath: String(val.posterPath || "").slice(0, 200),
      backdropPath: String(val.backdropPath || "").slice(0, 200),
      releaseDate: String(val.releaseDate || "").slice(0, 32),
      voteAverage: Number(val.voteAverage) || 0,
      status:
        val.status === "draft" || val.status === "hidden"
          ? val.status
          : "published",
      featured: Boolean(val.featured),
      notes: String(val.notes || "").slice(0, 500),
      syncedAt: val.syncedAt ? String(val.syncedAt).slice(0, 64) : null,
    };
  }
  return result;
}

export function isSafeHttpUrl(url) {
  const s = String(url || "").trim();
  return /^https?:\/\//i.test(s);
}

export function buildDownloadUrl(template, vars = {}) {
  const raw = String(template || "").trim();
  if (!raw || !isSafeHttpUrl(raw)) return "";
  return raw
    .replace(/\{id\}/g, encodeURIComponent(String(vars.id ?? "")))
    .replace(/\{season\}/g, encodeURIComponent(String(vars.season ?? "")))
    .replace(/\{episode\}/g, encodeURIComponent(String(vars.episode ?? "")));
}

export function validateSiteConfig(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { valid: false, error: "Configuration must be an object." };
  }
  const siteName = input.general?.siteName;
  if (siteName !== undefined && String(siteName).trim().length === 0) {
    return { valid: false, error: "Site name cannot be empty." };
  }
  const accent = input.visual?.accentColor;
  if (
    accent !== undefined &&
    !/^#[0-9a-fA-F]{3,8}$/.test(String(accent).trim())
  ) {
    return { valid: false, error: "Accent color must be a valid hex color." };
  }
  const movieDl = input.downloads?.movieUrlTemplate;
  if (movieDl !== undefined && String(movieDl).trim() !== "" && !isSafeHttpUrl(movieDl)) {
    return {
      valid: false,
      error: "Movie download URL template must start with http:// or https://.",
    };
  }
  const tvDl = input.downloads?.tvUrlTemplate;
  if (tvDl !== undefined && String(tvDl).trim() !== "" && !isSafeHttpUrl(tvDl)) {
    return {
      valid: false,
      error: "TV download URL template must start with http:// or https://.",
    };
  }
  const apps = input.downloads?.apps;
  if (apps && typeof apps === "object") {
    for (const [platform, entry] of Object.entries(apps)) {
      const appUrl = entry?.url;
      if (
        appUrl !== undefined &&
        String(appUrl).trim() !== "" &&
        !isSafeHttpUrl(appUrl)
      ) {
        return {
          valid: false,
          error: `${platform} app download URL must start with http:// or https://.`,
        };
      }
    }
  }
  return { valid: true };
}

export function mergeConfig(stored) {
  if (!stored || typeof stored !== "object") {
    return DEFAULT_SITE_CONFIG;
  }

  const rawSections =
    Array.isArray(stored.homepage?.sections) &&
    stored.homepage.sections.length > 0
      ? stored.homepage.sections
          .map((s, i) => sanitizeSection(s, i))
          .filter(Boolean)
      : DEFAULT_SITE_CONFIG.homepage.sections;

  const rawAnnouncement = stored.general?.announcement || {};
  const fallbackAnnEnabled = Boolean(stored.general?.announcementEnabled);
  const fallbackAnnText = stored.general?.announcementText || "";
  const fallbackAnnLink = stored.general?.announcementLink || "";

  const mergedAnnouncement = {
    ...DEFAULT_SITE_CONFIG.general.announcement,
    ...rawAnnouncement,
    enabled:
      rawAnnouncement.enabled !== undefined
        ? Boolean(rawAnnouncement.enabled)
        : fallbackAnnEnabled,
    text:
      rawAnnouncement.text !== undefined
        ? String(rawAnnouncement.text)
        : fallbackAnnText,
    link:
      rawAnnouncement.link !== undefined
        ? String(rawAnnouncement.link)
        : fallbackAnnLink,
    variant: ["info", "promo", "warning", "success"].includes(
      rawAnnouncement.variant,
    )
      ? rawAnnouncement.variant
      : "info",
    displayStyle:
      rawAnnouncement.displayStyle === "modal" ? "modal" : "banner",
    frequency: ["once", "every_visit", "every_third"].includes(
      rawAnnouncement.frequency,
    )
      ? rawAnnouncement.frequency
      : "every_visit",
  };

  return {
    general: {
      ...DEFAULT_SITE_CONFIG.general,
      ...(stored.general || {}),
      announcementEnabled: mergedAnnouncement.enabled,
      announcementText: mergedAnnouncement.text,
      announcementLink: mergedAnnouncement.link,
      announcement: mergedAnnouncement,
      featureFlags: {
        ...DEFAULT_SITE_CONFIG.general.featureFlags,
        ...(stored.general?.featureFlags || {}),
      },
    },
    visual: {
      ...DEFAULT_SITE_CONFIG.visual,
      ...(stored.visual || {}),
      socialLinks: {
        ...DEFAULT_SITE_CONFIG.visual.socialLinks,
        ...(stored.visual?.socialLinks || {}),
      },
    },
    seo: {
      ...DEFAULT_SITE_CONFIG.seo,
      ...(stored.seo || {}),
    },
    homepage: {
      ...DEFAULT_SITE_CONFIG.homepage,
      ...(stored.homepage || {}),
      defaultLayout:
        stored.homepage?.defaultLayout === "editorial" ||
        stored.homepage?.defaultLayout === "netflix"
          ? "editorial"
          : "default",
      allowLayoutSwitch: stored.homepage?.allowLayoutSwitch !== false,
      browseMode:
        stored.homepage?.browseMode === "infinite" ? "infinite" : "pagination",
      allowBrowseModeSwitch: stored.homepage?.allowBrowseModeSwitch !== false,
      features: {
        ...DEFAULT_SITE_CONFIG.homepage.features,
        ...(stored.homepage?.features || {}),
      },
      sections:
        rawSections.length > 0
          ? rawSections
          : DEFAULT_SITE_CONFIG.homepage.sections,
      contentOverrides: sanitizeOverrides(stored.homepage?.contentOverrides),
    },
    player: {
      ...DEFAULT_SITE_CONFIG.player,
      ...(stored.player || {}),
    },
    downloads: {
      ...DEFAULT_SITE_CONFIG.downloads,
      ...(stored.downloads || {}),
      enabled: stored.downloads?.enabled !== false,
      movieEnabled: stored.downloads?.movieEnabled !== false,
      tvEnabled: stored.downloads?.tvEnabled !== false,
      openInNewTab: Boolean(stored.downloads?.openInNewTab),
      providerName: String(
        stored.downloads?.providerName ?? DEFAULT_SITE_CONFIG.downloads.providerName,
      ).slice(0, 60),
      movieUrlTemplate: isSafeHttpUrl(stored.downloads?.movieUrlTemplate)
        ? String(stored.downloads.movieUrlTemplate).trim().slice(0, 500)
        : DEFAULT_SITE_CONFIG.downloads.movieUrlTemplate,
      tvUrlTemplate: isSafeHttpUrl(stored.downloads?.tvUrlTemplate)
        ? String(stored.downloads.tvUrlTemplate).trim().slice(0, 500)
        : DEFAULT_SITE_CONFIG.downloads.tvUrlTemplate,
      modalTitle: String(
        stored.downloads?.modalTitle ?? DEFAULT_SITE_CONFIG.downloads.modalTitle,
      ).slice(0, 80),
      modalNotice: String(stored.downloads?.modalNotice ?? "").slice(0, 300),
      apps: Object.fromEntries(
        Object.entries(DEFAULT_SITE_CONFIG.downloads.apps).map(
          ([platform, defaults]) => {
            const rawApp = stored.downloads?.apps?.[platform] || {};
            const legacyUrl =
              typeof stored.downloads?.[platform] === "string"
                ? stored.downloads[platform]
                : "";
            const candidateUrl =
              rawApp.url !== undefined ? rawApp.url : legacyUrl || defaults.url;
            const safeUrl = isSafeHttpUrl(candidateUrl)
              ? String(candidateUrl).trim().slice(0, 500)
              : "";
            return [
              platform,
              {
                enabled:
                  rawApp.enabled !== undefined
                    ? Boolean(rawApp.enabled)
                    : defaults.enabled,
                label: String(rawApp.label || defaults.label).slice(0, 40),
                format: String(rawApp.format || defaults.format).slice(0, 40),
                url: safeUrl,
                version: String(rawApp.version || "").slice(0, 24),
              },
            ];
          },
        ),
      ),
    },
    performance: {
      ...DEFAULT_SITE_CONFIG.performance,
      ...(stored.performance || {}),
      configCacheTtl: Math.min(
        Math.max(Number(stored.performance?.configCacheTtl) || 3600, 60),
        86400,
      ),
      tmdbRevalidateSeconds: Math.min(
        Math.max(Number(stored.performance?.tmdbRevalidateSeconds) || 3600, 60),
        86400,
      ),
    },
  };
}
