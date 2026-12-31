"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  Filter,
  X,
  Film,
  Binoculars,
  Tv,
  ArrowUp,
  Sparkles,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useTabGlide, TabGlideIndicator } from "@/components/ui/tab-pill-glide";
import HomeCards from "./HomeCard";
import useGenreStore from "@/components/zustand";
import useSettingsStore from "@/components/settings-store";
import ContinueWatching from "../continuewatching";
import RecommendedMovies from "../recommended";
import GenreSelector from "@/components/filter/Filter";
import HomePagination from "../pagination/HomePagination";
import { PosterCardSkeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";

// --- MODULE-LEVEL HELPERS (hoisted out of the component so they aren't
// re-created on every render) ---
const getTodayEndMs = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today.getTime();
};
const isReleased = (item, todayMs = getTodayEndMs()) => {
  const releaseStr = item.release_date || item.first_air_date;
  if (!releaseStr) return true;
  return Date.parse(releaseStr) <= todayMs;
};

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 min client-side cache per signature
const DEBOUNCE_MS = 300; // wait for rapid genre/provider toggling to settle

// --- STATIC SKELETONS ---
const PRECOMPILED_SKELETONS = Array.from({ length: 12 }).map((_, i) => (
  <PosterCardSkeleton key={`skel-${i}`} />
));

// --- EXTRACTED GRID SUB-COMPONENT ---
const ContentGrid = React.memo(({ items }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4 md:gap-5 z-20">
    {items.map((item) => (
      <HomeCards key={`${item.media_type}-${item.id}`} MovieCard={item} />
    ))}
  </div>
));
ContentGrid.displayName = "ContentGrid";

// --- MAIN COMPONENT ---
const HomeDisplay = ({
  initialData = [],
  hideContinueWatching = false,
  defaultBrowseMode = "pagination",
  allowBrowseModeSwitch = true,
}) => {
  const [isGenreOpen, setIsGenreOpen] = useState(false);

  const { activeGenres, toggleGenre, clearGenres, activeProviders } =
    useGenreStore();
  const { homepageBrowseMode } = useSettingsStore();

  const resolvedBrowseMode =
    allowBrowseModeSwitch && homepageBrowseMode
      ? homepageBrowseMode
      : defaultBrowseMode;
  const isInfinite = resolvedBrowseMode === "infinite";

  const [contentData, setContentData] = useState(() => ({
    movies: (initialData || []).filter(
      (i) => i.media_type === "movie" && isReleased(i),
    ),
    tvShows: (initialData || []).filter(
      (i) => i.media_type === "tv" && isReleased(i),
    ),
  }));

  const [activeTab, setActiveTab] = useState("all");
  const {
    containerRef: homeTabsRef,
    registerTab: registerHomeTab,
    indicator: homeTabIndicator,
  } = useTabGlide(activeTab);
  const [pageData, setPageData] = useState({ movies: 1, tvShows: 1 });
  const [loading, setLoading] = useState({ movies: false, tvShows: false });
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [totalPages, setTotalPages] = useState(() =>
    initialData && initialData.length > 0
      ? { movies: 500, tvShows: 500 }
      : { movies: 1, tvShows: 1 },
  );
  const [showTopBtn, setShowTopBtn] = useState(false);
  const loadMoreRef = useRef(null);
  const sectionRef = useRef(null);
  const skippedInitialFetchRef = useRef(false);

  // In-memory response cache keyed by "type:page-genres-providers", so
  // flipping back to a page/filter combo we've already fetched is instant
  // and costs zero network requests.
  const responseCache = useRef(new Map());

  // Track the in-flight AbortController per type so a slow, now-stale
  // request can never overwrite the state for a newer one (tab-flicker race).
  const abortControllers = useRef({ movies: null, tvShows: null });

  // Debounce timers per type, for rapid genre/provider toggling.
  const debounceTimers = useRef({ movies: null, tvShows: null });

  // Remember the last genre/provider signature so we can reset pagination
  // to page 1 whenever filters actually change (previously the page could
  // stay on e.g. page 3 while showing a brand-new, much shorter filtered
  // result set — silently wrong/empty pages).
  const lastFilterSignature = useRef(
    `${(activeGenres || []).map((g) => g.id).join(",")}|${(activeProviders || []).join(",")}`,
  );

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const pastThreshold = window.scrollY > 400;
          setShowTopBtn((prev) =>
            prev !== pastThreshold ? pastThreshold : prev,
          );
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Reset to page 1 whenever the active genres/providers change.
  useEffect(() => {
    const signature = `${(activeGenres || []).map((g) => g.id).join(",")}|${(activeProviders || []).join(",")}`;
    if (signature !== lastFilterSignature.current) {
      lastFilterSignature.current = signature;
      setPageData({ movies: 1, tvShows: 1 });
    }
  }, [activeGenres, activeProviders]);

  const fetchContent = useCallback(
    async (type, page, genres, providers) => {
      const genreString = (genres || []).map((g) => g.id).join(",");
      const providerString = (providers || []).join("|");
      const signature = `${type}:${page}-${genreString}-${providerString}`;

      // Serve from cache if we have a fresh entry — no network call at all.
      const cached = responseCache.current.get(signature);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        setContentData((prev) => {
          if (isInfinite && page > 1) {
            const existing = prev[type] || [];
            const seen = new Set(
              existing.map((i) => `${i.media_type || type}-${i.id}`),
            );
            const merged = [
              ...existing,
              ...cached.results.filter(
                (i) => !seen.has(`${i.media_type || type}-${i.id}`),
              ),
            ];
            return { ...prev, [type]: merged };
          }
          return { ...prev, [type]: cached.results };
        });
        setTotalPages((prev) => ({ ...prev, [type]: cached.totalPages }));
        setLoading((prev) => (prev[type] ? { ...prev, [type]: false } : prev));
        setLoadingMore(false);
        return;
      }

      // Debounce: rapid genre clicks shouldn't fire a request per click.
      if (debounceTimers.current[type]) {
        clearTimeout(debounceTimers.current[type]);
      }

      debounceTimers.current[type] = setTimeout(async () => {
        // Cancel any still-in-flight request of the same type.
        abortControllers.current[type]?.abort();
        const controller = new AbortController();
        abortControllers.current[type] = controller;

        const isMovie = type === "movies";
        const baseUrl = isMovie ? "movie" : "tv";

        try {
          if (isInfinite && page > 1) {
            setLoadingMore(true);
          } else {
            setLoading((prev) => ({ ...prev, [type]: true }));
          }
          setError(null);

          const params = new URLSearchParams({
            type: baseUrl,
            page: String(page),
          });
          if (genreString) params.set("genres", genreString);
          if (providerString) params.set("providers", providerString);
          const url = `/api/tmdb/discover?${params.toString()}`;

          const response = await fetch(url, { signal: controller.signal });
          if (!response.ok) {
            let detail = "";
            try {
              const body = await response.json();
              detail = body?.status_message ? ` — ${body.status_message}` : "";
            } catch {
              /* response wasn't JSON, ignore */
            }
            throw new Error(
              `Failed to fetch ${type} (${response.status})${detail}`,
            );
          }
          const data = await response.json();

          const todayMs = getTodayEndMs();
          const processed = (data.results || [])
            .map((item) => ({
              ...item,
              media_type: isMovie ? "movie" : "tv",
              title: isMovie ? item.title : item.name,
              release_date: isMovie ? item.release_date : item.first_air_date,
            }))
            .filter((item) => isReleased(item, todayMs));

          const cappedTotalPages = Math.min(data.total_pages || 1, 500);

          responseCache.current.set(signature, {
            results: processed,
            totalPages: cappedTotalPages,
            timestamp: Date.now(),
          });

          setContentData((prev) => {
            if (isInfinite && page > 1) {
              const existing = prev[type] || [];
              const seen = new Set(
                existing.map((i) => `${i.media_type || type}-${i.id}`),
              );
              const merged = [
                ...existing,
                ...processed.filter(
                  (i) => !seen.has(`${i.media_type || type}-${i.id}`),
                ),
              ];
              return { ...prev, [type]: merged };
            }
            return { ...prev, [type]: processed };
          });
          setTotalPages((prev) => ({ ...prev, [type]: cappedTotalPages }));
        } catch (err) {
          if (err.name === "AbortError") return; // superseded by a newer request
          console.error(`Error fetching ${type}:`, err);
          setError(`Unable to load ${type}. Please try again later.`);
        } finally {
          if (abortControllers.current[type] === controller) {
            setLoading((prev) => ({ ...prev, [type]: false }));
            setLoadingMore(false);
          }
        }
      }, DEBOUNCE_MS);
    },
    [isInfinite],
  );

  useEffect(() => {
    const hasNoFilters =
      (!activeGenres || activeGenres.length === 0) &&
      (!activeProviders || activeProviders.length === 0);

    if (
      !skippedInitialFetchRef.current &&
      initialData &&
      initialData.length > 0 &&
      activeTab === "all" &&
      pageData.movies === 1 &&
      pageData.tvShows === 1 &&
      hasNoFilters
    ) {
      skippedInitialFetchRef.current = true;
      return;
    }
    skippedInitialFetchRef.current = true;

    if (activeTab === "all") {
      fetchContent("movies", pageData.movies, activeGenres, activeProviders);
      fetchContent("tvShows", pageData.tvShows, activeGenres, activeProviders);
    } else {
      const currentType = activeTab === "movies" ? "movies" : "tvShows";
      fetchContent(
        currentType,
        pageData[currentType],
        activeGenres,
        activeProviders,
      );
    }
  }, [
    activeTab,
    activeGenres,
    activeProviders,
    pageData.movies,
    pageData.tvShows,
    fetchContent,
    initialData,
  ]);

  // Clean up any pending debounce/in-flight requests on unmount.
  useEffect(() => {
    return () => {
      Object.values(debounceTimers.current).forEach(
        (t) => t && clearTimeout(t),
      );
      Object.values(abortControllers.current).forEach((c) => c?.abort());
    };
  }, []);

  const handleTabChange = useCallback((value) => {
    setActiveTab(value);
  }, []);

  const handlePageChange = useCallback(
    (newPage) => {
      if (activeTab === "all") {
        setPageData({ movies: newPage, tvShows: newPage });
      } else {
        const currentType = activeTab === "movies" ? "movies" : "tvShows";
        setPageData((prev) => ({ ...prev, [currentType]: newPage }));
      }
      if (!isInfinite) {
        sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [activeTab, isInfinite],
  );

  const mixedContent = useMemo(() => {
    return [...(contentData.movies || []), ...(contentData.tvShows || [])].sort(
      (a, b) => b.popularity - a.popularity,
    );
  }, [contentData.movies, contentData.tvShows]);

  const currentType =
    activeTab === "movies" ? "movies" : activeTab === "tv" ? "tvShows" : "all";
  const isLoading =
    activeTab === "all"
      ? loading.movies || loading.tvShows
      : loading[currentType];
  const currentData =
    activeTab === "all" ? mixedContent : contentData[currentType];

  const activePage =
    activeTab === "all"
      ? Math.max(pageData.movies, pageData.tvShows)
      : pageData[currentType];
  const activeTotalPages =
    activeTab === "all"
      ? Math.max(totalPages.movies, totalPages.tvShows)
      : totalPages[currentType];

  useEffect(() => {
    if (!isInfinite || isLoading || loadingMore) return;
    if (activePage >= activeTotalPages) return;
    const node = loadMoreRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handlePageChange(activePage + 1);
        }
      },
      { rootMargin: "320px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [
    isInfinite,
    isLoading,
    loadingMore,
    activePage,
    activeTotalPages,
    handlePageChange,
  ]);

  const renderGrid = useCallback(
    (items) => (
      <div className="transform-gpu transition-opacity duration-300 ease-out animate-in fade-in">
        <ContentGrid items={items} />
      </div>
    ),
    [],
  );

  const renderSkeletons = useCallback(
    () => (
      <div className="w-full">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4 md:gap-5">
          {PRECOMPILED_SKELETONS}
        </div>
      </div>
    ),
    [],
  );

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12 lg:px-16 py-8 sm:py-10">
      {!hideContinueWatching && (
        <section className="mb-8 sm:mb-12">
          <ContinueWatching />
        </section>
      )}

      <section ref={sectionRef} className="relative scroll-mt-24">
        <div className="relative z-40 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border/70 pb-4 mb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-primary/80">
              <Sparkles size={12} />
              <span>Explore Content</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-foreground leading-tight">
              {activeGenres?.length > 0 ? (
                <span className="text-muted-foreground">Filtered </span>
              ) : (
                "Trending "
              )}
              {activeGenres?.length > 0
                ? activeGenres.map((g) => g.name).join(" + ")
                : "Now"}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsGenreOpen((prev) => !prev)}
              aria-expanded={isGenreOpen}
              className={`flex items-center gap-2 px-4 py-2 min-h-[40px] sm:min-h-0 rounded-full text-xs font-bold tracking-wide transition-all border ${
                isGenreOpen || activeGenres?.length > 0
                  ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                  : "bg-card text-foreground border-border hover:bg-accent active:scale-95"
              }`}
            >
              <Filter size={14} />
              <span>GENRES</span>
              {activeGenres?.length > 0 && (
                <span className="bg-primary-foreground text-primary w-4 h-4 flex items-center justify-center rounded-full text-[10px] font-black">
                  {activeGenres.length}
                </span>
              )}
            </button>

            {activeGenres?.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearGenres();
                  setIsGenreOpen(false);
                }}
                className="flex items-center justify-center min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 rounded-full bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-accent transition-colors active:scale-95"
                aria-label="Clear genres"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          className="relative z-10 space-y-6"
        >
          <div className="space-y-3">
            <div className="w-full overflow-x-auto scrollbar-none">
              <TabsList
                ref={homeTabsRef}
                className="relative bg-transparent p-0 flex items-center gap-2 w-max h-auto"
              >
                <TabGlideIndicator
                  indicator={homeTabIndicator}
                  variant="pill"
                  className="inset-y-0 bg-primary shadow-sm"
                />
                {["all", "movies", "tv"].map((tab) => {
                  const isActive = activeTab === tab;
                  return (
                    <TabsTrigger
                      key={tab}
                      ref={registerHomeTab(tab)}
                      value={tab}
                      className={`relative z-10 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold tracking-tight transition-colors border shrink-0 data-[state=active]:shadow-none data-[state=active]:bg-transparent ${
                        isActive
                          ? "text-primary-foreground border-transparent data-[state=active]:text-primary-foreground"
                          : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-accent"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        {tab === "all" ? (
                          <Binoculars size={14} />
                        ) : tab === "movies" ? (
                          <Film size={14} />
                        ) : (
                          <Tv size={14} />
                        )}
                        {tab === "all"
                          ? "Discover"
                          : tab === "movies"
                            ? "Movies"
                            : "TV Series"}
                      </span>
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </div>

            <GenreSelector
              isOpen={isGenreOpen || (activeGenres?.length || 0) > 0}
              activeGenres={activeGenres}
              onGenreToggle={toggleGenre}
              onClearGenres={clearGenres}
            />
          </div>

          <div className="min-h-[300px]">
            {isLoading ? (
              renderSkeletons()
            ) : (
              <>
                <TabsContent
                  value="all"
                  className="mt-0 focus-visible:outline-none"
                >
                  {renderGrid(mixedContent)}
                </TabsContent>
                <TabsContent
                  value="movies"
                  className="mt-0 focus-visible:outline-none"
                >
                  {renderGrid(contentData.movies)}
                </TabsContent>
                <TabsContent
                  value="tv"
                  className="mt-0 focus-visible:outline-none"
                >
                  {renderGrid(contentData.tvShows)}
                </TabsContent>
              </>
            )}

            {error && !isLoading && (
              <div className="p-8 sm:p-12 text-center text-destructive font-mono text-xs sm:text-sm tracking-widest bg-destructive/10 rounded-2xl border border-destructive/20">
                ERR: {error}
              </div>
            )}
          </div>
        </Tabs>

        {!isLoading && (currentData || []).length > 0 && (
          <div className="mt-8 sm:mt-10 pt-6 border-t border-border/60">
            {isInfinite ? (
              <div
                ref={loadMoreRef}
                className="flex flex-col items-center justify-center gap-3 py-4"
              >
                {activePage < activeTotalPages ? (
                  <button
                    type="button"
                    onClick={() => handlePageChange(activePage + 1)}
                    disabled={loadingMore}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-foreground hover:bg-accent transition-colors disabled:opacity-50"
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
                page={activePage}
                setPage={handlePageChange}
                totalPages={activeTotalPages}
              />
            )}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-hidden={!showTopBtn}
        tabIndex={showTopBtn ? 0 : -1}
        className={`fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 sm:bottom-8 sm:right-8 z-50 p-3 sm:p-4 rounded-full sm:rounded-[1.5rem] bg-primary text-primary-foreground shadow-2xl border border-primary-foreground/20 transition-[opacity,transform] duration-200 ease-out-expo ${
          showTopBtn
            ? "opacity-100 translate-y-0 scale-100 hover:scale-110 active:scale-95"
            : "opacity-0 translate-y-4 scale-90 pointer-events-none"
        }`}
        aria-label="Back to top"
      >
        <ArrowUp size={20} className="sm:w-6 sm:h-6" />
      </button>

      <style jsx global>{`
        .scrollbar-none::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-none {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
};

export default HomeDisplay;
