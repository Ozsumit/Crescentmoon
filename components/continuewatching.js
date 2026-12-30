"use client";
import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Heart,
  Star,
  Trash2,
  Tv,
  Film,
  Play,
  X,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Rows,
  Clock,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, A11y } from "swiper/modules";
import useSettingsStore from "@/components/settings-store";
import { lockBodyScroll, unlockBodyScroll } from "@/lib/body-scroll-lock";
import "swiper/css";
import "swiper/css/navigation";

// --- UTILITIES ---
const getImagePath = (path) => {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `https://image.tmdb.org/t/p/w500${path.startsWith("/") ? path : `/${path}`}`;
};

const isTvMedia = (m) =>
  m?.type === "tv" ||
  m?.media_type === "tv" ||
  Boolean(m?.last_season_watched || m?.first_air_date);

const getMediaLink = (m) => {
  if (!m?.id) return "/";
  if (isTvMedia(m)) {
    return m.last_season_watched && m.last_episode_watched
      ? `/series/${m.id}/season/${m.last_season_watched}/${m.last_episode_watched}`
      : `/series/${m.id}`;
  }
  return `/movie/${m.id}`;
};

const formatWatchTime = (s) => {
  const num = Number(s);
  if (!num || Number.isNaN(num) || num <= 0) return "0m";
  const h = Math.floor(num / 3600);
  const m = Math.floor((num % 3600) / 60);
  if (h === 0) return `${Math.max(1, m)}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

// --- CONTINUE WATCHING CARD ---
const ContinueWatchingCard = ({
  media,
  isFavorite,
  handleFavoriteToggle,
  onRemoveClick,
  shouldConfirmRemove,
  confirmRemove,
}) => {
  const [imageError, setImageError] = useState(false);

  const isTV = isTvMedia(media);
  const title = media.title || media.name || "Untitled";
  const posterUrl = !imageError ? getImagePath(media.poster_path) : null;
  const href = getMediaLink(media);

  const currentWatched = Math.max(0, Number(media.progress?.watched) || 0);
  const totalDuration = Math.max(1, Number(media.progress?.duration) || 1);
  const progressPercent = Math.min(
    Math.max((currentWatched / totalDuration) * 100, 0),
    100,
  );
  const remainingSeconds = Math.max(0, totalDuration - currentWatched);
  const rating = Number(media.vote_average);

  return (
    <div className="group relative w-full aspect-[2/3] rounded-2xl overflow-hidden bg-card border border-border/60 shadow-lg hover:-translate-y-1.5 transition-transform duration-300 select-none">
      {/* Poster & Primary Link */}
      <Link href={href} className="absolute inset-0 block z-0">
        {posterUrl ? (
          <Image
            src={posterUrl}
            alt={title}
            fill
            loading="lazy"
            sizes="(max-width: 640px) 65vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full bg-muted flex items-center justify-center text-muted-foreground">
            {isTV ? <Tv size={32} /> : <Film size={32} />}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-black/20" />
      </Link>

      {/* Top Actions */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (shouldConfirmRemove) {
              onRemoveClick(media);
            } else {
              confirmRemove(media);
            }
          }}
          aria-label={`Remove ${title} from continue watching`}
          className="pointer-events-auto w-9 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-zinc-200 flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground hover:border-destructive transition-colors"
        >
          <X size={15} strokeWidth={2.5} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleFavoriteToggle(media);
          }}
          aria-label={
            isFavorite
              ? `Remove ${title} from favorites`
              : `Add ${title} to favorites`
          }
          aria-pressed={isFavorite}
          className={`pointer-events-auto w-9 h-9 rounded-full border backdrop-blur-md flex items-center justify-center transition-colors ${
            isFavorite
              ? "bg-primary border-primary text-primary-foreground"
              : "bg-black/55 border-white/15 text-zinc-200 hover:bg-white hover:text-black"
          }`}
        >
          <Heart size={15} className={isFavorite ? "fill-current" : ""} />
        </button>
      </div>

      {/* Bottom Info & Always-Accessible Resume Action */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 pointer-events-none flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-primary text-primary-foreground">
            {isTV && media.last_season_watched && media.last_episode_watched
              ? `S${media.last_season_watched} E${media.last_episode_watched}`
              : isTV
                ? "Series"
                : "Movie"}
          </span>
          {rating > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-200">
              <Star size={11} className="fill-amber-400 text-amber-400" />
              {rating.toFixed(1)}
            </span>
          )}
        </div>

        <h3 className="text-sm sm:text-base font-bold leading-snug line-clamp-2 text-white">
          {title}
        </h3>

        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300">
          <span className="inline-flex items-center gap-1">
            <Clock size={11} className="text-primary" />
            {progressPercent > 0
              ? `${formatWatchTime(remainingSeconds)} left`
              : "Start"}
          </span>
          <span className="font-bold">{Math.round(progressPercent)}%</span>
        </div>

        <Link
          href={href}
          className="pointer-events-auto w-full py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
        >
          <Play size={13} className="fill-current" />
          <span>{progressPercent > 95 ? "Watch Again" : "Resume"}</span>
        </Link>
      </div>

      {/* Bottom Progress Bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/15 z-20">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
};

// --- MAIN CONTINUE WATCHING CONTAINER ---
const ContinueWatching = () => {
  const [mediaItems, setMediaItems] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewAll, setViewAll] = useState(false);
  const [mediaToRemove, setMediaToRemove] = useState(null);
  const { confirmRemove: shouldConfirmRemove } = useSettingsStore();

  useEffect(() => {
    const loadStoredData = () => {
      try {
        const rawProgress = JSON.parse(
          localStorage.getItem("mediaProgress") || "{}",
        );
        const storedFavorites = JSON.parse(
          localStorage.getItem("favorites") || "[]",
        );

        const entries = Object.entries(rawProgress || {})
          .filter(([, val]) => val && typeof val === "object" && val.id)
          .map(([storageKey, val]) => ({ ...val, _storageKey: storageKey }))
          .sort((a, b) => (b.last_updated || 0) - (a.last_updated || 0));

        setMediaItems(entries);
        setFavorites(
          Array.isArray(storedFavorites)
            ? storedFavorites.map((fav) => fav?.id).filter(Boolean)
            : [],
        );
      } catch (error) {
        console.error("Error loading stored continue watching data:", error);
      }
      setIsLoading(false);
    };

    loadStoredData();
    window.addEventListener("storage", loadStoredData);
    return () => window.removeEventListener("storage", loadStoredData);
  }, []);

  const confirmRemove = useCallback(
    (mediaItemOverride) => {
      const itemToRemove = mediaItemOverride || mediaToRemove;
      if (!itemToRemove) return;

      setMediaItems((prev) =>
        prev.filter(
          (item) =>
            item._storageKey !== itemToRemove._storageKey &&
            item.id !== itemToRemove.id,
        ),
      );

      try {
        const progressData = JSON.parse(
          localStorage.getItem("mediaProgress") || "{}",
        );
        if (itemToRemove._storageKey) {
          delete progressData[itemToRemove._storageKey];
        }
        delete progressData[itemToRemove.id];
        localStorage.setItem("mediaProgress", JSON.stringify(progressData));
      } catch (error) {
        console.error("Error removing media:", error);
      }
      setMediaToRemove(null);
    },
    [mediaToRemove],
  );

  const handleFavoriteToggle = useCallback((mediaItem) => {
    const mediaId = mediaItem.id;
    setFavorites((prev) => {
      const isFav = prev.includes(mediaId);
      const newFavs = isFav
        ? prev.filter((id) => id !== mediaId)
        : [...prev, mediaId];
      try {
        const fullFavObjs = JSON.parse(
          localStorage.getItem("favorites") || "[]",
        );
        if (isFav) {
          localStorage.setItem(
            "favorites",
            JSON.stringify(fullFavObjs.filter((f) => f?.id !== mediaId)),
          );
        } else {
          const { _storageKey, ...cleanItem } = mediaItem;
          const exists = fullFavObjs.some((f) => f?.id === mediaId);
          if (!exists) {
            localStorage.setItem(
              "favorites",
              JSON.stringify([
                ...fullFavObjs,
                {
                  ...cleanItem,
                  media_type: isTvMedia(cleanItem) ? "tv" : "movie",
                  name: cleanItem.name || cleanItem.title,
                },
              ]),
            );
          }
        }
      } catch (e) {
        console.error(e);
      }
      return newFavs;
    });
  }, []);

  useEffect(() => {
    if (mediaToRemove) lockBodyScroll("cw-confirm-modal");
    else unlockBodyScroll("cw-confirm-modal");
    if (!mediaToRemove) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setMediaToRemove(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      unlockBodyScroll("cw-confirm-modal");
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mediaToRemove]);

  return (
    <div className="w-full max-w-[2400px] mx-auto px-4 md:px-8 py-8 sm:py-12 relative">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-xs font-mono text-primary uppercase tracking-widest">
              Library
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-black tracking-tight text-foreground">
            Continue Watching
          </h2>
        </div>

        {mediaItems.length > 0 && (
          <div className="flex items-center gap-2 bg-muted p-1.5 rounded-full border border-border self-start md:self-auto">
            <button
              type="button"
              onClick={() => setViewAll((v) => !v)}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-background/60 hover:bg-background text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
            >
              {viewAll ? <Rows size={14} /> : <LayoutGrid size={14} />}
              {viewAll ? "Carousel" : "Grid View"}
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="aspect-[2/3] bg-muted/50 rounded-2xl border border-border/40 animate-pulse"
            />
          ))}
        </div>
      ) : mediaItems.length > 0 ? (
        viewAll ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
            {mediaItems.map((media) => (
              <ContinueWatchingCard
                key={`${media._storageKey || media.id}-${media.type || "m"}`}
                media={media}
                isFavorite={favorites.includes(media.id)}
                handleFavoriteToggle={handleFavoriteToggle}
                onRemoveClick={setMediaToRemove}
                shouldConfirmRemove={shouldConfirmRemove}
                confirmRemove={confirmRemove}
              />
            ))}
          </div>
        ) : (
          <div className="relative group/swiper">
            <Swiper
              modules={[Navigation, A11y]}
              spaceBetween={20}
              slidesPerView={1.35}
              navigation={{ prevEl: ".cw-prev", nextEl: ".cw-next" }}
              breakpoints={{
                640: { slidesPerView: 2.3 },
                1024: { slidesPerView: 3.3 },
                1400: { slidesPerView: 4.3 },
                1600: { slidesPerView: 5.3 },
              }}
              className="!pb-4 !px-1"
            >
              {mediaItems.map((media) => (
                <SwiperSlide
                  key={`${media._storageKey || media.id}-${media.type || "m"}`}
                >
                  <ContinueWatchingCard
                    media={media}
                    isFavorite={favorites.includes(media.id)}
                    handleFavoriteToggle={handleFavoriteToggle}
                    onRemoveClick={setMediaToRemove}
                    shouldConfirmRemove={shouldConfirmRemove}
                    confirmRemove={confirmRemove}
                  />
                </SwiperSlide>
              ))}
            </Swiper>
            <button
              type="button"
              aria-label="Previous slide"
              className="cw-prev absolute left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 bg-card/90 text-foreground backdrop-blur-xl border border-border rounded-full flex items-center justify-center shadow-2xl hover:scale-105 hover:bg-foreground hover:text-background transition-all opacity-0 group-hover/swiper:opacity-100 hidden md:flex"
            >
              <ChevronLeft size={22} strokeWidth={2.5} />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              className="cw-next absolute right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 bg-card/90 text-foreground backdrop-blur-xl border border-border rounded-full flex items-center justify-center shadow-2xl hover:scale-105 hover:bg-foreground hover:text-background transition-all opacity-0 group-hover/swiper:opacity-100 hidden md:flex"
            >
              <ChevronRight size={22} strokeWidth={2.5} />
            </button>
          </div>
        )
      ) : (
        <div className="border border-dashed border-border rounded-2xl p-6 sm:p-12 text-center bg-card">
          <div className="w-14 h-14 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 border border-border">
            <Tv size={26} className="text-muted-foreground" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-1.5">
            Nothing in progress yet
          </h3>
          <p className="text-sm text-muted-foreground mb-6">
            Start watching movies or series, and your playback progress will
            appear here.
          </p>
          <Link
            href="/movie"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-2.5 rounded-full font-bold text-xs uppercase tracking-wider hover:opacity-90 transition-opacity"
          >
            Explore Movies
          </Link>
        </div>
      )}

      {/* --- CONFIRMATION DIALOG MODAL --- */}
      <AnimatePresence>
        {mediaToRemove && (
          <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 bg-background/70 backdrop-blur-sm"
              onClick={() => setMediaToRemove(null)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="cw-remove-title"
              className="bg-card border border-border p-6 sm:p-8 rounded-3xl shadow-2xl max-w-sm w-full relative z-10"
            >
              <button
                type="button"
                onClick={() => setMediaToRemove(null)}
                aria-label="Close"
                className="absolute top-4 right-4 flex items-center justify-center w-9 h-9 bg-muted border border-border rounded-full text-muted-foreground hover:text-foreground transition-colors"
              >
                <X size={16} strokeWidth={2.5} />
              </button>

              <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive mb-5 border border-destructive/20">
                <Trash2 size={20} strokeWidth={2.5} />
              </div>

              <h3
                id="cw-remove-title"
                className="text-xl font-bold text-foreground mb-2 pr-8 tracking-tight"
              >
                Remove Title?
              </h3>

              <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
                Are you sure you want to remove{" "}
                <span className="text-foreground font-bold">
                  &ldquo;{mediaToRemove.title || mediaToRemove.name}&rdquo;
                </span>{" "}
                from your watch list? You will lose your tracked progress.
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setMediaToRemove(null)}
                  className="flex-1 px-4 py-3 rounded-full bg-muted hover:bg-muted/80 text-foreground text-sm font-bold transition-colors border border-border"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => confirmRemove()}
                  className="flex-1 px-4 py-3 rounded-full bg-destructive text-destructive-foreground text-sm font-bold transition-opacity hover:opacity-90 flex items-center justify-center gap-2"
                >
                  <Trash2 size={16} />
                  Remove
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style jsx global>{`
        .swiper-button-disabled {
          opacity: 0 !important;
          pointer-events: none;
        }
      `}</style>
    </div>
  );
};

export default ContinueWatching;
