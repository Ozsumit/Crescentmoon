import { NextResponse } from "next/server";
import { getSiteConfig } from "@/lib/site-config";
import { getVideoSources } from "@/lib/video-sources";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const force = searchParams.get("force") === "1";

  try {
    const [siteConfig, movieSources, tvSources] = await Promise.all([
      getSiteConfig(),
      getVideoSources("movie"),
      getVideoSources("tv"),
    ]);

    const payload = {
      movieSources: movieSources || [],
      tvSources: tvSources || [],
      playerDefaults: {
        defaultMovieServer: siteConfig?.player?.defaultMovieServer || "Server 1",
        defaultTvServer: siteConfig?.player?.defaultTvServer || "server 1",
        autoplay: Boolean(siteConfig?.player?.autoplay),
        autoplayNextEpisode: siteConfig?.player?.autoplayNextEpisode !== false,
        introSkipping: Boolean(siteConfig?.player?.introSkipping),
        preferredSubtitleLang: siteConfig?.player?.preferredSubtitleLang || "en",
      },
      homepageDefaults: {
        defaultLayout: siteConfig?.homepage?.defaultLayout || "default",
        allowLayoutSwitch: siteConfig?.homepage?.allowLayoutSwitch !== false,
        browseMode: siteConfig?.homepage?.browseMode || "pagination",
        allowBrowseModeSwitch:
          siteConfig?.homepage?.allowBrowseModeSwitch !== false,
      },
      siteConfig: {
        general: siteConfig?.general,
        visual: siteConfig?.visual,
        homepage: siteConfig?.homepage,
        player: siteConfig?.player,
        downloads: siteConfig?.downloads,
      },
      syncedAt: new Date().toISOString(),
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": force
          ? "no-store"
          : "public, s-maxage=14400, stale-while-revalidate=3600",
      },
    });
  } catch (error) {
    console.error("/api/public/sync error:", error);
    return NextResponse.json(
      { error: "Failed to sync configuration." },
      { status: 500 },
    );
  }
}
