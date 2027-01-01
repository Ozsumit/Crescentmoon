"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Pause,
  Play,
  Star,
  Volume2,
  VolumeX,
  Tv,
  Film,
  Calendar,
  Heart,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import ShareButton from "@/components/ShareButton";
import useSettingsStore from "@/components/settings-store";
import { SITE_THEMES } from "@/lib/themes";

// --- SKELETON LOADER (hoisted outside component to prevent remounts) ---
const SpotlightSkeleton = () => (
  <div className="relative w-full h-[100svh] bg-background overflow-hidden flex flex-col justify-end pb-[max(2rem,env(safe-area-inset-bottom))] px-5 md:pb-12 md:px-12 lg:px-16 max-w-[2400px] mx-auto">
    <div className="w-full max-w-2xl space-y-4 md:space-y-6 mb-2 md:mb-6">
      <div className="hidden md:flex items-center gap-3">
        <Skeleton className="w-24 h-7 rounded-lg" />
        <Skeleton className="w-20 h-7 rounded-lg" />
        <Skeleton className="w-16 h-7 rounded-lg" />
      </div>
      <Skeleton className="w-3/4 h-10 md:h-16 rounded-xl" />
      <div className="hidden md:block space-y-2.5">
        <Skeleton className="w-full h-4 rounded" />
        <Skeleton className="w-5/6 h-4 rounded" />
      </div>
      <div className="flex items-center justify-center md:justify-start gap-3 pt-1">
        <Skeleton className="w-full max-w-xs md:w-36 h-12 rounded-xl" />
        <Skeleton className="hidden md:block w-32 h-12 rounded-xl" />
      </div>
    </div>
  </div>
);

const SpotlightCarousel = ({
  initialSpotlights = null,
  showTrailers = true,
  autoPlay = true,
}) => {
  const userAutoplayTrailers = useSettingsStore((s) => s.autoplayTrailers);
  const dataSaver = useSettingsStore((s) => s.dataSaver);
  const siteTheme = useSettingsStore((s) => s.siteTheme);
  const isLightTheme = (SITE_THEMES[siteTheme] || SITE_THEMES.midnight)?.type === "light";
  const effectiveShowTrailers =
    showTrailers && userAutoplayTrailers !== false && !dataSaver;
  const hasInitial =
    Array.isArray(initialSpotlights) && initialSpotlights.length > 0;
  const [spotlights, setSpotlights] = useState(() =>
    hasInitial ? initialSpotlights : [],
  );
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(!autoPlay);
  const [isMuted, setIsMuted] = useState(true);
  const [trailers, setTrailers] = useState({});
  const [logos, setLogos] = useState({});
  const [isMounted, setIsMounted] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);
  const [isLoading, setIsLoading] = useState(!hasInitial);
  const [isMobile, setIsMobile] = useState(false);
  const [loadedSlides, setLoadedSlides] = useState(() => ({}));

  const iframeRef = useRef(null);
  const autoplayRef = useRef(null);
  const fetchedDetailsRef = useRef(new Set());

  const currentTrailerKey = spotlights[currentSlide]
    ? trailers[spotlights[currentSlide].id]
    : null;

  const sendYTCommand = useCallback((func, args = []) => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }),
      "https://www.youtube.com",
    );
  }, []);

  const stopAutoplay = useCallback(() => {
    if (autoplayRef.current) {
      clearInterval(autoplayRef.current);
      autoplayRef.current = null;
    }
  }, []);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    setIsMounted(true);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    if (hasInitial) {
      setSpotlights((prev) => (prev === initialSpotlights ? prev : initialSpotlights));
      setIsLoading(false);
      return;
    }

    const fetchSpotlights = async () => {
      setIsLoading(true);
      try {
        const response = await fetch("/api/tmdb/discover?type=movie&page=1");
        const data = await response.json();
        const results = data.results?.slice(0, 10) || [];
        setSpotlights(results);
      } catch (error) {
        if (process.env.NODE_ENV === "development") {
          console.warn("Spotlight fetch skipped:", error?.message || error);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchSpotlights();
  }, [hasInitial, initialSpotlights]);

  const fetchMediaDetails = useCallback(async (id, mediaType) => {
    if (!id) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;

    const key = `${mediaType || "movie"}-${id}`;
    if (fetchedDetailsRef.current.has(key)) return;
    fetchedDetailsRef.current.add(key);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const res = await fetch(
        `/api/tmdb/details?type=${mediaType || "movie"}&id=${id}&kind=videos_logo`,
        { signal: controller.signal },
      );
      if (!res.ok) return;
      const data = await res.json();

      if (data.trailerKey) {
        setTrailers((prev) => ({ ...prev, [id]: data.trailerKey }));
      }
      if (data.logoPath) {
        setLogos((prev) => ({ ...prev, [id]: data.logoPath }));
      }
    } catch (error) {
      // Ignore expected cancellations, offline errors, and Safari "Load failed" aborts
      const msg = String(error?.message || "");
      const isTransient =
        error?.name === "AbortError" ||
        msg === "Load failed" ||
        msg === "Failed to fetch" ||
        (typeof navigator !== "undefined" && navigator.onLine === false);
      if (!isTransient && process.env.NODE_ENV === "development") {
        console.warn("Spotlight details fetch skipped:", msg);
      }
    } finally {
      clearTimeout(timer);
    }
  }, []);

  // Reset trailer visibility whenever the slide or trailer key changes
  useEffect(() => {
    setShowTrailer(false);
  }, [currentSlide, currentTrailerKey]);

  // Listen to YouTube IFrame postMessage events so we only reveal the iframe when actually playing
  useEffect(() => {
    if (isMobile) return;

    const handleMessage = (event) => {
      if (event.origin !== "https://www.youtube.com") return;
      if (
        iframeRef.current &&
        event.source !== iframeRef.current.contentWindow
      ) {
        return;
      }

      try {
        const data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;

        if (data?.event === "onReady") {
          sendYTCommand(isMuted ? "mute" : "unMute");
          sendYTCommand("playVideo");
          return;
        }

        const state =
          data?.event === "onStateChange"
            ? data.info
            : data?.event === "infoDelivery"
              ? data.info?.playerState
              : undefined;

        if (state === 1) {
          // 1 = PLAYING
          setShowTrailer(true);
        } else if (state === 0 || state === 2 || state === -1) {
          // 0 = ENDED, 2 = PAUSED, -1 = UNSTARTED
          setShowTrailer(false);
        }
      } catch {
        // Ignore non-JSON messages
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [isMobile, isMuted, sendYTCommand]);

  // Carousel auto-advance timer
  useEffect(() => {
    stopAutoplay();
    if (!isLoading && spotlights.length > 0 && !isPaused) {
      autoplayRef.current = setInterval(() => {
        setShowTrailer(false);
        setCurrentSlide((prev) => (prev + 1) % spotlights.length);
      }, 10000);
    }
    return () => stopAutoplay();
  }, [isPaused, currentSlide, isLoading, spotlights.length, stopAutoplay]);

  // Favorites state synced with localStorage
  const [favoriteIds, setFavoriteIds] = useState(() => new Set());

  useEffect(() => {
    const readFavs = () => {
      try {
        const list = JSON.parse(localStorage.getItem("favorites") || "[]");
        if (Array.isArray(list)) {
          setFavoriteIds(new Set(list.map((i) => String(i?.id))));
        }
      } catch {
        /* ignore storage errors */
      }
    };
    readFavs();
    window.addEventListener("storage", readFavs);
    return () => window.removeEventListener("storage", readFavs);
  }, []);

  const toggleSpotlightFavorite = useCallback((item) => {
    if (!item?.id) return;
    try {
      const list = JSON.parse(localStorage.getItem("favorites") || "[]");
      const safeList = Array.isArray(list) ? list : [];
      const key = String(item.id);
      const exists = safeList.some((i) => String(i?.id) === key);
      const next = exists
        ? safeList.filter((i) => String(i?.id) !== key)
        : [
            ...safeList,
            {
              ...item,
              media_type: item.media_type === "tv" ? "tv" : "movie",
            },
          ];
      localStorage.setItem("favorites", JSON.stringify(next));
      setFavoriteIds(new Set(next.map((i) => String(i?.id))));
    } catch {
      /* ignore storage errors */
    }
  }, []);

  // Fetch details for current slide (and prefetch next slide only on desktop)
  // Deliberately omit trailers/logos from deps to prevent re-running/cancelling on each update
  useEffect(() => {
    if (spotlights.length === 0) return;
    const currentItem = spotlights[currentSlide];
    if (currentItem) {
      fetchMediaDetails(currentItem.id, currentItem.media_type);
    }

    if (isMobile) return;

    const timer = setTimeout(() => {
      const nextSlide = (currentSlide + 1) % spotlights.length;
      const nextItem = spotlights[nextSlide];
      if (nextItem) {
        fetchMediaDetails(nextItem.id, nextItem.media_type);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [currentSlide, spotlights, fetchMediaDetails, isMobile]);

  const handleNextSlide = () => {
    setShowTrailer(false);
    setCurrentSlide((prev) => (prev + 1) % spotlights.length);
  };

  const handlePrevSlide = () => {
    setShowTrailer(false);
    setCurrentSlide((prev) => (prev === 0 ? spotlights.length - 1 : prev - 1));
  };

  const handleDragEnd = (_, info) => {
    if (info.offset.x < -40) handleNextSlide();
    else if (info.offset.x > 40) handlePrevSlide();
  };

  const togglePause = () => {
    setIsPaused((prev) => !prev);
  };

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      sendYTCommand(next ? "mute" : "unMute");
      return next;
    });
  };

  if (isLoading && !hasInitial) return <SpotlightSkeleton />;
  if (!spotlights.length || !spotlights[currentSlide])
    return (
      <div className="bg-background text-foreground p-10 flex h-[100svh] items-center justify-center">
        No content available
      </div>
    );

  const currentItem = spotlights[currentSlide];
  const isFavorited = favoriteIds.has(String(currentItem.id));
  const title = currentItem.title || currentItem.name || "Untitled";
  const releaseYear = (
    currentItem.release_date ||
    currentItem.first_air_date ||
    ""
  ).split("-")[0];
  const description = currentItem.overview || "No description available.";

  // Mobile uses TMDB poster art; Desktop uses w1280 backdrop art (faster LCP than original)
  const posterImage = currentItem.poster_path
    ? `https://image.tmdb.org/t/p/w780${currentItem.poster_path}`
    : `https://image.tmdb.org/t/p/w1280${currentItem.backdrop_path}`;

  const backdropImage = currentItem.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${currentItem.backdrop_path}`
    : posterImage;

  const trailerKey = trailers[currentItem.id];
  const logoPath = logos[currentItem.id]
    ? `https://image.tmdb.org/t/p/w500${logos[currentItem.id]}`
    : null;
  const rating = currentItem.vote_average?.toFixed(1) || "N/A";
  const isTV = currentItem.media_type === "tv";
  const href = isTV ? `/series/${currentItem.id}` : `/movie/${currentItem.id}`;

  const handleIframeLoad = () => {
    // Subscribe to YouTube player events
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "listening", id: trailerKey }),
      "https://www.youtube.com",
    );
    // Explicitly sync mute state and nudge playback
    sendYTCommand(isMuted ? "mute" : "unMute");
    sendYTCommand("playVideo");
  };

  return (
    <div
      className={
        isLightTheme
          ? "w-full bg-background pt-20 sm:pt-24 pb-4 px-3 sm:px-6 md:px-10 transition-colors duration-300"
          : "w-full bg-background"
      }
    >
      <div
        className={`relative w-full overflow-hidden bg-black text-white font-sans selection:bg-primary/30 select-none ${
          isLightTheme
            ? "h-[80svh] min-h-[500px] max-h-[820px] max-w-[1800px] mx-auto rounded-3xl border border-border/60 shadow-[0_28px_70px_-28px_rgba(15,23,42,0.42)]"
            : "h-[100svh]"
        }`}
      >
      {/* ========================================== */}
      {/* BACKGROUND LAYER (DESKTOP & MOBILE)        */}
      {/* ========================================== */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
          drag={isMobile ? "x" : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.2}
          onDragEnd={handleDragEnd}
          className="absolute inset-0 z-0 touch-pan-y"
        >
          {/* Mobile Image (Poster Path) */}
          <div className="block md:hidden relative w-full h-full">
            {!loadedSlides[currentSlide] && (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-muted/40 animate-pulse motion-reduce:animate-none"
              />
            )}
            <Image
              src={posterImage}
              alt={title}
              fill
              sizes="100vw"
              fetchPriority="high"
              onLoad={() =>
                setLoadedSlides((prev) =>
                  prev[currentSlide] ? prev : { ...prev, [currentSlide]: true },
                )
              }
              onError={() =>
                setLoadedSlides((prev) =>
                  prev[currentSlide] ? prev : { ...prev, [currentSlide]: true },
                )
              }
              className={`object-cover object-center transform-gpu transition-opacity duration-300 ease-out motion-reduce:transition-none ${
                loadedSlides[currentSlide] ? "opacity-100" : "opacity-0"
              }`}
              priority
            />
            {/* Rich cinema gradients for crisp contrast */}
            <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/95 via-black/45 to-transparent" />
            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/50 to-transparent" />
          </div>

          {/* Desktop Image (Backdrop Path) */}
          <div className="hidden md:block relative w-full h-full">
            {!loadedSlides[currentSlide] && (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-muted/35 animate-pulse motion-reduce:animate-none"
              />
            )}
            {backdropImage && (
              <Image
                src={backdropImage}
                alt={title}
                fill
                sizes="100vw"
                fetchPriority="high"
                onLoad={() =>
                  setLoadedSlides((prev) =>
                    prev[currentSlide] ? prev : { ...prev, [currentSlide]: true },
                  )
                }
                onError={() =>
                  setLoadedSlides((prev) =>
                    prev[currentSlide] ? prev : { ...prev, [currentSlide]: true },
                  )
                }
                className={`object-cover transform-gpu transition-opacity duration-500 ease-out motion-reduce:transition-none ${
                  showTrailer
                    ? "opacity-0"
                    : loadedSlides[currentSlide]
                      ? "opacity-100"
                      : "opacity-0"
                }`}
                priority
              />
            )}

            {/* Desktop Overlay Gradients (rich dark scrim strictly inside hero frame) */}
            <div className="absolute inset-x-0 bottom-0 h-2/3 z-10 pointer-events-none bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
            <div className="absolute inset-y-0 left-0 w-3/5 z-10 pointer-events-none bg-gradient-to-r from-black/80 via-black/25 to-transparent" />
            <div className="absolute inset-x-0 top-0 h-24 z-10 pointer-events-none bg-gradient-to-b from-black/40 to-transparent" />

            {/* Cinematic Desktop Video Trailer */}
            {effectiveShowTrailers && isMounted && !isMobile && trailerKey && (
              <div
                className={`absolute inset-0 z-0 transition-opacity duration-1000 ${
                  showTrailer ? "opacity-100" : "opacity-0"
                }`}
              >
                <iframe
                  ref={iframeRef}
                  key={trailerKey}
                  onLoad={handleIframeLoad}
                  className="absolute w-full h-[140%] -top-[20%] pointer-events-none scale-110"
                  src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=1&controls=0&loop=1&playlist=${trailerKey}&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(
                    window.location.origin,
                  )}`}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  title={`${title} Trailer`}
                  loading="lazy"
                />
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* ========================================== */}
      {/* 1. MOBILE LAYOUT (Clean, Native Mobile UI) */}
      {/* ========================================== */}
      <div className="flex md:hidden relative z-30 h-full flex-col justify-end pb-[max(2rem,env(safe-area-inset-bottom))] px-5 pointer-events-none">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="pointer-events-auto space-y-4 text-center flex flex-col items-center"
          >
            {/* Title Logo or Typography */}
            <div className="min-h-[50px] flex items-center justify-center">
              {logoPath ? (
                <div className="relative w-52 h-14">
                  <Image
                    src={logoPath}
                    alt={title}
                    fill
                    priority
                    className="object-contain object-center filter drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]"
                  />
                </div>
              ) : (
                <h1 className="text-2xl min-[400px]:text-3xl font-black tracking-tight leading-tight text-white drop-shadow-md break-words max-w-full px-1">
                  {title}
                </h1>
              )}
            </div>

            {/* Clean Metadata Line (Dot separated) */}
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-white/85">
              <span className="text-primary font-bold">
                {isTV ? "Series" : "Movie"}
              </span>
              <span>•</span>
              <span>{releaseYear}</span>
              {rating !== "N/A" && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-yellow-400">
                    <Star size={12} className="fill-yellow-400 stroke-none" />
                    {rating}
                  </span>
                </>
              )}
            </div>

            {/* Mobile Action Row */}
            <div className="flex items-center gap-2 w-full max-w-xs pt-1">
              <Link
                href={href}
                className="flex-1 min-h-[48px] w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground py-3 rounded-xl font-bold text-sm transition-transform active:scale-95 shadow-lg shadow-primary/25"
              >
                <Play size={18} className="fill-current" />
                <span>Play</span>
              </Link>

              <button
                type="button"
                onClick={() => toggleSpotlightFavorite(currentItem)}
                aria-label={isFavorited ? "Remove from library" : "Save to library"}
                title={isFavorited ? "Saved" : "Save to library"}
                className={`flex items-center justify-center w-12 h-12 shrink-0 rounded-xl border backdrop-blur-md transition-all active:scale-95 ${
                  isFavorited
                    ? "bg-rose-500/25 border-rose-400/50 text-rose-300"
                    : "bg-white/12 border-white/25 text-white hover:bg-white/22"
                }`}
              >
                <Heart size={18} className={isFavorited ? "fill-current" : ""} />
              </button>

              <ShareButton
                title={title}
                text={`Watch ${title}${releaseYear ? ` (${releaseYear})` : ""} on Cmoon`}
                url={href}
                label="Share"
                variant="glass"
                align="right"
                direction="up"
                className="shrink-0"
              />
            </div>

            {/* Dot Indicators (44px-tall hit area, compact visual bars) */}
            <div className="-mb-3 flex items-center justify-center gap-0.5 pt-1">
              {spotlights.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Go to slide ${idx + 1}`}
                  aria-current={idx === currentSlide ? "true" : undefined}
                  onClick={() => {
                    setShowTrailer(false);
                    setCurrentSlide(idx);
                  }}
                  className="relative flex items-center justify-center w-11 h-11 sm:w-7 after:absolute after:inset-y-0 after:-inset-x-2 after:content-['']"
                >
                  <span
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === currentSlide
                        ? "w-5 bg-primary"
                        : "w-1.5 bg-white/40"
                    }`}
                  />
                </button>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ========================================== */}
      {/* 2. DESKTOP LAYOUT (Rich Dashboard UI)     */}
      {/* ========================================== */}
      <div className="hidden md:flex relative z-30 h-full flex-col justify-end pb-12 px-12 lg:px-16 max-w-[2400px] mx-auto pointer-events-none">
        <div className="grid grid-cols-12 gap-8 items-end w-full">
          {/* Left Metadata & Info */}
          <div className="col-span-8 lg:col-span-7 space-y-6 mb-6 pointer-events-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="space-y-6"
              >
                {/* Badges */}
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border flex items-center gap-2 backdrop-blur-md ${
                      isTV
                        ? "bg-primary/20 text-primary border-primary/35"
                        : "bg-black/45 text-white border-white/20"
                    }`}
                  >
                    {isTV ? <Tv size={14} /> : <Film size={14} />}
                    {isTV ? "Series" : "Movie"}
                  </div>

                  <div className="px-3 py-1.5 rounded-lg text-xs font-medium uppercase tracking-wider bg-black/45 border border-white/15 text-white backdrop-blur-md flex items-center gap-2">
                    <Calendar size={14} />
                    {releaseYear}
                  </div>

                  {rating !== "N/A" && (
                    <div className="px-3 py-1.5 rounded-lg text-xs font-bold bg-yellow-500/20 border border-yellow-400/35 text-yellow-300 backdrop-blur-md flex items-center gap-1.5">
                      <Star
                        size={14}
                        className="fill-yellow-300 stroke-yellow-300"
                      />
                      <span>{rating}</span>
                    </div>
                  )}
                </div>

                {/* Logo / Title */}
                <div className="min-h-[100px] flex items-end">
                  {logoPath ? (
                    <div className="relative w-full max-w-[420px] h-[120px]">
                      <Image
                        src={logoPath}
                        alt={title}
                        fill
                        priority
                        className="object-contain object-left filter drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)]"
                      />
                    </div>
                  ) : (
                    <h1 className="text-6xl lg:text-7xl font-black tracking-tight leading-none text-white drop-shadow-md">
                      {title}
                    </h1>
                  )}
                </div>

                {/* Paragraph */}
                <p className="text-white/85 text-base lg:text-lg max-w-2xl leading-relaxed line-clamp-3 font-normal drop-shadow-sm">
                  {description}
                </p>

                {/* Desktop Buttons */}
                <div className="flex items-center gap-3 pt-2">
                  <Link href={href}>
                    <button className="group flex items-center gap-3 bg-primary text-primary-foreground px-7 py-3.5 rounded-xl font-bold tracking-tight hover:scale-[1.03] hover:bg-primary/90 transition-all duration-300 shadow-xl shadow-primary/30">
                      <Play
                        size={19}
                        className="fill-primary-foreground group-hover:scale-110 transition-transform"
                      />
                      <span>Play Now</span>
                    </button>
                  </Link>

                  <button
                    type="button"
                    onClick={() => toggleSpotlightFavorite(currentItem)}
                    aria-label={isFavorited ? "Remove from library" : "Save to library"}
                    title={isFavorited ? "Saved to Library" : "Save to Library"}
                    className={`flex items-center justify-center w-12 h-12 rounded-xl border backdrop-blur-xl transition-all active:scale-95 ${
                      isFavorited
                        ? "bg-rose-500/25 border-rose-400/50 text-rose-300"
                        : "bg-white/12 border-white/25 text-white hover:bg-white/22"
                    }`}
                  >
                    <Heart size={18} className={isFavorited ? "fill-current" : ""} />
                  </button>

                  <ShareButton
                    title={title}
                    text={`Watch ${title}${releaseYear ? ` (${releaseYear})` : ""} on Cmoon`}
                    url={href}
                    label="Share"
                    variant="glass"
                    align="left"
                    direction="up"
                  />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Control Dashboard */}
          <div className="col-span-4 lg:col-span-5 flex flex-col items-end justify-end space-y-4 pointer-events-auto">
            <div className="flex items-center gap-3">
              {/* Slide Counter Box */}
              <div className="bg-black/45 border border-white/15 backdrop-blur-xl rounded-2xl px-5 h-14 flex flex-col justify-center min-w-[100px] relative overflow-hidden group shadow-lg">
                <span className="font-mono text-sm font-medium tracking-widest text-white/60 relative z-10">
                  <span className="text-white text-lg">
                    {String(currentSlide + 1).padStart(2, "0")}
                  </span>
                  <span className="opacity-50 mx-1">/</span>
                  {String(spotlights.length).padStart(2, "0")}
                </span>

                <div className="absolute bottom-0 left-0 h-[3px] bg-white/15 w-full">
                  <motion.div
                    className="h-full bg-primary"
                    initial={{ width: "0%" }}
                    animate={{ width: isPaused ? "0%" : "100%" }}
                    transition={{
                      duration: isPaused ? 0.2 : 10,
                      ease: "linear",
                    }}
                    key={`${currentSlide}-${isPaused}`}
                  />
                </div>
              </div>

              {/* Navigation Controls */}
              <div className="h-14 bg-black/45 border border-white/15 backdrop-blur-xl rounded-2xl flex items-center p-1 gap-1 shadow-lg">
                <button
                  onClick={handlePrevSlide}
                  aria-label="Previous slide"
                  className="w-12 h-full flex items-center justify-center rounded-xl hover:bg-white/15 text-white/70 hover:text-white transition-all"
                >
                  <ArrowRight size={20} className="rotate-180" />
                </button>

                <div className="w-[1px] h-6 bg-white/15" />

                <button
                  onClick={togglePause}
                  aria-label={isPaused ? "Resume autoplay" : "Pause autoplay"}
                  className="w-12 h-full flex items-center justify-center rounded-xl hover:bg-white/15 text-white transition-all"
                >
                  {isPaused ? <Play size={20} /> : <Pause size={20} />}
                </button>

                <div className="w-[1px] h-6 bg-white/15" />

                <button
                  onClick={handleNextSlide}
                  aria-label="Next slide"
                  className="w-12 h-full flex items-center justify-center rounded-xl hover:bg-white/15 text-white/70 hover:text-white transition-all"
                >
                  <ArrowRight size={20} />
                </button>
              </div>
            </div>

            {/* Mute Button */}
            {effectiveShowTrailers && trailerKey && (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={toggleMute}
                aria-label={isMuted ? "Unmute trailer" : "Mute trailer"}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-black/45 border border-white/15 text-white hover:bg-black/65 backdrop-blur-xl transition-all shadow-lg"
              >
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </motion.button>
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

export default SpotlightCarousel;
