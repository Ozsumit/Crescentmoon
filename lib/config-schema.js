export const DEFAULT_DISCOVERY_CONFIG = {
  moods: {
    eyebrow: "Beyond the Charts",
    title: "What are you in the mood for?",
    subtitle: "Filters tuned to skip the blockbusters you've already seen.",
    items: [
      {
        id: "mind-bending",
        title: "Mind-bending",
        subtitle: "Sci-fi and thrillers that twist your brain",
        icon: "Brain",
        imageUrl: "",
        mediaType: "movie",
        genres: "878,53",
        maxRuntime: 0,
        visible: true,
      },
      {
        id: "feel-good",
        title: "Feel-good",
        subtitle: "Warm comedies and romance",
        icon: "Heart",
        imageUrl: "",
        mediaType: "movie",
        genres: "35,10749",
        maxRuntime: 0,
        visible: true,
      },
      {
        id: "edge-of-seat",
        title: "Edge of your seat",
        subtitle: "Mysteries you can't pause",
        icon: "Zap",
        imageUrl: "",
        mediaType: "tv",
        genres: "9648",
        maxRuntime: 0,
        visible: true,
      },
      {
        id: "epic-adventures",
        title: "Epic adventures",
        subtitle: "Big worlds, bigger journeys",
        icon: "Mountain",
        imageUrl: "",
        mediaType: "movie",
        genres: "12,14",
        maxRuntime: 0,
        visible: true,
      },
      {
        id: "true-stories",
        title: "True stories",
        subtitle: "History, told well",
        icon: "BookOpen",
        imageUrl: "",
        mediaType: "movie",
        genres: "36",
        maxRuntime: 0,
        visible: true,
      },
      {
        id: "crime-noir",
        title: "Crime & noir",
        subtitle: "Heists, cops and killers",
        icon: "Fingerprint",
        imageUrl: "",
        mediaType: "movie",
        genres: "80,53",
        maxRuntime: 0,
        visible: true,
      },
      {
        id: "laugh-out-loud",
        title: "Laugh out loud",
        subtitle: "Pure comedy, no tears",
        icon: "Smile",
        imageUrl: "",
        mediaType: "movie",
        genres: "35",
        maxRuntime: 0,
        visible: true,
      },
      {
        id: "animated",
        title: "Animated",
        subtitle: "Way beyond the kids' section",
        icon: "Sparkles",
        imageUrl: "",
        mediaType: "movie",
        genres: "16",
        maxRuntime: 0,
        visible: true,
      },
      {
        id: "under-100-min",
        title: "Under 100 minutes",
        subtitle: "Great films for short nights",
        icon: "Timer",
        imageUrl: "",
        mediaType: "movie",
        genres: "",
        maxRuntime: 100,
        visible: true,
      },
      {
        id: "documentaries",
        title: "Documentaries",
        subtitle: "Real life, stranger than fiction",
        icon: "Camera",
        imageUrl: "",
        mediaType: "movie",
        genres: "99",
        maxRuntime: 0,
        visible: true,
      },
    ],
  },
  services: {
    eyebrow: "",
    title: "Browse by Service",
    subtitle: "Jump straight into a streaming catalogue.",
    items: [
      { id: "netflix", name: "Netflix", providerId: "8", imageUrl: "", visible: true },
      { id: "disney", name: "Disney+", providerId: "337", imageUrl: "", visible: true },
      { id: "apple-tv", name: "Apple TV+", providerId: "350", imageUrl: "", visible: true },
      { id: "prime", name: "Prime Video", providerId: "9", imageUrl: "", visible: true },
      { id: "max", name: "Max", providerId: "1899", imageUrl: "", visible: true },
      { id: "hulu", name: "Hulu", providerId: "15", imageUrl: "", visible: true },
      { id: "crunchyroll", name: "Crunchyroll", providerId: "283", imageUrl: "", visible: true },
      { id: "history", name: "History", providerId: "238", imageUrl: "", visible: true },
    ],
  },
  world: {
    eyebrow: "Beyond the Charts",
    title: "Around the World",
    subtitle: "What's big right now beyond Hollywood, by original language.",
    items: [
      { id: "ko", name: "Korean", language: "ko", imageUrl: "", visible: true },
      { id: "ja", name: "Japanese", language: "ja", imageUrl: "", visible: true },
      { id: "es", name: "Spanish", language: "es", imageUrl: "", visible: true },
      { id: "fr", name: "French", language: "fr", imageUrl: "", visible: true },
      { id: "hi", name: "Hindi", language: "hi", imageUrl: "", visible: true },
      { id: "it", name: "Italian", language: "it", imageUrl: "", visible: true },
      { id: "de", name: "German", language: "de", imageUrl: "", visible: true },
      { id: "th", name: "Thai", language: "th", imageUrl: "", visible: true },
      { id: "tr", name: "Turkish", language: "tr", imageUrl: "", visible: true },
      { id: "zh", name: "Chinese", language: "zh", imageUrl: "", visible: true },
    ],
  },
  timeMachine: {
    eyebrow: "Beyond the Charts",
    title: "Time Machine",
    subtitle: "The best of each decade, minus the usual suspects.",
    items: [
      { id: "1960s", label: "1960s", startDate: "1960-01-01", endDate: "1969-12-31", imageUrl: "", visible: true },
      { id: "1970s", label: "1970s", startDate: "1970-01-01", endDate: "1979-12-31", imageUrl: "", visible: true },
      { id: "1980s", label: "1980s", startDate: "1980-01-01", endDate: "1989-12-31", imageUrl: "", visible: true },
      { id: "1990s", label: "1990s", startDate: "1990-01-01", endDate: "1999-12-31", imageUrl: "", visible: true },
      { id: "2000s", label: "2000s", startDate: "2000-01-01", endDate: "2009-12-31", imageUrl: "", visible: true },
      { id: "2010s", label: "2010s", startDate: "2010-01-01", endDate: "2019-12-31", imageUrl: "", visible: true },
    ],
  },
  justPremiered: {
    eyebrow: "",
    title: "Just Premiered",
    subtitle: "Series that started in the last three months. Get in early.",
    daysBack: 90,
    itemLimit: 14,
  },
};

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
    changelog: {
      enabled: false,
      version: "1.0.0",
      title: "What's New",
      subtitle: "Recent updates and improvements on Cmoon.",
      badgeLabel: "Update",
      ctaLabel: "Got it",
      autoOpen: true,
      entries: [
        {
          id: "cl-1",
          type: "new", // "new" | "improved" | "fixed"
          title: "Anchored Live Search",
          description:
            "Search results now appear directly below the search bar as you type.",
        },
        {
          id: "cl-2",
          type: "improved",
          title: "Faster Browsing & Favourites",
          description:
            "Redesigned Favourites with search, sorting, and smoother transitions across pages.",
        },
      ],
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
    borderRadius: "default", // "sharp" | "compact" | "default" | "soft"
    sectionSpacing: "default", // "compact" | "default" | "spacious"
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
  navigation: {
    items: [
      {
        id: "nav-home",
        label: "Home",
        href: "/",
        icon: "Home",
        description: "Featured movies and series",
        enabled: true,
        openInNewTab: false,
        children: [],
      },
      {
        id: "nav-movies",
        label: "Movies",
        href: "/movie",
        icon: "Film",
        description: "Browse movies catalog",
        enabled: true,
        openInNewTab: false,
        children: [],
      },
      {
        id: "nav-series",
        label: "Series",
        href: "/series",
        icon: "Tv",
        description: "Browse TV series catalog",
        enabled: true,
        openInNewTab: false,
        children: [],
      },
    ],
  },
  links: {
    items: [
      {
        id: "lnk-about",
        label: "About Crescent",
        url: "/about",
        icon: "Info",
        description: "Learn more about Cmoon",
        category: "footer",
        placement: "footer",
        order: 0,
        enabled: true,
        openInNewTab: false,
      },
      {
        id: "lnk-team",
        label: "The Team",
        url: "/team",
        icon: "Users",
        description: "Meet the people behind Cmoon",
        category: "footer",
        placement: "footer",
        order: 1,
        enabled: true,
        openInNewTab: false,
      },
      {
        id: "lnk-contact",
        label: "Contact",
        url: "/contact",
        icon: "Mail",
        description: "Get in touch",
        category: "contact",
        placement: "footer",
        order: 2,
        enabled: true,
        openInNewTab: false,
      },
      {
        id: "lnk-privacy",
        label: "Privacy Policy",
        url: "/legal/privacy",
        icon: "Shield",
        description: "How we handle data",
        category: "legal",
        placement: "footer",
        order: 3,
        enabled: true,
        openInNewTab: false,
      },
      {
        id: "lnk-terms",
        label: "Terms of Use",
        url: "/legal/terms",
        icon: "FileText",
        description: "Platform terms",
        category: "legal",
        placement: "footer",
        order: 4,
        enabled: true,
        openInNewTab: false,
      },
      {
        id: "lnk-cookies",
        label: "Cookie Policy",
        url: "/legal/cookies",
        icon: "Cookie",
        description: "Cookie usage details",
        category: "legal",
        placement: "footer",
        order: 5,
        enabled: true,
        openInNewTab: false,
      },
    ],
  },
  socialProfiles: {
    items: [
      {
        id: "soc-github",
        platform: "github",
        label: "GitHub",
        url: "https://github.com/ozsumit",
        icon: "Github",
        placement: "footer",
        order: 0,
        enabled: true,
      },
      {
        id: "soc-instagram",
        platform: "instagram",
        label: "Instagram",
        url: "",
        icon: "Instagram",
        placement: "footer",
        order: 1,
        enabled: false,
      },
      {
        id: "soc-facebook",
        platform: "facebook",
        label: "Facebook",
        url: "",
        icon: "Facebook",
        placement: "footer",
        order: 2,
        enabled: false,
      },
      {
        id: "soc-email",
        platform: "email",
        label: "Email",
        url: "mailto:sumitp@sumit.info.np",
        icon: "Mail",
        placement: "footer",
        order: 3,
        enabled: true,
      },
    ],
  },
  team: {
    enabled: false,
    eyebrow: "The Team",
    title: "One mind. Many hats.",
    subtitle: "Built with care for cinema and web performance.",
    description: "",
    layout: "cards", // "cards" | "minimal" | "spotlight"
    columns: 2, // 1 | 2 | 3
    members: [
      {
        id: "member-sumit",
        name: "Sumit Pokhrel",
        role: "Founder / Developer / Designer",
        bio: "I am a solo developer passionate about blending beautiful UI design with high-performance code. Crescent is my love letter to cinema and modern web development.",
        imageUrl: "https://sumit.info.np/sumit.jpg",
        website: "https://sumit.info.np",
        badge: "Founder",
        active: true,
        order: 0,
        socials: {
          github: "https://github.com/ozsumit",
          x: "",
          instagram: "",
          email: "mailto:sumitp@sumit.info.np",
        },
      },
    ],
  },
  footer: {
    description: "The new standard for digital cinema exploration.",
    showSocialLinks: true,
    showMoviePick: true,
    showApps: true,
    showFeedback: true,
    copyrightText: "© {year} VASS INC. / COMSIC",
    contactEmail: "",
    contactNote: "",
    customContent: "",
    watermarkText: "CRESCENT",
    columns: [
      {
        id: "col-discover",
        title: "Discover",
        links: [
          { id: "fl-1", label: "Now Playing", href: "/#movies", openInNewTab: false },
          { id: "fl-2", label: "Trending TV", href: "/#series", openInNewTab: false },
          { id: "fl-3", label: "Top Rated", href: "/#top-rated", openInNewTab: false },
          { id: "fl-4", label: "Upcoming", href: "/#upcoming", openInNewTab: false },
        ],
      },
      {
        id: "col-studio",
        title: "Studio",
        links: [
          { id: "fl-5", label: "About Crescent", href: "/about", openInNewTab: false },
          { id: "fl-6", label: "The Team", href: "/team", openInNewTab: false },
          { id: "fl-7", label: "Careers", href: "/careers", openInNewTab: false },
          { id: "fl-8", label: "Press Kit", href: "/press", openInNewTab: false },
        ],
      },
      {
        id: "col-legal",
        title: "Legal",
        links: [
          { id: "fl-9", label: "Privacy Policy", href: "/legal/privacy", openInNewTab: false },
          { id: "fl-10", label: "Terms of Use", href: "/legal/terms", openInNewTab: false },
          { id: "fl-11", label: "Cookie Policy", href: "/legal/cookies", openInNewTab: false },
        ],
      },
    ],
    legalLinks: [
      { id: "ll-privacy", label: "Privacy", href: "/legal/privacy" },
      { id: "ll-terms", label: "Terms", href: "/legal/terms" },
    ],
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
    cardStyle: "overlay", // "overlay" | "editorial" | "minimal" | "glass"
    gridDensity: "comfortable", // "compact" | "comfortable" | "spacious"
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
        itemLimit: 10,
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
      {
        id: "moods",
        type: "moods",
        title: "What are you in the mood for?",
        description: "Beyond the Charts",
        visible: true,
        itemLimit: 10,
      },
      {
        id: "services",
        type: "services",
        title: "Browse by Service",
        description: "Jump straight into a streaming catalogue.",
        visible: true,
        itemLimit: 8,
      },
      {
        id: "world",
        type: "world",
        title: "Around the World",
        description: "Beyond the Charts",
        visible: true,
        itemLimit: 10,
      },
      {
        id: "time-machine",
        type: "time_machine",
        title: "Time Machine",
        description: "Beyond the Charts",
        visible: true,
        itemLimit: 6,
      },
      {
        id: "just-premiered",
        type: "just_premiered",
        title: "Just Premiered",
        description: "Series that started in the last three months. Get in early.",
        visible: true,
        itemLimit: 14,
      },
      {
        id: "team",
        type: "team",
        title: "The Team",
        description: "Meet the people behind Cmoon.",
        visible: false,
        itemLimit: 6,
      },
    ],
    discovery: DEFAULT_DISCOVERY_CONFIG,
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
  "moods",
  "services",
  "world",
  "time_machine",
  "just_premiered",
  "team",
]);

function sanitizeSafeLinkUrl(url) {
  const s = String(url || "").trim().slice(0, 500);
  if (!s) return "";
  if (s.startsWith("/") || s.startsWith("#")) return s;
  if (/^(https?:|mailto:|tel:)/i.test(s)) return s;
  return "";
}

function sanitizeNavigationConfig(raw) {
  const base = DEFAULT_SITE_CONFIG.navigation;
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.items)) {
    return base;
  }
  const items = raw.items
    .filter((item) => item && typeof item === "object")
    .slice(0, 20)
    .map((item, idx) => ({
      id: String(item.id || `nav-${idx}`).slice(0, 64),
      label: String(item.label || "Link").slice(0, 48),
      href: sanitizeSafeLinkUrl(item.href) || "/",
      icon: String(item.icon || "Link2").slice(0, 32),
      description: String(item.description || "").slice(0, 120),
      enabled: item.enabled !== false,
      openInNewTab: Boolean(item.openInNewTab),
      children: Array.isArray(item.children)
        ? item.children
            .filter((c) => c && typeof c === "object")
            .slice(0, 12)
            .map((c, cIdx) => ({
              id: String(c.id || `nav-${idx}-c-${cIdx}`).slice(0, 64),
              label: String(c.label || "Item").slice(0, 48),
              href: sanitizeSafeLinkUrl(c.href) || "/",
              icon: String(c.icon || "Link2").slice(0, 32),
              description: String(c.description || "").slice(0, 120),
              enabled: c.enabled !== false,
              openInNewTab: Boolean(c.openInNewTab),
            }))
        : [],
    }));
  return { items: items.length > 0 ? items : base.items };
}

function sanitizeLinksConfig(raw) {
  const base = DEFAULT_SITE_CONFIG.links;
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.items)) {
    return base;
  }
  const validCategories = new Set([
    "social",
    "header",
    "footer",
    "community",
    "contact",
    "legal",
    "support",
    "external",
    "custom",
  ]);
  const validPlacements = new Set([
    "header",
    "footer",
    "footer_bottom",
    "mobile_menu",
    "contact",
    "team",
    "global",
  ]);
  return {
    items: raw.items
      .filter((item) => item && typeof item === "object")
      .slice(0, 100)
      .map((item, idx) => ({
        id: String(item.id || `lnk-${idx}`).slice(0, 64),
        label: String(item.label || "Untitled Link").slice(0, 80),
        url: sanitizeSafeLinkUrl(item.url),
        icon: String(item.icon || "Link2").slice(0, 32),
        description: String(item.description || "").slice(0, 160),
        category: validCategories.has(item.category) ? item.category : "custom",
        placement: validPlacements.has(item.placement)
          ? item.placement
          : "footer",
        order: Number.isFinite(Number(item.order)) ? Number(item.order) : idx,
        enabled: item.enabled !== false,
        openInNewTab: Boolean(item.openInNewTab),
      })),
  };
}

function sanitizeSocialProfilesConfig(raw) {
  const base = DEFAULT_SITE_CONFIG.socialProfiles;
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.items)) {
    return base;
  }
  const validPlatforms = new Set([
    "discord",
    "instagram",
    "x",
    "facebook",
    "youtube",
    "tiktok",
    "github",
    "reddit",
    "telegram",
    "whatsapp",
    "email",
    "custom",
  ]);
  return {
    items: raw.items
      .filter((item) => item && typeof item === "object")
      .slice(0, 40)
      .map((item, idx) => ({
        id: String(item.id || `soc-${idx}`).slice(0, 64),
        platform: validPlatforms.has(item.platform) ? item.platform : "custom",
        label: String(item.label || "Social").slice(0, 60),
        url: sanitizeSafeLinkUrl(item.url),
        icon: String(item.icon || "Globe").slice(0, 32),
        placement: String(item.placement || "footer").slice(0, 32),
        order: Number.isFinite(Number(item.order)) ? Number(item.order) : idx,
        enabled: item.enabled !== false,
      })),
  };
}

function sanitizeTeamConfig(raw) {
  const base = DEFAULT_SITE_CONFIG.team;
  if (!raw || typeof raw !== "object") {
    return base;
  }
  const members = Array.isArray(raw.members)
    ? raw.members
        .filter((m) => m && typeof m === "object")
        .slice(0, 50)
        .map((m, idx) => ({
          id: String(m.id || `member-${idx}`).slice(0, 64),
          name: String(m.name || "Team Member").slice(0, 80),
          role: String(m.role || "").slice(0, 100),
          bio: String(m.bio || "").slice(0, 800),
          imageUrl: sanitizeImageUrl(m.imageUrl),
          website: sanitizeSafeLinkUrl(m.website),
          badge: String(m.badge || "").slice(0, 32),
          active: m.active !== false,
          order: Number.isFinite(Number(m.order)) ? Number(m.order) : idx,
          socials: {
            github: sanitizeSafeLinkUrl(m.socials?.github),
            x: sanitizeSafeLinkUrl(m.socials?.x),
            instagram: sanitizeSafeLinkUrl(m.socials?.instagram),
            email: sanitizeSafeLinkUrl(m.socials?.email),
          },
        }))
    : base.members;

  return {
    enabled: Boolean(raw.enabled),
    eyebrow: String(raw.eyebrow ?? base.eyebrow).slice(0, 60),
    title: String(raw.title ?? base.title).slice(0, 100),
    subtitle: String(raw.subtitle ?? base.subtitle).slice(0, 200),
    description: String(raw.description ?? base.description).slice(0, 400),
    layout: ["cards", "minimal", "spotlight"].includes(raw.layout)
      ? raw.layout
      : base.layout,
    columns: [1, 2, 3].includes(Number(raw.columns)) ? Number(raw.columns) : 2,
    members,
  };
}

function sanitizeFooterConfig(raw, fallbackTagline = "") {
  const base = DEFAULT_SITE_CONFIG.footer;
  if (!raw || typeof raw !== "object") {
    return {
      ...base,
      description: fallbackTagline || base.description,
    };
  }
  const columns = Array.isArray(raw.columns)
    ? raw.columns
        .filter((c) => c && typeof c === "object")
        .slice(0, 6)
        .map((c, idx) => ({
          id: String(c.id || `col-${idx}`).slice(0, 64),
          title: String(c.title || "Links").slice(0, 40),
          links: Array.isArray(c.links)
            ? c.links
                .filter((l) => l && typeof l === "object")
                .slice(0, 12)
                .map((l, lIdx) => ({
                  id: String(l.id || `fl-${idx}-${lIdx}`).slice(0, 64),
                  label: String(l.label || "Link").slice(0, 60),
                  href: sanitizeSafeLinkUrl(l.href) || "#",
                  openInNewTab: Boolean(l.openInNewTab),
                }))
            : [],
        }))
    : base.columns;

  const legalLinks = Array.isArray(raw.legalLinks)
    ? raw.legalLinks
        .filter((l) => l && typeof l === "object")
        .slice(0, 8)
        .map((l, idx) => ({
          id: String(l.id || `ll-${idx}`).slice(0, 64),
          label: String(l.label || "Legal").slice(0, 40),
          href: sanitizeSafeLinkUrl(l.href) || "#",
        }))
    : base.legalLinks;

  return {
    description: String(raw.description ?? (fallbackTagline || base.description)).slice(0, 240),
    showSocialLinks: raw.showSocialLinks !== false,
    showMoviePick: raw.showMoviePick !== false,
    showApps: raw.showApps !== false,
    showFeedback: raw.showFeedback !== false,
    copyrightText: String(raw.copyrightText ?? base.copyrightText).slice(0, 120),
    contactEmail: String(raw.contactEmail ?? "").slice(0, 120),
    contactNote: String(raw.contactNote ?? "").slice(0, 240),
    customContent: String(raw.customContent ?? "").slice(0, 500),
    watermarkText: String(raw.watermarkText ?? base.watermarkText).slice(0, 24),
    columns,
    legalLinks,
  };
}

function sanitizeImageUrl(url) {
  const s = String(url || "").trim().slice(0, 500);
  if (!s) return "";
  if (s.startsWith("/") || /^https?:\/\//i.test(s)) return s;
  return "";
}

function sanitizeDiscoveryConfig(raw) {
  const base = DEFAULT_DISCOVERY_CONFIG;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return base;
  }

  const sanitizeMoods = (list) => {
    if (!Array.isArray(list) || list.length === 0) return base.moods.items;
    return list
      .filter((item) => item && typeof item === "object")
      .slice(0, 24)
      .map((item, idx) => ({
        id: String(item.id || `mood-${idx}`).slice(0, 64),
        title: String(item.title || "Mood").slice(0, 60),
        subtitle: String(item.subtitle || "").slice(0, 120),
        icon: String(item.icon || "Sparkles").slice(0, 32),
        imageUrl: sanitizeImageUrl(item.imageUrl),
        mediaType: item.mediaType === "tv" ? "tv" : "movie",
        genres: String(item.genres || "").replace(/[^0-9,]/g, "").slice(0, 64),
        maxRuntime: Math.min(Math.max(Number(item.maxRuntime) || 0, 0), 300),
        visible: item.visible !== false,
      }));
  };

  const sanitizeServices = (list) => {
    if (!Array.isArray(list) || list.length === 0) return base.services.items;
    return list
      .filter((item) => item && typeof item === "object")
      .slice(0, 24)
      .map((item, idx) => ({
        id: String(item.id || `svc-${idx}`).slice(0, 64),
        name: String(item.name || "Service").slice(0, 48),
        providerId: String(item.providerId || "").replace(/[^0-9|]/g, "").slice(0, 32),
        imageUrl: sanitizeImageUrl(item.imageUrl),
        visible: item.visible !== false,
      }));
  };

  const sanitizeWorld = (list) => {
    if (!Array.isArray(list) || list.length === 0) return base.world.items;
    return list
      .filter((item) => item && typeof item === "object")
      .slice(0, 24)
      .map((item, idx) => ({
        id: String(item.id || `lang-${idx}`).slice(0, 64),
        name: String(item.name || "Language").slice(0, 48),
        language: String(item.language || "en").replace(/[^a-zA-Z-]/g, "").slice(0, 8),
        imageUrl: sanitizeImageUrl(item.imageUrl),
        visible: item.visible !== false,
      }));
  };

  const sanitizeTimeMachine = (list) => {
    if (!Array.isArray(list) || list.length === 0) return base.timeMachine.items;
    return list
      .filter((item) => item && typeof item === "object")
      .slice(0, 16)
      .map((item, idx) => ({
        id: String(item.id || `decade-${idx}`).slice(0, 64),
        label: String(item.label || "Decade").slice(0, 32),
        startDate: /^\d{4}-\d{2}-\d{2}$/.test(String(item.startDate || ""))
          ? String(item.startDate)
          : "2000-01-01",
        endDate: /^\d{4}-\d{2}-\d{2}$/.test(String(item.endDate || ""))
          ? String(item.endDate)
          : "2009-12-31",
        imageUrl: sanitizeImageUrl(item.imageUrl),
        visible: item.visible !== false,
      }));
  };

  const rawMoods = raw.moods || {};
  const rawServices = raw.services || {};
  const rawWorld = raw.world || {};
  const rawTime = raw.timeMachine || {};
  const rawPrem = raw.justPremiered || {};

  return {
    moods: {
      eyebrow:
        rawMoods.eyebrow !== undefined
          ? String(rawMoods.eyebrow).slice(0, 60)
          : base.moods.eyebrow,
      title: String(rawMoods.title || base.moods.title).slice(0, 80),
      subtitle:
        rawMoods.subtitle !== undefined
          ? String(rawMoods.subtitle).slice(0, 160)
          : base.moods.subtitle,
      items: sanitizeMoods(rawMoods.items),
    },
    services: {
      eyebrow:
        rawServices.eyebrow !== undefined
          ? String(rawServices.eyebrow).slice(0, 60)
          : base.services.eyebrow,
      title: String(rawServices.title || base.services.title).slice(0, 80),
      subtitle:
        rawServices.subtitle !== undefined
          ? String(rawServices.subtitle).slice(0, 160)
          : base.services.subtitle,
      items: sanitizeServices(rawServices.items),
    },
    world: {
      eyebrow:
        rawWorld.eyebrow !== undefined
          ? String(rawWorld.eyebrow).slice(0, 60)
          : base.world.eyebrow,
      title: String(rawWorld.title || base.world.title).slice(0, 80),
      subtitle:
        rawWorld.subtitle !== undefined
          ? String(rawWorld.subtitle).slice(0, 160)
          : base.world.subtitle,
      items: sanitizeWorld(rawWorld.items),
    },
    timeMachine: {
      eyebrow:
        rawTime.eyebrow !== undefined
          ? String(rawTime.eyebrow).slice(0, 60)
          : base.timeMachine.eyebrow,
      title: String(rawTime.title || base.timeMachine.title).slice(0, 80),
      subtitle:
        rawTime.subtitle !== undefined
          ? String(rawTime.subtitle).slice(0, 160)
          : base.timeMachine.subtitle,
      items: sanitizeTimeMachine(rawTime.items),
    },
    justPremiered: {
      eyebrow:
        rawPrem.eyebrow !== undefined
          ? String(rawPrem.eyebrow).slice(0, 60)
          : base.justPremiered.eyebrow,
      title: String(rawPrem.title || base.justPremiered.title).slice(0, 80),
      subtitle:
        rawPrem.subtitle !== undefined
          ? String(rawPrem.subtitle).slice(0, 160)
          : base.justPremiered.subtitle,
      daysBack: Math.min(Math.max(Number(rawPrem.daysBack) || 90, 7), 365),
      itemLimit: Math.min(Math.max(Number(rawPrem.itemLimit) || 14, 4), 30),
    },
  };
}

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

  const existingSectionTypes = new Set(rawSections.map((s) => s.type));
  const missingBuiltInDiscovery = DEFAULT_SITE_CONFIG.homepage.sections.filter(
    (s) =>
      ["moods", "services", "world", "time_machine", "just_premiered"].includes(
        s.type,
      ) && !existingSectionTypes.has(s.type),
  );
  const mergedSections =
    rawSections.length > 0
      ? [...rawSections, ...missingBuiltInDiscovery]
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

  const rawChangelog = stored.general?.changelog || {};
  const defaultChangelog = DEFAULT_SITE_CONFIG.general.changelog;
  const mergedChangelog = {
    enabled: Boolean(rawChangelog.enabled ?? defaultChangelog.enabled),
    version: String(rawChangelog.version ?? defaultChangelog.version).trim().slice(0, 32) || "1.0.0",
    title: String(rawChangelog.title ?? defaultChangelog.title).slice(0, 80),
    subtitle: String(rawChangelog.subtitle ?? defaultChangelog.subtitle).slice(0, 200),
    badgeLabel: String(rawChangelog.badgeLabel ?? defaultChangelog.badgeLabel).slice(0, 24),
    ctaLabel: String(rawChangelog.ctaLabel ?? defaultChangelog.ctaLabel).slice(0, 32) || "Got it",
    autoOpen:
      rawChangelog.autoOpen !== undefined
        ? Boolean(rawChangelog.autoOpen)
        : defaultChangelog.autoOpen,
    entries: Array.isArray(rawChangelog.entries)
      ? rawChangelog.entries
          .filter((e) => e && typeof e === "object")
          .slice(0, 30)
          .map((e, idx) => ({
            id: String(e.id || `cl-${idx}`).slice(0, 64),
            type: ["new", "improved", "fixed"].includes(e.type) ? e.type : "new",
            title: String(e.title || "").slice(0, 100),
            description: String(e.description || "").slice(0, 300),
          }))
      : defaultChangelog.entries,
  };

  return {
    general: {
      ...DEFAULT_SITE_CONFIG.general,
      ...(stored.general || {}),
      announcementEnabled: mergedAnnouncement.enabled,
      announcementText: mergedAnnouncement.text,
      announcementLink: mergedAnnouncement.link,
      announcement: mergedAnnouncement,
      changelog: mergedChangelog,
      featureFlags: {
        ...DEFAULT_SITE_CONFIG.general.featureFlags,
        ...(stored.general?.featureFlags || {}),
      },
    },
    visual: {
      ...DEFAULT_SITE_CONFIG.visual,
      ...(stored.visual || {}),
      borderRadius: ["sharp", "compact", "default", "soft"].includes(
        stored.visual?.borderRadius,
      )
        ? stored.visual.borderRadius
        : "default",
      sectionSpacing: ["compact", "default", "spacious"].includes(
        stored.visual?.sectionSpacing,
      )
        ? stored.visual.sectionSpacing
        : "default",
      socialLinks: {
        ...DEFAULT_SITE_CONFIG.visual.socialLinks,
        ...(stored.visual?.socialLinks || {}),
      },
    },
    navigation: sanitizeNavigationConfig(stored.navigation),
    links: sanitizeLinksConfig(stored.links),
    socialProfiles: sanitizeSocialProfilesConfig(stored.socialProfiles),
    team: sanitizeTeamConfig(stored.team),
    footer: sanitizeFooterConfig(
      stored.footer,
      stored.visual?.footerTagline || "",
    ),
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
      cardStyle: ["overlay", "editorial", "minimal", "glass"].includes(
        stored.homepage?.cardStyle,
      )
        ? stored.homepage.cardStyle
        : "overlay",
      gridDensity: ["compact", "comfortable", "spacious"].includes(
        stored.homepage?.gridDensity,
      )
        ? stored.homepage.gridDensity
        : "comfortable",
      features: {
        ...DEFAULT_SITE_CONFIG.homepage.features,
        ...(stored.homepage?.features || {}),
      },
      sections: mergedSections,
      discovery: sanitizeDiscoveryConfig(stored.homepage?.discovery),
      contentOverrides: sanitizeOverrides(stored.homepage?.contentOverrides),
    },
    player: {
      ...DEFAULT_SITE_CONFIG.player,
      ...(stored.player || {}),
    },
    downloads: {
      ...DEFAULT_SITE_CONFIG.downloads,
      ...(stored.downloads || {}),
      enabled:
        stored.downloads?.enabled !== undefined
          ? Boolean(stored.downloads.enabled)
          : DEFAULT_SITE_CONFIG.downloads.enabled,
      movieEnabled:
        stored.downloads?.movieEnabled !== undefined
          ? Boolean(stored.downloads.movieEnabled)
          : DEFAULT_SITE_CONFIG.downloads.movieEnabled,
      tvEnabled:
        stored.downloads?.tvEnabled !== undefined
          ? Boolean(stored.downloads.tvEnabled)
          : DEFAULT_SITE_CONFIG.downloads.tvEnabled,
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
