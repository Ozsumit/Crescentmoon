"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Play, Star, ArrowUpRight, Sparkles, Loader2 } from "lucide-react";
import HomeCards from "@/components/display/HomeCard";
import ContinueWatching from "@/components/continuewatching";
import RecommendedMovies from "@/components/recommended";
import HomePagination from "@/components/pagination/HomePagination";
import {
  MoodSection,
  ServiceBrowseSection,
  AroundWorldSection,
  TimeMachineSection,
  JustPremieredSection,
} from "@/components/display/DiscoverySections";
import useSettingsStore from "@/components/settings-store";

function getMediaLink(item) {
  const isTV =
    item.media_type === "tv" ||
    Boolean(item.first_air_date && !item.release_date);
  return isTV ? `/series/${item.id}` : `/movie/${item.id}`;
}

function getMediaTitle(item) {
  return item.title || item.name || "Untitled";
}

function EditorialGridSection({
  eyebrow,
  title,
  items = [],
  showRatings = true,
  compact = false,
}) {
  if (!items || items.length === 0) return null;

  const gridCols = compact
    ? "grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3.5 sm:gap-4"
    : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6";

  return (
    <section className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8">
      <div className="flex items-end justify-between gap-3 border-b border-border pb-4 mb-6">
        <div>
          {eyebrow && (
            <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-primary/80">
              {eyebrow}
            </p>
          )}
          <h2 className="text-xl sm:text-3xl font-black tracking-tight text-foreground mt-0.5 break-words">
            {title}
          </h2>
        </div>
        <span className="shrink-0 text-[11px] font-mono text-muted-foreground tabular-nums">
          {items.length} TITLES
        </span>
      </div>

      <div className={`grid ${gridCols}`}>
        {items.map((item) => (
          <HomeCards
            key={`${item.media_type || "m"}-${item.id}`}
            MovieCard={item}
            showRating={showRatings}
          />
        ))}
      </div>
    </section>
  );
}

const FILTER_TABS = [
  { id: "all", label: "All Titles" },
  { id: "movie", label: "Movies" },
  { id: "tv", label: "Series" },
];

export default function EditorialHome({
  heroItems = [],
  trendingItems = [],
  topRatedItems = [],
  collections = [],
  discovery = null,
  features = {},
  enableContinueWatching = true,
  defaultBrowseMode = "pagination",
  allowBrowseModeSwitch = true,
}) {
  const [heroIndex, setHeroIndex] = useState(0);
  const [mediaFilter, setMediaFilter] = useState("all");
  const { homepageBrowseMode } = useSettingsStore();

  const resolvedBrowseMode =
    allowBrowseModeSwitch && homepageBrowseMode
      ? homepageBrowseMode
      : defaultBrowseMode;
  const isInfinite = resolvedBrowseMode === "infinite";

  const [catalogItems, setCatalogItems] = useState(trendingItems);
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogTotalPages, setCatalogTotalPages] = useState(10);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadMoreRef = useRef(null);
  const catalogSectionRef = useRef(null);

  const loadCatalogPage = useCallback(
    async (nextPage, filter, append = false) => {
      try {
        if (append) setLoadingMore(true);
        else setLoadingCatalog(true);

        const url =
          filter === "all"
            ? `/api/tmdb/discover?mode=trending_all&page=${nextPage}`
            : `/api/tmdb/discover?type=${filter}&page=${nextPage}`;
        const res = await fetch(url);
        if (!res.ok) return;
        const data = await res.json();
        const incoming = data.results || [];
        setCatalogTotalPages(Math.min(data.total_pages || 10, 500));

        setCatalogItems((prev) => {
          if (!append) return incoming;
          const seen = new Set(
            prev.map((i) => `${i.media_type || filter}-${i.id}`),
          );
          return [
            ...prev,
            ...incoming.filter(
              (i) => !seen.has(`${i.media_type || filter}-${i.id}`),
            ),
          ];
        });
      } catch (err) {
        console.error("EditorialHome catalog fetch error:", err);
      } finally {
        setLoadingCatalog(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  const handleFilterChange = (nextFilter) => {
    setMediaFilter(nextFilter);
    setCatalogPage(1);
    if (nextFilter === "all") {
      setCatalogItems(trendingItems);
      setCatalogTotalPages(10);
    } else {
      loadCatalogPage(1, nextFilter, false);
    }
  };

  const handlePageChange = useCallback(
    (nextPage) => {
      setCatalogPage(nextPage);
      loadCatalogPage(nextPage, mediaFilter, isInfinite && nextPage > 1);
      if (!isInfinite) {
        catalogSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    },
    [mediaFilter, isInfinite, loadCatalogPage],
  );

  useEffect(() => {
    if (!isInfinite || loadingCatalog || loadingMore) return;
    if (catalogPage >= catalogTotalPages) return;
    const node = loadMoreRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handlePageChange(catalogPage + 1);
        }
      },
      { rootMargin: "320px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [
    isInfinite,
    loadingCatalog,
    loadingMore,
    catalogPage,
    catalogTotalPages,
    handlePageChange,
  ]);

  const activeHero = heroItems[heroIndex] || trendingItems[0] || null;
  const heroIsTv =
    activeHero &&
    (activeHero.media_type === "tv" ||
      Boolean(activeHero.first_air_date && !activeHero.release_date));
  const heroBackdrop = activeHero?.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${activeHero.backdrop_path}`
    : activeHero?.customBackdrop || null;

  const moviesOnly = useMemo(
    () =>
      trendingItems.filter(
        (item) =>
          !(
            item.media_type === "tv" ||
            Boolean(item.first_air_date && !item.release_date)
          ),
      ),
    [trendingItems],
  );
  const tvOnly = useMemo(
    () =>
      trendingItems.filter(
        (item) =>
          item.media_type === "tv" ||
          Boolean(item.first_air_date && !item.release_date),
      ),
    [trendingItems],
  );

  return (
    <div className="min-h-screen bg-background text-foreground pb-12 pt-20 sm:pt-24">
      {/* Swiss Editorial Split Hero */}
      {activeHero && (
        <section className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center rounded-3xl border border-border bg-card/50 p-5 sm:p-8">
            <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 text-xs font-mono uppercase tracking-widest text-primary">
                  <Sparkles size={13} />
                  <span>
                    {String(heroIndex + 1).padStart(2, "0")} /{" "}
                    {heroIsTv ? "Featured Series" : "Featured Film"}
                  </span>
                </div>

                <h1 className="font-display text-2xl sm:text-4xl xl:text-5xl font-black tracking-tight leading-[1.1] sm:leading-[1.05] break-words [overflow-wrap:anywhere]">
                  {getMediaTitle(activeHero)}
                </h1>

                <div className="flex items-center gap-3 text-xs font-mono text-muted-foreground">
                  <span>
                    {(
                      activeHero.release_date ||
                      activeHero.first_air_date ||
                      ""
                    ).slice(0, 4) || "—"}
                  </span>
                  {features.showRatings !== false &&
                    activeHero.vote_average > 0 && (
                      <span className="inline-flex items-center gap-1 text-foreground font-semibold">
                        <Star
                          size={12}
                          className="fill-primary text-primary"
                        />
                        {Number(activeHero.vote_average).toFixed(1)}
                      </span>
                    )}
                </div>

                {activeHero.overview && (
                  <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                    {activeHero.overview}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={getMediaLink(activeHero)}
                  className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-0 rounded-xl bg-primary text-primary-foreground px-5 py-2.5 text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity"
                >
                  <Play size={14} className="fill-current" />
                  Watch Now
                </Link>
                <Link
                  href={getMediaLink(activeHero)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-xl border border-border bg-background/60 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-foreground hover:bg-accent transition-colors"
                >
                  Details <ArrowUpRight size={14} />
                </Link>
              </div>

              {heroItems.length > 1 && (
                <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                  {heroItems.slice(0, 5).map((item, idx) => (
                    <button
                      key={`ed-hero-${item.id}`}
                      type="button"
                      onClick={() => setHeroIndex(idx)}
                      className={`flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 px-2.5 py-1 rounded-lg font-mono text-xs font-bold border transition-colors ${
                        idx === heroIndex
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link
              href={getMediaLink(activeHero)}
              className="lg:col-span-7 relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-border/60 bg-muted group"
            >
              {heroBackdrop && (
                <Image
                  src={heroBackdrop}
                  alt={getMediaTitle(activeHero)}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
            </Link>
          </div>
        </section>
      )}

      {/* Quick Filter Pills */}
      {features.showQuickFilters !== false && (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 pb-2 flex items-center gap-2 overflow-x-auto scrollbar-none">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleFilterChange(tab.id)}
              className={`flex-shrink-0 min-h-[44px] sm:min-h-0 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider border transition-colors ${
                mediaFilter === tab.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Continue Watching */}
      {enableContinueWatching && (
        <div className="max-w-[1600px] mx-auto px-0 sm:px-8 lg:px-12">
          <ContinueWatching />
        </div>
      )}

      {/* Trending Movies */}
      {(mediaFilter === "all" || mediaFilter === "movie") && (
        <EditorialGridSection
          eyebrow="Now Trending"
          title="Featured Movies"
          items={moviesOnly}
          showRatings={features.showRatings !== false}
          compact={Boolean(features.compactGrid)}
        />
      )}

      {/* Trending Series */}
      {(mediaFilter === "all" || mediaFilter === "tv") && (
        <EditorialGridSection
          eyebrow="On Air & Trending"
          title="Featured Series"
          items={tvOnly}
          showRatings={features.showRatings !== false}
          compact={Boolean(features.compactGrid)}
        />
      )}

      {/* Admin Curated Collections */}
      {collections.map((col) => (
        <EditorialGridSection
          key={col.id}
          eyebrow={col.description || "Curated Collection"}
          title={col.title}
          items={col.items}
          showRatings={features.showRatings !== false}
          compact={Boolean(features.compactGrid)}
        />
      ))}

      {/* Top Rated Movies */}
      {features.showTopRatedRow !== false && topRatedItems.length > 0 && (
        <EditorialGridSection
          eyebrow="Critically Acclaimed"
          title="Top Rated Films"
          items={topRatedItems.slice(0, 12)}
          showRatings={features.showRatings !== false}
          compact={Boolean(features.compactGrid)}
        />
      )}

      {/* Discovery Sections (Moods, Services, World, Time Machine, Just Premiered) */}
      {discovery?.visibleTypes?.includes("moods") && (
        <MoodSection
          eyebrow={discovery.config?.moods?.eyebrow}
          title={discovery.config?.moods?.title}
          subtitle={discovery.config?.moods?.subtitle}
          items={discovery.artwork?.moods || []}
          maxWidthClass="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8"
        />
      )}
      {discovery?.visibleTypes?.includes("services") && (
        <ServiceBrowseSection
          eyebrow={discovery.config?.services?.eyebrow}
          title={discovery.config?.services?.title}
          subtitle={discovery.config?.services?.subtitle}
          items={discovery.artwork?.services || []}
          maxWidthClass="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8"
        />
      )}
      {discovery?.visibleTypes?.includes("world") && (
        <AroundWorldSection
          eyebrow={discovery.config?.world?.eyebrow}
          title={discovery.config?.world?.title}
          subtitle={discovery.config?.world?.subtitle}
          items={discovery.artwork?.world || []}
          maxWidthClass="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8"
        />
      )}
      {discovery?.visibleTypes?.includes("time_machine") && (
        <TimeMachineSection
          eyebrow={discovery.config?.timeMachine?.eyebrow}
          title={discovery.config?.timeMachine?.title}
          subtitle={discovery.config?.timeMachine?.subtitle}
          items={discovery.artwork?.timeMachine || []}
          maxWidthClass="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8"
        />
      )}
      {discovery?.visibleTypes?.includes("just_premiered") && (
        <JustPremieredSection
          eyebrow={discovery.config?.justPremiered?.eyebrow}
          title={discovery.config?.justPremiered?.title}
          subtitle={discovery.config?.justPremiered?.subtitle}
          items={discovery.premieredItems || []}
          showRatings={features.showRatings !== false}
          maxWidthClass="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-8"
        />
      )}

      {/* Personalized Recommendations (placed before catalog when infinite scroll is active) */}
      {isInfinite && features.showRecommended !== false && (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">
          <RecommendedMovies />
        </div>
      )}

      {/* Explore Catalog (Paginated or Infinite Scroll) */}
      <div ref={catalogSectionRef} className="scroll-mt-24">
        <EditorialGridSection
          eyebrow="Browse Full Catalog"
          title={
            mediaFilter === "movie"
              ? "Discover Movies"
              : mediaFilter === "tv"
                ? "Discover Series"
                : "Discover All"
          }
          items={catalogItems}
          showRatings={features.showRatings !== false}
          compact={Boolean(features.compactGrid)}
        />
      </div>

      {!loadingCatalog && catalogItems.length > 0 && (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12">
          {isInfinite ? (
            <div
              ref={loadMoreRef}
              className="flex flex-col items-center justify-center gap-3 py-6"
            >
              {catalogPage < catalogTotalPages ? (
                <button
                  type="button"
                  onClick={() => handlePageChange(catalogPage + 1)}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-0 rounded-full border border-border bg-card px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-foreground hover:bg-accent transition-colors disabled:opacity-50"
                >
                  {loadingMore && (
                    <Loader2 size={14} className="animate-spin" />
                  )}
                  {loadingMore ? "Loading more..." : "Load More Titles"}
                </button>
              ) : (
                <p className="text-xs font-mono text-muted-foreground">
                  End of catalog
                </p>
              )}
            </div>
          ) : (
            <HomePagination
              page={catalogPage}
              setPage={handlePageChange}
              totalPages={catalogTotalPages}
            />
          )}
        </div>
      )}

      {/* Personalized Recommendations */}
      {!isInfinite && features.showRecommended !== false && (
        <div className="max-w-[1600px] mx-auto px-0 sm:px-8 lg:px-12">
          <RecommendedMovies />
        </div>
      )}
    </div>
  );
}
