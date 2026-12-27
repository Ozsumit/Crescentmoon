import { sql } from "@/lib/db";
import { recordMetric } from "@/lib/metrics";
import { unstable_cache, revalidateTag, revalidatePath } from "next/cache";

export const DEFAULT_SITE_CONFIG = {
  general: {
    siteName: "Crescent Moon",
    shortName: "Cmoon",
    siteDescription:
      "Stream movies and TV shows online in HD quality on Cmoon. Fast, responsive and entertainment-focused streaming platform.",
    seoTitleTemplate: "%s | Cmoon",
    maintenanceMode: false,
    maintenanceMessage:
      "Crescent Moon is undergoing scheduled maintenance. Please check back shortly.",
    announcementEnabled: false,
    announcementText: "",
    announcementLink: "",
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
  homepage: {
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
  },
  player: {
    autoplay: false,
    autoplayNextEpisode: true,
    introSkipping: false,
    defaultMovieServer: "Server 1",
    defaultTvServer: "server 1",
  },
};

function mergeConfig(stored) {
  if (!stored || typeof stored !== "object") {
    return DEFAULT_SITE_CONFIG;
  }
  return {
    general: {
      ...DEFAULT_SITE_CONFIG.general,
      ...(stored.general || {}),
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
    homepage: {
      ...DEFAULT_SITE_CONFIG.homepage,
      ...(stored.homepage || {}),
      sections:
        Array.isArray(stored.homepage?.sections) &&
        stored.homepage.sections.length > 0
          ? stored.homepage.sections
          : DEFAULT_SITE_CONFIG.homepage.sections,
    },
    player: {
      ...DEFAULT_SITE_CONFIG.player,
      ...(stored.player || {}),
    },
  };
}

async function fetchSiteConfigFromDb() {
  if (!process.env.DATABASE_URL) {
    return DEFAULT_SITE_CONFIG;
  }
  try {
    const rows = await sql`
      SELECT config
      FROM "SiteConfig"
      WHERE id = 'default'
      LIMIT 1
    `;
    if (!rows || rows.length === 0) {
      return DEFAULT_SITE_CONFIG;
    }
    return mergeConfig(rows[0].config);
  } catch (error) {
    // Gracefully fall back if SiteConfig table hasn't been created yet
    return DEFAULT_SITE_CONFIG;
  }
}

const getCachedSiteConfig = unstable_cache(
  async () => fetchSiteConfigFromDb(),
  ["site-config-default"],
  {
    tags: ["site-config"],
    revalidate: 3600,
  },
);

export async function getSiteConfig() {
  recordMetric("configCacheHits", 1);
  return await getCachedSiteConfig();
}

export async function saveSiteConfig(nextConfig) {
  const merged = mergeConfig(nextConfig);

  await sql`
    CREATE TABLE IF NOT EXISTS "SiteConfig" (
      id TEXT PRIMARY KEY,
      config JSONB NOT NULL,
      "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    INSERT INTO "SiteConfig" (id, config, "updatedAt")
    VALUES ('default', ${JSON.stringify(merged)}::jsonb, NOW())
    ON CONFLICT (id) DO UPDATE
    SET config = EXCLUDED.config,
        "updatedAt" = NOW()
  `;

  revalidateTag("site-config");
  revalidatePath("/", "layout");
  revalidatePath("/abmin");
  return merged;
}
