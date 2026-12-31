"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Download,
  Film,
  Tv,
  LayoutGrid,
  List,
  Search,
  X,
  Star,
  Calendar,
  Trash2,
  Bookmark,
  ArrowUpRight,
} from "lucide-react";
import { useTabGlide, TabGlideIndicator } from "@/components/ui/tab-pill-glide";
import { HoldToConfirmButton } from "@/components/ui/hold-to-confirm";
import { LiquidHeart } from "@/components/ui/liquid-heart";
import HomeCard from "./HomeCard";

const isTvItem = (item) =>
  item?.media_type === "tv" ||
  (!item?.media_type && Boolean(item?.first_air_date && !item?.release_date));

const getItemTitle = (item) =>
  (isTvItem(item) ? item?.name || item?.title : item?.title || item?.name) ||
  "Untitled";

const getItemYear = (item) => {
  const date = item?.release_date || item?.first_air_date;
  if (!date) return "";
  const year = new Date(date).getFullYear();
  return Number.isFinite(year) ? String(year) : "";
};

const FavoriteListRow = ({ item, onToggleFavorite }) => {
  const tv = isTvItem(item);
  const title = getItemTitle(item);
  const year = getItemYear(item);
  const href = tv ? `/series/${item.id}` : `/movie/${item.id}`;
  const rating = Number(item?.vote_average);
  const poster = item?.poster_path
    ? `https://image.tmdb.org/t/p/w185${item.poster_path}`
    : null;

  return (
    <div className="group flex items-center gap-3 sm:gap-4 p-2.5 sm:p-3 rounded-2xl bg-card border border-border/70 hover:border-border transition-colors">
      <Link
        href={href}
        className="relative w-14 h-20 sm:w-16 sm:h-24 rounded-xl overflow-hidden bg-muted shrink-0"
      >
        {poster ? (
          <Image
            src={poster}
            alt={title}
            fill
            loading="lazy"
            sizes="64px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            {tv ? <Tv size={18} /> : <Film size={18} />}
          </div>
        )}
      </Link>

      <Link href={href} className="flex-1 min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1 uppercase tracking-wider font-mono text-[10px]">
            {tv ? <Tv size={11} /> : <Film size={11} />}
            {tv ? "Series" : "Movie"}
          </span>
          {year && (
            <>
              <span className="opacity-40">•</span>
              <span className="inline-flex items-center gap-1">
                <Calendar size={11} />
                {year}
              </span>
            </>
          )}
          {rating > 0 && (
            <>
              <span className="opacity-40">•</span>
              <span className="inline-flex items-center gap-1 text-foreground font-semibold">
                <Star size={11} className="fill-amber-400 text-amber-400" />
                {rating.toFixed(1)}
              </span>
            </>
          )}
        </div>

        <h3 className="text-sm sm:text-base font-bold text-foreground truncate group-hover:text-primary transition-colors">
          {title}
        </h3>

        {item?.overview && (
          <p className="hidden sm:block text-xs text-muted-foreground line-clamp-1">
            {item.overview}
          </p>
        )}
      </Link>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onToggleFavorite(item)}
          aria-label={`Remove ${title} from favourites`}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors press-feedback"
        >
          <LiquidHeart active={true} size={16} />
        </button>
        <Link
          href={href}
          aria-label={`Open ${title}`}
          className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-muted text-muted-foreground hover:text-foreground hover:bg-accent transition-colors press-feedback"
        >
          <ArrowUpRight size={16} />
        </Link>
      </div>
    </div>
  );
};

const FavoriteDisplay = ({
  favorites = [],
  activeTab,
  onTabChange,
  toggleFavorite,
  onClearAll,
}) => {
  const [viewMode, setViewMode] = useState("grid");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  const [isSaving, setIsSaving] = useState(false);
  const exportRef = useRef(null);

  const tabs = [
    { id: "all", label: "All", icon: Bookmark },
    { id: "movies", label: "Movies", icon: Film },
    { id: "series", label: "Series", icon: Tv },
  ];

  const {
    containerRef: favTabsRef,
    registerTab: registerFavTab,
    indicator: favTabIndicator,
  } = useTabGlide(activeTab, [favorites.length]);

  const filteredFavorites = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const list = favorites.filter((item) => {
      const tv = isTvItem(item);
      if (activeTab === "movies" && tv) return false;
      if (activeTab === "series" && !tv) return false;

      if (normalizedQuery) {
        const title = getItemTitle(item).toLowerCase();
        if (!title.includes(normalizedQuery)) return false;
      }
      return true;
    });

    if (sortBy === "rating") {
      return [...list].sort(
        (a, b) => (Number(b.vote_average) || 0) - (Number(a.vote_average) || 0),
      );
    }
    if (sortBy === "title") {
      return [...list].sort((a, b) =>
        getItemTitle(a).localeCompare(getItemTitle(b)),
      );
    }
    if (sortBy === "year") {
      return [...list].sort(
        (a, b) => (Number(getItemYear(b)) || 0) - (Number(getItemYear(a)) || 0),
      );
    }
    return list;
  }, [favorites, activeTab, query, sortBy]);

  const handleSaveAsPicture = async () => {
    if (!exportRef.current || filteredFavorites.length === 0) return;
    setIsSaving(true);
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(exportRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#0a0a0a",
      });
      const link = document.createElement("a");
      link.download = `favourites-${new Date().toISOString().split("T")[0]}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("Failed to export image:", err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        {/* Gliding Tabs */}
        <div
          ref={favTabsRef}
          className="relative inline-flex items-center p-1 rounded-full bg-card border border-border/70 w-fit max-w-full overflow-x-auto scrollbar-none"
        >
          <TabGlideIndicator
            indicator={favTabIndicator}
            variant="pill"
            className="inset-y-1 bg-primary shadow-sm"
          />
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                ref={registerFavTab(tab.id)}
                onClick={() => onTabChange(tab.id)}
                className={`relative z-10 flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap press-feedback ${
                  isActive
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search, Sort, View & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px] sm:flex-none sm:w-52">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter saved..."
              aria-label="Filter saved titles"
              className="w-full h-10 pl-8 pr-8 rounded-full bg-card border border-border/70 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort favourites"
            className="h-10 px-3 rounded-full bg-card border border-border/70 text-xs font-semibold text-foreground focus:outline-none focus:border-primary/60 cursor-pointer"
          >
            <option value="recent">Recently Added</option>
            <option value="rating">Highest Rated</option>
            <option value="year">Newest Release</option>
            <option value="title">A – Z</option>
          </select>

          <div className="inline-flex items-center p-1 rounded-full bg-card border border-border/70">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              className={`flex items-center justify-center w-8 h-8 rounded-full transition-colors press-feedback ${
                viewMode === "grid"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              className={`flex items-center justify-center w-8 h-8 rounded-full transition-colors press-feedback ${
                viewMode === "list"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List size={14} />
            </button>
          </div>

          {filteredFavorites.length > 0 && (
            <button
              type="button"
              onClick={handleSaveAsPicture}
              disabled={isSaving}
              className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full bg-card border border-border/70 text-xs font-semibold text-foreground hover:bg-accent transition-colors disabled:opacity-50 press-feedback"
            >
              <Download size={14} />
              <span>{isSaving ? "Saving..." : "Export"}</span>
            </button>
          )}

          {favorites.length > 0 && onClearAll && (
            <HoldToConfirmButton
              onConfirm={onClearAll}
              holdingLabel="Hold to clear..."
              confirmedLabel="Cleared"
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full bg-card border border-border/70 text-xs font-semibold text-muted-foreground hover:text-destructive hover:border-destructive/40 transition-colors"
            >
              <Trash2 size={14} className="shrink-0" />
              <span className="truncate">Clear</span>
            </HoldToConfirmButton>
          )}
        </div>
      </div>

      {/* Results */}
      <div ref={exportRef} className="min-h-[360px]">
        {filteredFavorites.length > 0 ? (
          viewMode === "grid" ? (
            <div
              key={`${activeTab}-grid`}
              className="tab-panel-enter grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4 md:gap-5"
            >
              {filteredFavorites.map((item) => (
                <HomeCard key={`${isTvItem(item) ? "tv" : "movie"}-${item.id}`} MovieCard={item} />
              ))}
            </div>
          ) : (
            <div
              key={`${activeTab}-list`}
              className="tab-panel-enter flex flex-col gap-2.5 max-w-4xl"
            >
              {filteredFavorites.map((item) => (
                <FavoriteListRow
                  key={`${isTvItem(item) ? "tv" : "movie"}-${item.id}`}
                  item={item}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )
        ) : (
          <div className="tab-panel-enter flex flex-col items-center justify-center text-center py-16 px-4 rounded-3xl bg-card/40 border border-border/70">
            <div className="w-16 h-16 rounded-2xl bg-muted border border-border/70 flex items-center justify-center text-muted-foreground mb-5">
              <Bookmark size={28} strokeWidth={1.6} />
            </div>
            <h2 className="text-xl font-bold text-foreground mb-1.5">
              {query.trim()
                ? "No matching favourites"
                : activeTab === "all"
                  ? "No favourites yet"
                  : `No saved ${activeTab} yet`}
            </h2>
            <p className="text-sm text-muted-foreground max-w-sm mb-6">
              {query.trim()
                ? `Nothing in your saved list matches "${query.trim()}".`
                : "Tap the heart icon on any movie or series to save it here."}
            </p>
            {query.trim() ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-xs font-bold press-feedback"
              >
                Clear search
              </button>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  href="/movie"
                  className="px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity press-feedback"
                >
                  Browse Movies
                </Link>
                <Link
                  href="/series"
                  className="px-5 py-2.5 rounded-full bg-card border border-border text-foreground text-xs font-bold hover:bg-accent transition-colors press-feedback"
                >
                  Browse Series
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FavoriteDisplay;
