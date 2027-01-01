"use client";
import React, { useState, useEffect, useCallback, memo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, Calendar, PlayCircle } from "lucide-react";
import { LiquidHeart } from "@/components/ui/liquid-heart";

const HorizontalHomeCard = memo(({ MovieCard, className }) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  // Safely determine if it's TV or Movie
  const isTV =
    MovieCard.media_type === "tv" || MovieCard.first_air_date !== undefined;
  const title = isTV ? MovieCard.name : MovieCard.title;
  const linkPath = isTV ? `/series/${MovieCard.id}` : `/movie/${MovieCard.id}`;

  const getImagePath = () => {
    if (MovieCard.poster_path)
      return `https://image.tmdb.org/t/p/w342/${MovieCard.poster_path}`;
    return "https://i.imgur.com/HIYYPtZ.png";
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).getFullYear();
  };

  // --- FAVORITE LOGIC OPTIMIZED ---
  useEffect(() => {
    const favorites = JSON.parse(localStorage.getItem("favorites")) || [];
    setIsFavorite(favorites.some((item) => item.id === MovieCard.id));
  }, [MovieCard.id]);

  // Wrapped in useCallback so it doesn't recreate on every render
  const handleFavoriteToggle = useCallback(
    (e) => {
      // 1. PREVENT NAVIGATION (Crucial for UX inside a Link container)
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }

      // 2. Optimistic UI Update
      const newStatus = !isFavorite;
      setIsFavorite(newStatus);

      // 3. Update Storage
      const favorites = JSON.parse(localStorage.getItem("favorites")) || [];
      if (!newStatus) {
        const updated = favorites.filter((item) => item.id !== MovieCard.id);
        localStorage.setItem("favorites", JSON.stringify(updated));
      } else {
        if (!favorites.some((item) => item.id === MovieCard.id)) {
          favorites.push(MovieCard);
          localStorage.setItem("favorites", JSON.stringify(favorites));
        }
      }
    },
    [isFavorite, MovieCard],
  );

  return (
    <div
      className="w-full transform-gpu relative group [content-visibility:auto] [contain-intrinsic-size:320px_160px]"
    >
      {/* FAVORITE BUTTON */}
      <button
        type="button"
        onClick={handleFavoriteToggle}
        aria-label={isFavorite ? `Remove ${title} from favorites` : `Add ${title} to favorites`}
        aria-pressed={isFavorite}
        className={`absolute top-2 right-2 sm:top-3 sm:right-3 z-20 w-11 h-11 sm:w-9 sm:h-9 flex items-center justify-center rounded-full shadow-md border transform-gpu transition-transform duration-150 ease-out md:hover:scale-110 active:scale-90 touch-manipulation ${
          isFavorite
            ? "bg-destructive border-destructive text-destructive-foreground"
            : "bg-background/85 border-border text-foreground md:hover:bg-background"
        }`}
      >
        <LiquidHeart
          active={isFavorite}
          size={16}
          className={isFavorite ? "text-rose-400" : "text-neutral-400"}
        />
      </button>

      {/* MAIN CARD LINK */}
      <Link
        href={linkPath}
        prefetch={false}
        className={`flex w-full h-40 bg-card rounded-[2rem] overflow-hidden border border-border shadow-md md:hover:shadow-xl md:hover:border-foreground/20 active:scale-[0.98] transform-gpu transition-transform duration-150 ease-out touch-manipulation ${className || ""}`}
      >
        {/* --- LEFT: IMAGE --- */}
        <div className="p-2 h-full w-[104px] min-[400px]:w-[120px] flex-shrink-0">
          <div className="relative h-full w-full rounded-[1.5rem] overflow-hidden bg-neutral-900 shadow-inner">
            <Image
              src={getImagePath()}
              alt={title}
              fill
              loading="lazy"
              decoding="async"
              sizes="120px"
              className={`object-cover transform-gpu transition-[opacity,transform] duration-200 ease-out ${
                imageLoaded ? "opacity-100" : "opacity-0"
              } md:group-hover:scale-105`}
              onLoad={() => setImageLoaded(true)}
            />
          </div>
        </div>

        {/* --- RIGHT: INFO --- */}
        <div className="flex-1 min-w-0 py-3 pr-3 sm:pr-4 pl-1.5 sm:pl-2 flex flex-col justify-center gap-1.5 relative">
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-bold px-2.5 py-1 rounded-md transition-colors duration-300 ${
                isTV
                  ? "bg-primary text-primary-foreground group-hover:opacity-90"
                  : "bg-secondary text-secondary-foreground group-hover:opacity-90"
              }`}
            >
              {isTV ? "TV" : "FILM"}
            </span>

            {MovieCard.vote_average > 0 && (
              <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-muted text-foreground text-[10px] font-bold">
                <Star size={10} className="fill-foreground" />
                {MovieCard.vote_average?.toFixed(1)}
              </div>
            )}
          </div>

          <div className="pr-10 sm:pr-8">
            <h3 className="text-base sm:text-lg font-bold text-foreground leading-tight line-clamp-1 mb-0.5 group-hover:text-primary transition-colors duration-300">
              {title}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
            <Calendar size={12} />
            <span>
              {formatDate(MovieCard.release_date || MovieCard.first_air_date)}
            </span>
          </div>

          <p className="text-[11px] text-muted-foreground line-clamp-1 leading-relaxed">
            {MovieCard.overview || "No description available."}
          </p>

          <div className="mt-auto flex justify-end">
            <div
              className="bg-primary text-primary-foreground px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm hover:brightness-110 active:scale-95 transition-transform"
            >
              <PlayCircle
                size={14}
                className="fill-primary-foreground text-primary"
              />
              WATCH
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
});

HorizontalHomeCard.displayName = "HorizontalHomeCard";

export default HorizontalHomeCard;
