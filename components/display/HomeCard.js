"use client";

import React, { useState, useEffect, useCallback, useRef, memo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Star, Volume2, VolumeX } from "lucide-react";
import { LiquidHeart } from "@/components/ui/liquid-heart";
import { useCardStyle } from "@/components/themewrappr";
import useSettingsStore from "@/components/settings-store";

const getImageUrl = (path, size = "w500") => {
  if (!path)
    return "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?q=80&w=500&auto=format&fit=crop";
  return `https://image.tmdb.org/t/p/${size}/${path}`;
};

const formatDate = (dateString) => {
  if (!dateString) return "";
  return new Date(dateString).getFullYear();
};

// Shared in-memory favorites set so dozens of HomeCards don't each parse localStorage on mount
let favoritesIdCache = null;
let favoritesListCache = null;
const favoritesListeners = new Set();
let storageListenerAttached = false;

function readFavoritesCache() {
  if (typeof window === "undefined") {
    return { ids: new Set(), list: [] };
  }
  if (!favoritesIdCache) {
    try {
      const parsed = JSON.parse(localStorage.getItem("favorites") || "[]");
      favoritesListCache = Array.isArray(parsed) ? parsed : [];
      favoritesIdCache = new Set(
        favoritesListCache
          .filter((item) => item && item.id !== undefined && item.id !== null)
          .map((item) => String(item.id)),
      );
    } catch {
      favoritesListCache = [];
      favoritesIdCache = new Set();
    }
  }
  if (!storageListenerAttached) {
    storageListenerAttached = true;
    const invalidate = () => {
      favoritesIdCache = null;
      favoritesListCache = null;
      const next = readFavoritesCache();
      favoritesListeners.forEach((fn) => fn(next.ids));
    };
    window.addEventListener("storage", (e) => {
      if (!e.key || e.key === "favorites") invalidate();
    });
    window.addEventListener("favorites-updated", invalidate);
  }
  return { ids: favoritesIdCache, list: favoritesListCache };
}

function toggleFavoriteOptimistic(movieCard) {
  const { ids, list } = readFavoritesCache();
  const prevIds = new Set(ids);
  const prevList = list.slice();
  const cardIdStr = String(movieCard.id);
  const exists = ids.has(cardIdStr);

  const nextList = exists
    ? list.filter((item) => String(item?.id) !== cardIdStr)
    : [...list, movieCard];
  const nextIds = new Set(ids);
  if (exists) nextIds.delete(cardIdStr);
  else nextIds.add(cardIdStr);

  // Optimistic immediate update across all mounted cards
  favoritesListCache = nextList;
  favoritesIdCache = nextIds;
  favoritesListeners.forEach((fn) => fn(nextIds));

  try {
    localStorage.setItem("favorites", JSON.stringify(nextList));
    window.dispatchEvent(new Event("favorites-updated"));
  } catch (err) {
    // Roll back on persistence failure (e.g. quota exceeded)
    favoritesListCache = prevList;
    favoritesIdCache = prevIds;
    favoritesListeners.forEach((fn) => fn(prevIds));
    console.error("Failed to persist favorites:", err);
  }
}

// ==========================================
// 1. PURE SWISS MINIMALIST HOME CARD
// ==========================================
const HomeCard = memo(({ MovieCard, showRating = true, variant = null }) => {
  const [isFavorite, setIsFavorite] = useState(false);
  const contextCardStyle = useCardStyle();
  const showCardRatings = useSettingsStore((s) => s.showCardRatings);
  const showCardYear = useSettingsStore((s) => s.showCardYear);
  const dataSaver = useSettingsStore((s) => s.dataSaver);
  const cardStyle = variant || contextCardStyle || "overlay";
  const effectiveShowRating = showRating && showCardRatings !== false;
  const effectiveShowMeta = showCardYear !== false;
  const posterSize = dataSaver ? "w342" : "w500";

  useEffect(() => {
    const sync = (ids) => {
      const next = ids.has(String(MovieCard.id));
      setIsFavorite((prev) => (prev !== next ? next : prev));
    };
    const { ids } = readFavoritesCache();
    sync(ids);
    favoritesListeners.add(sync);
    return () => {
      favoritesListeners.delete(sync);
    };
  }, [MovieCard.id]);

  const isTV = MovieCard.media_type
    ? MovieCard.media_type === "tv"
    : Boolean(MovieCard.first_air_date && !MovieCard.release_date);
  const title = isTV
    ? MovieCard.name || MovieCard.title
    : MovieCard.title || MovieCard.name;
  const linkPath = isTV ? `/series/${MovieCard.id}` : `/movie/${MovieCard.id}`;
  const year = formatDate(MovieCard.release_date || MovieCard.first_air_date);
  const rating = MovieCard.vote_average
    ? MovieCard.vote_average.toFixed(1)
    : null;

  const handleFavoriteToggle = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleFavoriteOptimistic(MovieCard);
    },
    [MovieCard],
  );

  // Alternative Editorial Caption Card (clean artwork above dedicated text footer)
  if (cardStyle === "editorial") {
    return (
      <div className="group flex flex-col gap-2.5 w-full touch-manipulation [content-visibility:auto] [contain-intrinsic-size:200px_350px]">
        <div className="relative w-full aspect-[2/3] rounded-2xl overflow-hidden bg-card border border-border/50 md:hover:-translate-y-1 active:scale-[0.97] transform-gpu transition-transform duration-150 ease-out">
          <Link
            href={linkPath}
            prefetch={false}
            className="absolute inset-0 block touch-manipulation"
          >
            <Image
              src={getImageUrl(MovieCard.poster_path, posterSize)}
              alt={title || "Poster"}
              fill
              loading="lazy"
              decoding="async"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
              className="object-cover transition-transform duration-300 ease-out md:group-hover:scale-[1.03] transform-gpu"
            />
          </Link>

          {effectiveShowRating && rating && (
            <span className="absolute top-2.5 left-2.5 z-10 pointer-events-none inline-flex items-center gap-1 rounded-full bg-background/85 backdrop-blur-sm border border-border/60 px-2 py-0.5 text-[11px] font-mono font-bold text-foreground shadow-sm">
              <Star size={10} className="fill-primary text-primary" />
              {rating}
            </span>
          )}

          <button
            type="button"
            onClick={handleFavoriteToggle}
            aria-label={isFavorite ? `Remove ${title} from favorites` : `Add ${title} to favorites`}
            aria-pressed={isFavorite}
            className={`absolute top-2 right-2 z-10 flex items-center justify-center w-10 h-10 md:w-9 md:h-9 rounded-full transform-gpu transition-[transform,opacity] duration-150 active:scale-90 touch-manipulation ${
              isFavorite
                ? "bg-destructive text-destructive-foreground opacity-100 shadow-md"
                : "bg-background/80 text-foreground border border-border/50 opacity-100 md:opacity-0 md:group-hover:opacity-100"
            }`}
          >
            <LiquidHeart active={isFavorite} size={14} />
          </button>
        </div>

        <Link
          href={linkPath}
          prefetch={false}
          className="px-0.5 space-y-0.5 min-w-0 touch-manipulation"
        >
          <h3 className="font-display font-semibold text-sm sm:text-[15px] text-foreground tracking-tight line-clamp-1 md:group-hover:text-primary transition-colors">
            {title}
          </h3>
          {effectiveShowMeta && (
            <p className="font-mono text-[11px] text-muted-foreground tracking-wide">
              {year ? `${year} • ` : ""}
              {isTV ? "SERIES" : "FILM"}
            </p>
          )}
        </Link>
      </div>
    );
  }

  // Alternative Minimal Framed Card (quiet hairline frame, single-line title)
  if (cardStyle === "minimal") {
    return (
      <div className="group flex flex-col gap-2 w-full touch-manipulation [content-visibility:auto] [contain-intrinsic-size:200px_336px]">
        <div className="relative w-full aspect-[2/3] rounded-xl overflow-hidden bg-card border border-border/60 active:scale-[0.97] transform-gpu transition-transform duration-150 ease-out">
          <Link
            href={linkPath}
            prefetch={false}
            className="absolute inset-0 block touch-manipulation"
          >
            <Image
              src={getImageUrl(MovieCard.poster_path, posterSize)}
              alt={title || "Poster"}
              fill
              loading="lazy"
              decoding="async"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
              className="object-cover transform-gpu transition-transform duration-300 ease-out md:group-hover:scale-[1.03]"
            />
          </Link>

          <button
            type="button"
            onClick={handleFavoriteToggle}
            aria-label={isFavorite ? `Remove ${title} from favorites` : `Add ${title} to favorites`}
            aria-pressed={isFavorite}
            className={`absolute top-2 right-2 z-10 flex items-center justify-center w-9 h-9 rounded-full transform-gpu transition-[transform,opacity] duration-150 active:scale-90 touch-manipulation ${
              isFavorite
                ? "bg-destructive text-destructive-foreground opacity-100"
                : "bg-background/80 text-foreground opacity-100 md:opacity-0 md:group-hover:opacity-100"
            }`}
          >
            <LiquidHeart active={isFavorite} size={13} />
          </button>
        </div>

        <Link
          href={linkPath}
          prefetch={false}
          className="flex items-baseline justify-between gap-2 px-0.5 min-w-0 touch-manipulation"
        >
          <h3 className="text-sm font-medium text-foreground truncate md:group-hover:text-primary transition-colors">
            {title}
          </h3>
          {effectiveShowMeta && year && (
            <span className="font-mono text-[10px] text-muted-foreground shrink-0">
              {year}
            </span>
          )}
        </Link>
      </div>
    );
  }

  // Alternative Glass Panel Card (frosted floating bar anchored on artwork)
  if (cardStyle === "glass") {
    return (
      <div className="group relative w-full aspect-[2/3] rounded-2xl overflow-hidden bg-card border border-border/50 md:hover:-translate-y-1 active:scale-[0.97] transform-gpu transition-transform duration-150 ease-out touch-manipulation [content-visibility:auto] [contain-intrinsic-size:200px_300px]">
        <Link
          href={linkPath}
          prefetch={false}
          className="absolute inset-0 block touch-manipulation"
        >
          <Image
            src={getImageUrl(MovieCard.poster_path, posterSize)}
            alt={title || "Poster"}
            fill
            loading="lazy"
            decoding="async"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover transform-gpu transition-transform duration-300 ease-out md:group-hover:scale-[1.04]"
          />
        </Link>

        <button
          type="button"
          onClick={handleFavoriteToggle}
          aria-label={isFavorite ? `Remove ${title} from favorites` : `Add ${title} to favorites`}
          aria-pressed={isFavorite}
          className={`absolute top-2 right-2 z-10 flex items-center justify-center w-10 h-10 md:w-9 md:h-9 rounded-full backdrop-blur-md border border-white/15 transform-gpu transition-[transform,opacity] duration-150 active:scale-90 touch-manipulation ${
            isFavorite
              ? "bg-destructive text-destructive-foreground opacity-100"
              : "bg-black/45 text-white opacity-100 md:opacity-0 md:group-hover:opacity-100"
          }`}
        >
          <LiquidHeart active={isFavorite} size={14} />
        </button>

        <div className="absolute inset-x-2 bottom-2 z-10 pointer-events-none rounded-xl bg-background/80 backdrop-blur-md border border-border/60 p-2.5 shadow-sm">
          <h3 className="font-display font-bold text-xs sm:text-sm text-foreground leading-snug line-clamp-1">
            {title}
          </h3>
          <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[10px] text-muted-foreground">
            {effectiveShowMeta && (
              <span>
                {year ? `${year} • ` : ""}
                {isTV ? "TV" : "FILM"}
              </span>
            )}
            {effectiveShowRating && rating && (
              <span className="inline-flex items-center gap-0.5 text-foreground font-bold">
                <Star size={9} className="fill-primary text-primary" />
                {rating}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group relative w-full aspect-[2/3] rounded-2xl overflow-hidden bg-card border border-border/50 md:hover:-translate-y-1.5 active:scale-[0.97] transform-gpu transition-transform duration-150 ease-out touch-manipulation [content-visibility:auto] [contain-intrinsic-size:200px_300px]">
      {/* Poster Image & Primary Link */}
      <Link
        href={linkPath}
        prefetch={false}
        className="absolute inset-0 block touch-manipulation"
      >
        <Image
          src={getImageUrl(MovieCard.poster_path, posterSize)}
          alt={title || "Poster"}
          fill
          loading="lazy"
          decoding="async"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className="object-cover transition-transform duration-300 ease-out md:group-hover:scale-[1.04] transform-gpu"
        />

        {/* Minimal Dark Gradient for Text Legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-background/10 to-transparent opacity-60 md:opacity-40 md:group-hover:opacity-95 transition-opacity duration-200" />
      </Link>

      {/* Top Right: Unobtrusive Favorite Heart */}
      <button
        type="button"
        onClick={handleFavoriteToggle}
        aria-label={isFavorite ? `Remove ${title} from favorites` : `Add ${title} to favorites`}
        aria-pressed={isFavorite}
        className={`absolute top-2 right-2 md:top-3 md:right-3 z-10 flex items-center justify-center w-11 h-11 md:w-auto md:h-auto p-2 rounded-full transform-gpu transition-[transform,opacity] duration-150 active:scale-90 touch-manipulation ${
          isFavorite
            ? "bg-destructive text-destructive-foreground opacity-100 shadow-md"
            : "bg-black/50 text-white opacity-100 md:opacity-0 md:group-hover:opacity-100"
        }`}
      >
        <LiquidHeart active={isFavorite} size={14} />
      </button>

      {/* Bottom: Unadorned Swiss Typography (Directly on Image) */}
      <div className="absolute text-white bottom-0 inset-x-0 p-3.5 sm:p-4 z-10 pointer-events-none flex flex-col gap-1">
        {/* Bold Swiss Uppercase Title */}
        <h3 className="font-sans font-bold text-base sm:text-lg text-white tracking-tight line-clamp-2">
          {title}
        </h3>

        {/* Monospace Alignment Line */}
        {(effectiveShowMeta || (effectiveShowRating && rating)) && (
          <div className="flex items-center justify-between font-mono text-[11px] text-zinc-300 font-semibold">
            {effectiveShowMeta ? (
              <span>
                {year ? `${year} • ` : ""}
                {isTV ? "SERIES" : "FILM"}
              </span>
            ) : (
              <span />
            )}

            {effectiveShowRating && rating && (
              <span className="flex items-center gap-1 text-white font-bold">
                <Star size={10} className="fill-primary text-primary" />
                {rating}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
HomeCard.displayName = "HomeCard";

// ==========================================
// 2. PURE MINIMALIST MORE LIKE THIS CARD
// ==========================================
export const MoreLikeThisCard = memo(
  ({ item, index, isActive, onHover, ...props }) => {
    const [trailerKey, setTrailerKey] = useState(null);
    const [isMuted, setIsMuted] = useState(true);
    const [playVideo, setPlayVideo] = useState(false);

    const hasFetchedTrailer = useRef(false);
    const type = item.media_type || (item.first_air_date ? "tv" : "movie");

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
          if (err.name !== "AbortError") console.error(err);
        }
      };
      fetchTrailer();

      return () => controller.abort();
    }, [isActive, item.id, type]);

    useEffect(() => {
      let delayTimer;
      if (isActive) {
        delayTimer = setTimeout(() => setPlayVideo(true), 1500);
      } else {
        setPlayVideo(false);
      }
      return () => clearTimeout(delayTimer);
    }, [isActive]);

    return (
      <div
        {...props}
        onMouseEnter={() => onHover(index)}
        onClick={() => setIsMuted(!isMuted)}
        className={`group relative aspect-[16/9] sm:aspect-[2/3] rounded-xl overflow-hidden bg-card cursor-pointer transition-transform duration-300 ease-out transform-gpu [content-visibility:auto] ${
          isActive ? "scale-105 z-10" : "scale-100"
        }`}
      >
        {playVideo && trailerKey ? (
          <div className="absolute inset-0 w-full h-full bg-background">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1&mute=${
                isMuted ? 1 : 0
              }&controls=0&modestbranding=1&loop=1&playlist=${trailerKey}&playsinline=1`}
              className="w-[150%] h-[150%] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-90"
              allow="autoplay; encrypted-media"
              title="Trailer"
            />
            <button className="absolute top-2 right-2 bg-black/50 p-1.5 rounded-full z-20 text-white">
              {isMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
            </button>
          </div>
        ) : (
          <Image
            src={getImageUrl(item.backdrop_path || item.poster_path)}
            alt={item.title || item.name || "Media"}
            fill
            loading="lazy"
            sizes="(max-width: 640px) 50vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent opacity-80" />

        <div className="absolute bottom-0 p-3 w-full z-10 font-mono">
          <p className="text-foreground text-xs font-bold uppercase line-clamp-1">
            {item.title || item.name}
          </p>
        </div>
      </div>
    );
  },
);
MoreLikeThisCard.displayName = "MoreLikeThisCard";

// ==========================================
// 3. MORE LIKE THIS GRID
// ==========================================
export const MoreLikeThisGrid = memo(({ items }) => {
  const [activeIndex, setActiveIndex] = useState(null);
  const handleHover = useCallback((idx) => setActiveIndex(idx), []);

  if (!items || items.length === 0) {
    return (
      <div className="font-mono text-muted-foreground text-xs p-3">
        NO SIMILAR MEDIA.
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3"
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

export default HomeCard;
