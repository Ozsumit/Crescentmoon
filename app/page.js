import SpotlightCarousel from "@/components/display/carausel";
import TopTen from "@/components/display/TopTen";
import HomeDisplay from "@/components/display/HomeDisplay";
import HomeCards from "@/components/display/HomeCard";
import ContinueWatching from "@/components/continuewatching";
import RecommendedMovies from "@/components/recommended";
import AdblockerModal from "@/components/adblockmodel";
import HomepageClientShell from "@/components/display/HomepageClientShell";
import TeamShowcase from "@/components/TeamShowcase";
import {
  MoodSection,
  ServiceBrowseSection,
  AroundWorldSection,
  TimeMachineSection,
  JustPremieredSection,
} from "@/components/display/DiscoverySections";
import {
  getTrendingAll,
  getTopRatedMovies,
  getJustPremieredSeries,
  tmdbFetch,
} from "@/lib/tmdb";
import { hydrateDiscoveryData } from "@/lib/discovery-artwork";
import { getSiteConfig } from "@/lib/site-config";

export const revalidate = 300;

function applyContentOverrides(items, overrides = {}, hiddenIds = new Set()) {
  return (items || [])
    .filter((item) => {
      const idStr = String(item.id);
      if (hiddenIds.has(idStr)) return false;
      const mt = item.media_type === "tv" ? "tv" : "movie";
      const ov = overrides[`${mt}:${idStr}`];
      if (ov && (ov.status === "hidden" || ov.status === "draft")) {
        return false;
      }
      return true;
    })
    .map((item) => {
      const idStr = String(item.id);
      const mt = item.media_type === "tv" ? "tv" : "movie";
      const ov = overrides[`${mt}:${idStr}`];
      if (!ov) return item;
      return {
        ...item,
        title: ov.customTitle || item.title,
        name: ov.customTitle || item.name,
        overview: ov.customOverview || item.overview,
        poster_path: ov.customPoster || item.poster_path,
        backdrop_path: ov.customBackdrop || item.backdrop_path,
      };
    });
}

async function fetchCuratedIds(entries = []) {
  if (!Array.isArray(entries) || entries.length === 0) return [];
  const results = await Promise.all(
    entries.slice(0, 15).map(async (entry) => {
      const mediaType = entry.mediaType === "tv" ? "tv" : "movie";
      const id = String(entry.id || "").replace(/[^0-9]/g, "");
      if (!id) return null;
      try {
        const data = await tmdbFetch(`/${mediaType}/${id}`, {}, 3600);
        return { ...data, media_type: mediaType };
      } catch {
        return null;
      }
    }),
  );
  return results.filter(Boolean);
}

function parseCollectionTokens(str) {
  return String(str || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((token) => {
      if (token.includes(":")) {
        const [mt, id] = token.split(":");
        return {
          mediaType: mt.trim() === "tv" ? "tv" : "movie",
          id: id.trim(),
        };
      }
      return { mediaType: "movie", id: token };
    })
    .filter((e) => /^\d+$/.test(e.id));
}

export default async function Home() {
  const [siteConfig, trending, topRatedRaw] = await Promise.all([
    getSiteConfig(),
    getTrendingAll("day", 1),
    getTopRatedMovies(1).catch(() => []),
  ]);

  const homepage = siteConfig?.homepage || {};
  const features = homepage.features || {};
  const overrides = homepage.contentOverrides || {};
  const hiddenIds = new Set(
    (homepage.hiddenTmdbIds || []).map((id) => String(id)),
  );

  const filteredTrending = applyContentOverrides(
    trending || [],
    overrides,
    hiddenIds,
  );
  const filteredTopRated = applyContentOverrides(
    (topRatedRaw || []).map((m) => ({ ...m, media_type: "movie" })),
    overrides,
    hiddenIds,
  );

  const sections = (homepage.sections || []).filter((s) => s.visible !== false);
  const discovery = homepage.discovery || {};
  const visibleTypes = new Set(sections.map((s) => s.type));

  const [discoveryArtwork, premieredRaw] = await Promise.all([
    hydrateDiscoveryData(discovery, visibleTypes),
    visibleTypes.has("just_premiered")
      ? getJustPremieredSeries(discovery?.justPremiered?.daysBack || 90, 1)
      : Promise.resolve([]),
  ]);
  const filteredPremiered = applyContentOverrides(
    premieredRaw || [],
    overrides,
    hiddenIds,
  );

  const hasSpotlightSection = sections.some((s) => s.type === "spotlight");
  const spotlightIds = homepage.spotlightIds || [];
  let initialSpotlights = null;
  if (hasSpotlightSection && spotlightIds.length > 0) {
    const fetched = await fetchCuratedIds(spotlightIds);
    const overridden = applyContentOverrides(fetched, overrides, hiddenIds);
    if (overridden.length > 0) {
      initialSpotlights = overridden;
    }
  }

  const collectionMap = new Map();
  const manualCollections = homepage.manualCollections || [];
  const collectionSections = sections.filter(
    (s) => s.type === "collection" && s.collectionId,
  );
  if (collectionSections.length > 0) {
    await Promise.all(
      collectionSections.map(async (sec) => {
        const col = manualCollections.find((c) => c.id === sec.collectionId);
        if (!col) return;
        const tokens = parseCollectionTokens(col.tmdbIds);
        const items = await fetchCuratedIds(tokens);
        collectionMap.set(
          sec.id,
          applyContentOverrides(items, overrides, hiddenIds).slice(
            0,
            sec.itemLimit || 12,
          ),
        );
      }),
    );
  }

  const enableContinueWatching =
    siteConfig?.general?.featureFlags?.enableContinueWatching !== false;
  const enableAdNotice =
    siteConfig?.general?.featureFlags?.enableAdNotice !== false;

  const trendingIndex = sections.findIndex((s) => s.type === "trending_grid");

  const renderSection = (section) => {
    switch (section.type) {
      case "spotlight":
        return (
          <SpotlightCarousel
            key={section.id}
            initialSpotlights={
              initialSpotlights
                ? initialSpotlights.slice(0, section.itemLimit || 10)
                : null
            }
            showTrailers={features.showHeroTrailers !== false}
            autoPlay={features.heroAutoplay !== false}
          />
        );

      case "topten":
        return (
          <TopTen
            key={section.id}
            initialData={filteredTrending}
            title={section.title}
            description={section.description}
            itemLimit={section.itemLimit || 10}
            showRatings={features.showRatings !== false}
          />
        );

      case "continue_watching":
        if (!enableContinueWatching) return null;
        return (
          <div
            key={section.id}
            className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12 lg:px-16 py-8 sm:py-10"
          >
            <ContinueWatching />
          </div>
        );

      case "trending_grid":
        return (
          <HomeDisplay
            key={section.id}
            initialData={filteredTrending.slice(0, section.itemLimit || 20)}
            hideContinueWatching={true}
            defaultBrowseMode={homepage.browseMode || "pagination"}
            allowBrowseModeSwitch={homepage.allowBrowseModeSwitch !== false}
          />
        );

      case "collection": {
        const items = collectionMap.get(section.id) || [];
        if (items.length === 0) return null;
        return (
          <section
            key={section.id}
            className="w-full max-w-[1600px] mx-auto py-8 sm:py-10 px-4 sm:px-6 md:px-12 lg:px-16"
          >
            <div className="border-b border-border/70 pb-4 mb-6 space-y-1">
              {section.description && (
                <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-primary/80">
                  {section.description}
                </p>
              )}
              <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-foreground leading-tight">
                {section.title}
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4 md:gap-5">
              {items.map((item) => (
                <HomeCards
                  key={`${item.media_type}-${item.id}`}
                  MovieCard={item}
                  showRating={features.showRatings !== false}
                />
              ))}
            </div>
          </section>
        );
      }

      case "moods":
        return (
          <MoodSection
            key={section.id}
            eyebrow={discovery?.moods?.eyebrow}
            title={discovery?.moods?.title || section.title}
            subtitle={discovery?.moods?.subtitle}
            items={discoveryArtwork.moods.slice(0, section.itemLimit || 10)}
          />
        );

      case "services":
        return (
          <ServiceBrowseSection
            key={section.id}
            eyebrow={discovery?.services?.eyebrow}
            title={discovery?.services?.title || section.title}
            subtitle={discovery?.services?.subtitle}
            items={discoveryArtwork.services}
          />
        );

      case "world":
        return (
          <AroundWorldSection
            key={section.id}
            eyebrow={discovery?.world?.eyebrow}
            title={discovery?.world?.title || section.title}
            subtitle={discovery?.world?.subtitle}
            items={discoveryArtwork.world.slice(0, section.itemLimit || 10)}
          />
        );

      case "time_machine":
        return (
          <TimeMachineSection
            key={section.id}
            eyebrow={discovery?.timeMachine?.eyebrow}
            title={discovery?.timeMachine?.title || section.title}
            subtitle={discovery?.timeMachine?.subtitle}
            items={discoveryArtwork.timeMachine.slice(0, section.itemLimit || 6)}
          />
        );

      case "just_premiered":
        return (
          <JustPremieredSection
            key={section.id}
            eyebrow={discovery?.justPremiered?.eyebrow}
            title={discovery?.justPremiered?.title || section.title}
            subtitle={discovery?.justPremiered?.subtitle}
            items={filteredPremiered.slice(
              0,
              discovery?.justPremiered?.itemLimit || section.itemLimit || 14,
            )}
            showRatings={features.showRatings !== false}
          />
        );

      case "team":
        if (!siteConfig?.team?.enabled) return null;
        return (
          <section
            key={section.id}
            className="w-full max-w-[1600px] mx-auto py-10 sm:py-14 px-4 sm:px-6 md:px-12 lg:px-16"
          >
            <TeamShowcase team={siteConfig.team} compact />
          </section>
        );

      default:
        return null;
    }
  };

  const beforeTrendingSections =
    trendingIndex >= 0
      ? sections.slice(0, trendingIndex).map(renderSection)
      : sections.map(renderSection);

  const trendingSection =
    trendingIndex >= 0 ? renderSection(sections[trendingIndex]) : null;

  const afterTrendingSections = (
    <>
      {trendingIndex >= 0 &&
        sections.slice(trendingIndex + 1).map(renderSection)}

      {features.showTopRatedRow !== false && filteredTopRated.length > 0 && (
        <section className="w-full max-w-[1600px] mx-auto py-8 sm:py-10 px-4 sm:px-6 md:px-12 lg:px-16">
          <div className="border-b border-border/70 pb-4 mb-6 space-y-1">
            <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-primary/80">
              Critically Acclaimed
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-foreground leading-tight">
              Top Rated Movies
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4 md:gap-5">
            {filteredTopRated.slice(0, 12).map((item) => (
              <HomeCards
                key={`top-${item.id}`}
                MovieCard={item}
                showRating={features.showRatings !== false}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );

  const editorialCollections = collectionSections
    .map((sec) => ({
      id: sec.id,
      title: sec.title,
      description: sec.description,
      items: collectionMap.get(sec.id) || [],
    }))
    .filter((c) => c.items.length > 0);

  return (
    <div className="m-0 bg-background text-foreground h-auto">
      <HomepageClientShell
        defaultLayout={homepage.defaultLayout || "default"}
        allowLayoutSwitch={homepage.allowLayoutSwitch !== false}
        defaultBrowseMode={homepage.browseMode || "pagination"}
        allowBrowseModeSwitch={homepage.allowBrowseModeSwitch !== false}
        defaultBeforeTrending={beforeTrendingSections}
        defaultTrendingSection={trendingSection}
        defaultAfterTrending={afterTrendingSections}
        editorialProps={{
          heroItems:
            initialSpotlights && initialSpotlights.length > 0
              ? initialSpotlights
              : filteredTrending.slice(0, 5),
          trendingItems: filteredTrending,
          topRatedItems: filteredTopRated.slice(0, 18),
          collections: editorialCollections,
          discovery: {
            config: discovery,
            visibleTypes: Array.from(visibleTypes),
            artwork: discoveryArtwork,
            premieredItems: filteredPremiered.slice(
              0,
              discovery?.justPremiered?.itemLimit || 14,
            ),
          },
          features,
          enableContinueWatching,
          defaultBrowseMode: homepage.browseMode || "pagination",
          allowBrowseModeSwitch: homepage.allowBrowseModeSwitch !== false,
        }}
      />
      {enableAdNotice && <AdblockerModal />}
    </div>
  );
}
