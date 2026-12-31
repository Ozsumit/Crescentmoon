"use client";
import React, { useState, useEffect, useCallback, memo } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { Heart, Star, Play, Plus, X, Volume2, VolumeX } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { lockBodyScroll, unlockBodyScroll } from "@/lib/body-scroll-lock";
import { Skeleton, PosterCardSkeleton } from "@/components/ui/skeleton";
import { LiquidHeart } from "@/components/ui/liquid-heart";

const API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;

const getImageUrl = (path, size = "w1280") => {
  if (!path) return "https://i.imgur.com/HIYYPtZ.png";
  return `https://image.tmdb.org/t/p/${size}/${path}`;
};

const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  return new Date(dateString).getFullYear();
};

const MoreLikeThisCard = memo(
  ({ item, index, isActive, onHover, ...props }) => {
    const [trailerKey, setTrailerKey] = useState(null);
    const [isMuted, setIsMuted] = useState(true);
    const [playVideo, setPlayVideo] = useState(false);
    const [progress, setProgress] = useState(0);

    const hasFetchedTrailer = React.useRef(false);
    const type = item.media_type || (item.first_air_date ? "tv" : "movie");
    const posterUrl = getImageUrl(
      item.backdrop_path || item.poster_path,
      "w342",
    );

    useEffect(() => {
      if (!isActive || hasFetchedTrailer.current) return;
      hasFetchedTrailer.current = true;
      const controller = new AbortController();

      const fetchTrailer = async () => {
        try {
          const res = await fetch(
            `/api/tmdb/details?type=${type}&id=${item.id}&kind=videos`,
            { signal: controller.signal },
          );
          const data = await res.json();
          if (data.trailerKey) setTrailerKey(data.trailerKey);
        } catch (err) {
          if (err.name !== "AbortError")
            console.error("Error fetching trailer", err);
        }
      };
      fetchTrailer();

      return () => controller.abort();
    }, [isActive, item.id, type]);

    useEffect(() => {
      let delayTimer;
      let progressTimer;
      if (isActive) {
        progressTimer = setTimeout(() => setProgress(100), 50);
        delayTimer = setTimeout(() => setPlayVideo(true), 3000);
      } else {
        setPlayVideo(false);
        setProgress(0);
      }
      return () => {
        clearTimeout(delayTimer);
        clearTimeout(progressTimer);
      };
    }, [isActive]);

    return (
      <div
        {...props}
        onMouseEnter={() => onHover(index)}
        onClick={() => setIsMuted(!isMuted)}
        className={`group relative aspect-[16/9] sm:aspect-[2/3] rounded-[1.5rem] overflow-hidden bg-card cursor-pointer transition-all duration-300 ease-out border will-change-transform ${
          isActive
            ? "border-primary/50 scale-105 z-10 shadow-lg"
            : "scale-100 z-0 border-border"
        }`}
      >
        {playVideo && trailerKey ? (
          <div className="absolute inset-0 w-full h-full bg-background transition-opacity duration-500 opacity-100">
            <iframe
              src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=${
                isMuted ? 1 : 0
              }&controls=0&modestbranding=1&loop=1&playlist=${trailerKey}&playsinline=1`}
              className="w-[150%] h-[150%] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none mix-blend-screen opacity-80"
              allow="autoplay; encrypted-media"
              title="Trailer"
            />
            <div className="absolute top-3 right-3 bg-background/90 p-2 rounded-full z-20 border border-border">
              {isMuted ? (
                <VolumeX size={14} className="text-foreground" />
              ) : (
                <Volume2 size={14} className="text-foreground" />
              )}
            </div>
          </div>
        ) : (
          <Image
            src={posterUrl}
            alt={item.title || item.name}
            fill
            loading="lazy"
            sizes="(max-width: 640px) 50vw, 25vw"
            className="object-cover transition-transform duration-700 opacity-80 group-hover:opacity-100 group-hover:scale-105"
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-card/90 via-card/20 to-transparent transition-opacity duration-300 opacity-100">
          <div className="absolute bottom-0 p-4 w-full">
            <div className="flex items-center gap-2 mb-2">
              <span
                className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                  type === "tv"
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground"
                }`}
              >
                {type === "tv" ? "Series" : "Movie"}
              </span>
              {item.vote_average > 0 && (
                <div className="flex items-center gap-1 text-[10px] font-bold text-[#ffdcc2]">
                  <Star size={10} className="fill-[#ffdcc2]" />
                  <span>{item.vote_average?.toFixed(1)}</span>
                </div>
              )}
            </div>
            <p className="text-foreground text-sm font-bold line-clamp-1 tracking-tight leading-tight mb-0.5">
              {item.title || item.name}
            </p>
            <p className="text-muted-foreground text-[10px] font-medium uppercase tracking-wider">
              {formatDate(item.release_date || item.first_air_date)}
            </p>
          </div>
        </div>

        {isActive && !playVideo && trailerKey && (
          <div className="absolute bottom-0 left-0 h-[3px] bg-foreground/10 w-full z-20 overflow-hidden">
            <div
              className="h-full bg-primary"
              style={{
                width: `${progress}%`,
                transition: progress > 0 ? "width 2.95s linear" : "none",
              }}
            />
          </div>
        )}
      </div>
    );
  },
);
MoreLikeThisCard.displayName = "MoreLikeThisCard";

const MoreLikeThisGrid = memo(({ items }) => {
  const [activeIndex, setActiveIndex] = useState(null);

  const handleHover = useCallback((idx) => setActiveIndex(idx), []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (items.length === 0) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev === null ? 0 : (prev + 1) % items.length,
        );
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev === null ? 0 : (prev - 1 + items.length) % items.length,
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [items.length]);

  if (items.length === 0)
    return (
      <div className="text-white/50 font-medium">No similar titles found.</div>
    );

  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6"
      onMouseLeave={() => setActiveIndex(null)}
    >
      {items.map((item, index) => (
        <MoreLikeThisCard
          key={`${item.id}-${index}`}
          item={item}
          index={index}
          isActive={activeIndex === index}
          onHover={handleHover}
        />
      ))}
    </div>
  );
});
MoreLikeThisGrid.displayName = "MoreLikeThisGrid";

const MovieModalComponent = ({
  movie,
  onClose,
  isFavorite,
  toggleFavorite,
  isTV,
}) => {
  const [mounted, setMounted] = useState(false);
  const [seasons, setSeasons] = useState([]);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [episodes, setEpisodes] = useState([]);
  const [similar, setSimilar] = useState([]);

  const [heroTrailer, setHeroTrailer] = useState(null);
  const [playHeroVideo, setPlayHeroVideo] = useState(false);
  const [isHeroMuted, setIsHeroMuted] = useState(true);

  const [isLoadingTV, setIsLoadingTV] = useState(false);
  const [isLoadingEpisodes, setIsLoadingEpisodes] = useState(false);
  const [isLoadingSimilar, setIsLoadingSimilar] = useState(true);

  const getLink = () => {
    if (isTV) return `/series/${movie.id}`;
    if (movie.release_date) return `/movie/${movie.id}`;
    return "#";
  };

  const title = isTV ? movie.name : movie.title;
  const heroImage = movie.backdrop_path
    ? getImageUrl(movie.backdrop_path, "w1280")
    : getImageUrl(movie.poster_path, "w500");

  useEffect(() => {
    setMounted(true);
    lockBodyScroll("movie-modal");
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      unlockBodyScroll("movie-modal");
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const fetchEpisodes = useCallback(
    async (seasonNum, signal) => {
      if (!movie?.id) return;
      setIsLoadingEpisodes(true);
      try {
        const res = await fetch(
          `/api/tmdb/details?type=tv&id=${movie.id}&kind=season&season=${seasonNum}`,
          { signal },
        );
        const data = await res.json();
        setEpisodes(data.episodes || []);
      } catch (error) {
        if (error.name !== "AbortError")
          console.error("Error fetching episodes:", error);
      } finally {
        setIsLoadingEpisodes(false);
      }
    },
    [movie?.id],
  );

  useEffect(() => {
    if (!movie?.id) return;
    const controller = new AbortController();
    const type = isTV ? "tv" : "movie";

    const fetchAllData = async () => {
      try {
        if (isTV) setIsLoadingTV(true);
        const kind = isTV ? "tv_meta" : "movie_meta";
        const res = await fetch(
          `/api/tmdb/details?type=${type}&id=${movie.id}&kind=${kind}`,
          { signal: controller.signal },
        );
        const payload = await res.json();

        const trailer = (payload.videos || []).find(
          (vid) => vid.site === "YouTube" && vid.type === "Trailer",
        );
        if (trailer) setHeroTrailer(trailer.key);

        const similarData = { results: payload.similar || [] };
        const tvData = payload.tv || null;

        if (similarData?.results) {
          let validSimilar = similarData.results.filter(
            (item) => item.poster_path || item.backdrop_path,
          );
          if (validSimilar.length >= 8) validSimilar = validSimilar.slice(0, 8);
          setSimilar(validSimilar);
        }
        setIsLoadingSimilar(false);

        if (isTV && tvData?.seasons) {
          const mainSeasons = tvData.seasons.filter((s) => s.season_number > 0);
          setSeasons(mainSeasons);
          if (mainSeasons.length > 0) {
            setSelectedSeason(mainSeasons[0].season_number);
            fetchEpisodes(mainSeasons[0].season_number, controller.signal);
          }
          setIsLoadingTV(false);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Error fetching modal data:", error);
          setIsLoadingSimilar(false);
          setIsLoadingTV(false);
        }
      }
    };

    fetchAllData();
    return () => controller.abort();
  }, [isTV, movie?.id, fetchEpisodes]);

  useEffect(() => {
    let timer;
    if (heroTrailer) {
      timer = setTimeout(() => setPlayHeroVideo(true), 3000);
    }
    return () => clearTimeout(timer);
  }, [heroTrailer]);

  if (!mounted) return null;

  const modalContent = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[99999] flex justify-center overflow-y-auto bg-background/60 backdrop-blur-sm sm:p-6 md:p-12 p-0"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 50, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 20, opacity: 0, scale: 0.98 }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="relative w-full max-w-[1000px] min-h-[100dvh] sm:min-h-0 bg-card/95 sm:rounded-[2.5rem] shadow-2xl border border-border overflow-hidden h-fit my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 sm:top-6 sm:right-6 z-50 flex items-center justify-center min-w-[48px] min-h-[48px] p-3 bg-card/90 border border-border rounded-full text-foreground hover:bg-foreground hover:text-background hover:scale-110 transition-all duration-300"
        >
          <X size={24} strokeWidth={2.5} />
        </button>

        <div className="relative w-full aspect-[4/3] sm:aspect-[21/9] bg-background overflow-hidden">
          <Image
            src={heroImage}
            alt={title}
            fill
            sizes="(max-width: 1024px) 100vw, 1024px"
            className="object-cover z-0 opacity-80"
            priority
          />

          {heroTrailer && playHeroVideo && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1 }}
              className="absolute inset-0 z-0 pointer-events-none"
            >
              <iframe
                src={`https://www.youtube.com/embed/${heroTrailer}?autoplay=1&mute=${
                  isHeroMuted ? 1 : 0
                }&controls=0&modestbranding=1&loop=1&playlist=${heroTrailer}&playsinline=1`}
                className="w-[150%] h-[150%] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                allow="autoplay; encrypted-media"
              />
            </motion.div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent z-10" />
          <div className="absolute bottom-0 left-0 p-5 sm:p-8 md:p-12 w-full z-20">
            <h1 className="text-3xl sm:text-7xl font-black text-foreground mb-4 sm:mb-6 tracking-tighter drop-shadow-2xl leading-[1.05] sm:leading-none break-words [overflow-wrap:anywhere]">
              {title}
            </h1>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
              <Link
                href={getLink()}
                className="group inline-flex items-center justify-center gap-2 sm:gap-3 min-h-[44px] bg-primary text-primary-foreground px-5 sm:px-8 py-2.5 sm:py-3.5 rounded-full font-extrabold text-sm sm:text-lg hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-300 shadow-lg"
              >
                <Play
                  size={22}
                  className="fill-primary-foreground group-hover:scale-110 transition-transform"
                />
                Play
              </Link>
              {heroTrailer && (
                <button
                  type="button"
                  onClick={() => setIsHeroMuted(!isHeroMuted)}
                  aria-label={isHeroMuted ? "Unmute trailer" : "Mute trailer"}
                  className="flex items-center justify-center min-w-[44px] min-h-[44px] gap-2 sm:gap-3 bg-foreground/90 text-background px-4 sm:px-8 py-2.5 sm:py-3.5 rounded-full font-bold text-sm sm:text-lg border border-border hover:bg-foreground active:scale-95 transition-all duration-300"
                >
                  {isHeroMuted ? <VolumeX size={22} /> : <Volume2 size={22} />}
                </button>
              )}
              <button
                type="button"
                onClick={toggleFavorite}
                aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                aria-pressed={isFavorite}
                className={`flex items-center justify-center gap-2 sm:gap-3 min-h-[44px] min-w-[44px] px-4 sm:px-6 py-2.5 sm:py-3.5 rounded-full font-bold text-sm sm:text-lg border transition-all duration-300 active:scale-95
                  ${
                    isFavorite
                      ? "bg-primary/20 text-primary border-primary/50 hover:bg-primary/30"
                      : "bg-background/90 text-foreground border-border/20 hover:bg-foreground/10"
                  }`}
              >
                {isFavorite ? (
                  <LiquidHeart active={true} size={22} strokeWidth={2.5} />
                ) : (
                  <Plus size={22} strokeWidth={2.5} />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="px-5 sm:px-8 md:px-12 py-6 sm:py-10 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-12 border-b border-border">
          <div className="md:col-span-2 space-y-4 sm:space-y-6">
            <div className="flex items-center flex-wrap gap-4 text-base font-bold text-muted-foreground">
              {movie.vote_average > 0 && (
                <span className="text-primary font-extrabold">
                  {(movie.vote_average * 10).toFixed(0)}% Match
                </span>
              )}
              <span className="text-foreground">
                {formatDate(movie.release_date || movie.first_air_date)}
              </span>
              <span className="border border-border px-2 py-0.5 rounded text-sm text-foreground/80">
                {isLoadingTV
                  ? "..."
                  : isTV && seasons.length > 0
                    ? `${seasons.length} Season${seasons.length > 1 ? "s" : ""}`
                    : "HD"}
              </span>
            </div>
            <p className="text-base sm:text-xl text-foreground/90 leading-relaxed font-medium tracking-tight [overflow-wrap:anywhere]">
              {movie.overview || "No overview available."}
            </p>
          </div>
        </div>

        {isTV && (
          <div className="px-5 sm:px-8 md:px-12 py-6 sm:py-10 border-b border-border bg-foreground/[0.02]">
            <div className="mb-5 sm:mb-6">
              <h3 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight mb-4 sm:mb-6">
                Episodes
              </h3>
              {!isLoadingTV && seasons.length > 1 && (
                <div className="flex items-center gap-3 overflow-x-auto pb-4 snap-x scrollbar-hide">
                  {seasons.map((s) => (
                    <button
                      key={s.season_number}
                      onClick={() => {
                        setSelectedSeason(s.season_number);
                        fetchEpisodes(s.season_number);
                      }}
                      className={`whitespace-nowrap min-h-[44px] sm:min-h-0 px-5 sm:px-6 py-2.5 rounded-full font-bold text-sm transition-all duration-300 border ${
                        selectedSeason === s.season_number
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-muted text-muted-foreground border-border hover:bg-accent"
                      }`}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {isLoadingTV || isLoadingEpisodes ? (
              <div className="space-y-3 sm:max-h-[500px] sm:pr-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="flex flex-col sm:flex-row gap-3 sm:gap-6 p-3 sm:p-4 rounded-2xl border border-border/30"
                  >
                    <Skeleton className="w-full sm:w-48 aspect-video rounded-xl shrink-0" />
                    <div className="flex-1 flex flex-col justify-center py-2 space-y-2.5">
                      <div className="flex justify-between items-center gap-4">
                        <Skeleton className="h-5 w-2/3 rounded" />
                        <Skeleton className="h-4 w-10 rounded shrink-0" />
                      </div>
                      <Skeleton className="h-3.5 w-full rounded" />
                      <Skeleton className="h-3.5 w-4/5 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3 sm:max-h-[500px] sm:overflow-y-auto sm:pr-4">
                {episodes.map((ep) => (
                  <Link
                    href={`${getLink()}/season/${selectedSeason}/${ep.episode_number}`}
                    key={ep.id}
                  >
                    <div className="flex flex-col sm:flex-row gap-3 sm:gap-6 p-3 sm:p-4 rounded-2xl hover:bg-muted transition-all duration-300 group cursor-pointer border border-transparent hover:border-border">
                      <div className="relative w-full sm:w-48 aspect-video rounded-xl overflow-hidden shrink-0 bg-background shadow-lg border border-border">
                        <Image
                          src={getImageUrl(
                            ep.still_path || movie.backdrop_path,
                            "w300",
                          )}
                          alt={ep.name}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <div className="bg-background/90 p-3 rounded-full border border-border shadow-lg scale-90 group-hover:scale-100 transition-transform">
                            <Play
                              size={20}
                              className="fill-foreground text-foreground"
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex-1 flex flex-col justify-center py-2">
                        <div className="flex justify-between items-start mb-2 gap-4">
                          <h4 className="text-foreground font-bold text-base sm:text-lg line-clamp-1 tracking-tight">
                            {ep.episode_number}. {ep.name}
                          </h4>
                          {ep.runtime && (
                           <span className="text-sm font-bold text-muted-foreground shrink-0">
                              {ep.runtime}m
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed font-medium">
                          {ep.overview || "No overview available."}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="px-5 sm:px-8 md:px-12 py-6 sm:py-10 pb-12 sm:pb-20">
          <h3 className="text-2xl sm:text-3xl font-bold text-foreground mb-5 sm:mb-8 tracking-tight">
            More Like This
          </h3>
          {isLoadingSimilar ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
              {[1, 2, 3, 4].map((i) => (
                <PosterCardSkeleton
                  key={i}
                  className="aspect-[16/9] sm:aspect-[2/3] rounded-xl"
                />
              ))}
            </div>
          ) : (
            <MoreLikeThisGrid items={similar} />
          )}
        </div>
      </motion.div>
    </motion.div>
  );

  return createPortal(modalContent, document.body);
};

export default MovieModalComponent;
