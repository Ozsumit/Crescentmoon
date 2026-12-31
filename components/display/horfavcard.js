"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Star, Calendar, Tv, Film, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { LiquidHeart } from "@/components/ui/liquid-heart";

// --- API PLACEHOLDER ---
const fetchMovieData = async (id, media_type) => {
  // In a real app, fetch data here.
  return {};
};

const HorizontalfavCard = ({ favoriteItem, toggleFavorite }) => {
  const [isFavorite, setIsFavorite] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [movieData, setMovieData] = useState({
    ...favoriteItem,
    number_of_seasons: "N/A",
  });
  const [isLoading, setIsLoading] = useState(true);

  // --- DATA FETCHING (Preserved) ---
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      if (favoriteItem.media_type === "tv" && !movieData.number_of_seasons) {
        const data = await fetchMovieData(
          favoriteItem.id,
          favoriteItem.media_type,
        );
        if (data) {
          setMovieData((prev) => ({
            ...prev,
            ...data,
            media_type: favoriteItem.media_type,
          }));
        }
      } else {
        setMovieData({
          ...favoriteItem,
          media_type: favoriteItem.media_type,
          release_date: favoriteItem.release_date,
          first_air_date: favoriteItem.first_air_date,
        });
      }
      setIsLoading(false);
    };
    fetchData();
  }, [favoriteItem]);

  // --- FAVORITE SYNC (Preserved) ---
  useEffect(() => {
    const favorites = JSON.parse(localStorage.getItem("favorites")) || [];
    setIsFavorite(favorites.some((item) => item.id === favoriteItem.id));
  }, [favoriteItem.id]);

  // --- HELPERS ---
  const isTV =
    movieData.media_type === "tv" ||
    (movieData.first_air_date && !movieData.release_date);

  const getImagePath = () => {
    if (movieData.poster_path)
      return `https://image.tmdb.org/t/p/w500/${movieData.poster_path}`;
    if (movieData.still_path)
      return `https://image.tmdb.org/t/p/w500/${movieData.still_path}`;
    return "/placeholder.svg";
  };

  const getLink = () => {
    if (isTV) return `/series/${movieData.id}`;
    if (movieData.release_date) return `/movie/${movieData.id}`;
    return "#";
  };

  const renderTitle = () => {
    return isTV
      ? movieData.name || "Unknown Series"
      : movieData.title || "Unknown Movie";
  };

  const getYear = () => {
    const date = movieData.release_date || movieData.first_air_date;
    return date ? new Date(date).getFullYear() : "N/A";
  };

  const handleFavoriteToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(favoriteItem);
    setIsFavorite(!isFavorite);
  };

  // --- LOADING STATE ---
  if (isLoading && !movieData.title && !movieData.name) {
    return (
      <div className="flex flex-row w-full bg-card border border-border/50 rounded-2xl overflow-hidden">
        <Skeleton className="w-24 sm:w-40 md:w-48 aspect-[2/3] shrink-0 rounded-none border-0" />
        <div className="flex-1 p-4 sm:p-6 flex flex-col justify-center gap-3">
          <Skeleton className="h-5 w-2/3 rounded" />
          <Skeleton className="h-3.5 w-full rounded" />
          <Skeleton className="h-3.5 w-4/5 rounded" />
        </div>
      </div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="group relative w-full bg-card backdrop-blur-sm border border-border rounded-2xl overflow-hidden transition-all duration-300 hover:bg-card/80 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/50"
    >
      <Link href={getLink()} className="flex flex-row h-full">
        {/* --- LEFT: IMAGE SPINE --- */}
        <div className="relative w-24 sm:w-40 md:w-48 aspect-[2/3] sm:aspect-auto sm:h-auto flex-shrink-0 overflow-hidden">
          {/* Image */}
          <Image
            src={getImagePath() || "/placeholder.svg"}
            alt={renderTitle()}
            fill
            className={`object-cover transition-all duration-700 ease-in-out group-hover:scale-105 ${
              imageLoaded ? "opacity-100" : "opacity-0"
            }`}
            onLoad={() => setImageLoaded(true)}
            onError={(e) => {
              e.currentTarget.src = "/placeholder.svg";
            }}
            unoptimized
          />

          {/* Shine Effect on Hover */}
          <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out z-10" />

          {/* Type Badge (Absolute on Mobile, Hidden on Desktop as it moves to text area) */}
          <div className="absolute top-3 left-3 sm:hidden">
            <div className="px-2 py-1 bg-background/60 backdrop-blur-md rounded border border-border text-[10px] font-bold text-foreground uppercase">
              {isTV ? "TV" : "MOV"}
            </div>
          </div>
        </div>

        {/* --- RIGHT: CONTENT GRID --- */}
        <div className="flex-1 min-w-0 p-3 sm:p-5 md:p-6 flex flex-col relative z-20">
          {/* Header Row */}
          <div className="flex justify-between items-start gap-4">
            <div>
              {/* Meta Row (Swiss Style) */}
              <div className="flex flex-wrap items-center gap-3 mb-2 text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
                <span
                  className={`flex items-center gap-1.5 ${
                    isTV ? "text-secondary" : "text-primary"
                  }`}
                >
                  {isTV ? <Tv size={12} /> : <Film size={12} />}
                  {isTV ? "Series" : "Movie"}
                </span>
                <span className="w-px h-3 bg-border" />
                <span className="flex items-center gap-1.5">
                  <Calendar size={12} />
                  {getYear()}
                </span>
                {movieData.vote_average > 0 && (
                  <>
                    <span className="w-px h-3 bg-border" />
                    <span className="flex items-center gap-1.5 text-accent-foreground">
                      <Star size={12} fill="currentColor" />
                      {movieData.vote_average.toFixed(1)}
                    </span>
                  </>
                )}
              </div>

              {/* Title */}
              <h3 className="text-base sm:text-xl md:text-2xl font-black break-words text-foreground leading-tight group-hover:text-primary transition-colors">
                {renderTitle()}
              </h3>
            </div>

            {/* Favorite Action */}
            <button
              onClick={handleFavoriteToggle}
              className="flex items-center justify-center flex-shrink-0 w-11 h-11 sm:w-auto sm:h-auto sm:p-2.5 rounded-full bg-foreground/5 border border-border hover:bg-foreground/10 text-muted-foreground hover:text-primary transition-all active:scale-95 group/heart"
            >
              <LiquidHeart
                active={isFavorite}
                size={18}
                className={isFavorite ? "text-primary" : ""}
              />
            </button>
          </div>

          {/* Overview */}
          <div className="mt-2 sm:mt-4 mb-3 sm:mb-6 flex-1">
            <p className="text-sm text-muted-foreground line-clamp-2 md:line-clamp-3 leading-relaxed">
              {movieData.overview || "No overview available for this title."}
            </p>
          </div>

          {/* Footer / CTA */}
          <div className="mt-auto pt-4 border-t border-border flex items-center justify-between">
            <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono text-muted-foreground uppercase">
              ID: {movieData.id}
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-foreground uppercase tracking-wider group/link">
              <span>View Details</span>
              <div className="w-6 h-6 rounded-full bg-foreground/10 flex items-center justify-center group-hover/link:bg-foreground/20 transition-colors">
                <ArrowUpRight
                  size={12}
                  className="group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform"
                />
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default HorizontalfavCard;
