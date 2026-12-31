"use client";

import React, { useEffect, useState, useCallback } from "react";
import FavoriteDisplay from "@/components/display/favouriteDisplay";
import { Skeleton, PosterCardSkeleton } from "@/components/ui/skeleton";

const readStoredFavorites = () => {
  try {
    const raw = localStorage.getItem("favorites");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.id) : [];
  } catch {
    return [];
  }
};

const writeStoredFavorites = (list) => {
  try {
    localStorage.setItem("favorites", JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
};

const FavoritesPage = () => {
  const [favorites, setFavorites] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setFavorites(readStoredFavorites());
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const handleStorage = (e) => {
      if (!e.key || e.key === "favorites") {
        setFavorites(readStoredFavorites());
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const toggleFavorite = useCallback((item) => {
    setFavorites((prev) => {
      const exists = prev.some((fav) => fav.id === item.id);
      const next = exists
        ? prev.filter((fav) => fav.id !== item.id)
        : [item, ...prev];
      if (!writeStoredFavorites(next)) {
        setError("Could not save changes to your browser storage.");
        return prev;
      }
      setError(null);
      return next;
    });
  }, []);

  const clearAllFavorites = useCallback(() => {
    if (!writeStoredFavorites([])) {
      setError("Could not clear saved items.");
      return;
    }
    setFavorites([]);
    setError(null);
  }, []);

  const movieCount = favorites.filter(
    (item) => item.media_type === "movie" || (!item.media_type && item.release_date && !item.first_air_date),
  ).length;
  const seriesCount = favorites.filter(
    (item) => item.media_type === "tv" || (!item.media_type && item.first_air_date),
  ).length;

  return (
    <div className="min-h-screen pt-20 md:pt-24 pb-20 bg-background text-foreground selection:bg-primary/30">
      <div className="mx-auto max-w-[2000px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6 sm:mb-8 pb-6 border-b border-border/70 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-foreground">
              Favourites
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Movies and series saved on this device.
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="px-3.5 py-2 rounded-xl bg-card border border-border/70 flex items-baseline gap-2">
              <span className="text-lg sm:text-xl font-bold text-foreground tabular-nums">
                {favorites.length}
              </span>
              <span className="text-[11px] font-medium text-muted-foreground">
                Total
              </span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-card border border-border/70 flex items-baseline gap-2">
              <span className="text-lg sm:text-xl font-bold text-primary tabular-nums">
                {movieCount}
              </span>
              <span className="text-[11px] font-medium text-muted-foreground">
                Movies
              </span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-card border border-border/70 flex items-baseline gap-2">
              <span className="text-lg sm:text-xl font-bold text-foreground tabular-nums">
                {seriesCount}
              </span>
              <span className="text-[11px] font-medium text-muted-foreground">
                Series
              </span>
            </div>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <Skeleton className="h-10 w-64 rounded-full" />
              <Skeleton className="h-10 w-36 rounded-full" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4 md:gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <PosterCardSkeleton key={idx} />
              ))}
            </div>
          </div>
        ) : (
          <FavoriteDisplay
            favorites={favorites}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            toggleFavorite={toggleFavorite}
            onClearAll={clearAllFavorites}
          />
        )}
      </div>
    </div>
  );
};

export default FavoritesPage;
