"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, A11y } from "swiper/modules";
import HomeCards from "./HomeCard";
import { PosterCardSkeleton, Skeleton } from "@/components/ui/skeleton";
import "swiper/css";
import "swiper/css/navigation";

const TopTen = ({
  initialData = null,
  title = "Top 10 Today",
  description = "Current Leaderboard",
  itemLimit = 10,
  showRatings = true,
  infiniteLoop = false,
}) => {
  const hasInitial = Array.isArray(initialData) && initialData.length > 0;

  const [trending, setTrending] = useState(() =>
    hasInitial ? initialData.slice(0, itemLimit) : [],
  );
  const [loading, setLoading] = useState(!hasInitial);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const swiperRef = useRef(null);

  const isLoop = Boolean(infiniteLoop && trending.length > 5);

  useEffect(() => {
    if (hasInitial) {
      const nextSlice = initialData.slice(0, itemLimit);
      setTrending((prev) => {
        if (
          prev.length === nextSlice.length &&
          prev.every((item, i) => item?.id === nextSlice[i]?.id)
        ) {
          return prev;
        }
        return nextSlice;
      });
      setLoading(false);
      return;
    }

    const fetchTopTen = async () => {
      try {
        const res = await fetch("/api/tmdb/discover?mode=trending_all&page=1");
        if (!res.ok) throw new Error("API response error");

        const data = await res.json();
        setTrending((data.results || []).slice(0, itemLimit));
      } catch (err) {
        console.warn("Failed to load TopTen:", err);
        setTrending([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTopTen();
  }, [hasInitial, initialData, itemLimit]);

  if (loading) {
    return (
      <section
        aria-busy="true"
        aria-label={`Loading ${title}`}
        className="w-full max-w-[1600px] mx-auto py-8 sm:py-10 px-4 sm:px-6 md:px-12 lg:px-16 bg-background overflow-hidden"
      >
        <div className="flex items-end justify-between gap-4 border-b border-border/70 pb-4 mb-6">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-28 rounded" />
            <Skeleton className="h-8 sm:h-9 w-56 sm:w-64 rounded-lg" />
          </div>
        </div>
        <div className="flex gap-5 pt-14 sm:pt-16 pb-2 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="relative w-[65vw] min-w-[200px] max-w-[250px] shrink-0 md:w-[calc(25%-15px)] lg:w-[calc(20%-16px)] md:max-w-none"
            >
              <Skeleton
                aria-hidden="true"
                className="absolute -top-[52px] -left-2 sm:-top-[60px] sm:-left-3 h-20 w-24 rounded-xl opacity-40"
              />
              <PosterCardSkeleton className="relative z-10" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (trending.length === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={title}
      className="w-full max-w-[1600px] mx-auto py-8 sm:py-10 px-4 sm:px-6 md:px-12 lg:px-16 bg-background text-foreground overflow-hidden animate-in fade-in duration-300 motion-reduce:animate-none"
    >
      {/* Editorial Header */}
      <div className="flex items-end justify-between gap-4 border-b border-border/70 pb-4 mb-6">
        <div className="space-y-1">
          <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-primary/80">
            {description}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-foreground leading-tight">
            {title}
          </h2>
        </div>

        {/* Desktop Carousel Arrows */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label="Previous top 10 slide"
            onClick={() => setHasInteracted(true)}
            className="topten-prev w-9 h-9 rounded-full bg-card border border-border text-foreground flex items-center justify-center hover:bg-secondary transition-colors disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft size={16} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            aria-label="Next top 10 slide"
            onClick={() => setHasInteracted(true)}
            className="topten-next w-9 h-9 rounded-full bg-card border border-border text-foreground flex items-center justify-center hover:bg-secondary transition-colors disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight size={16} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Swiss Ranking Carousel */}
      <div className="relative">
        <Swiper
          modules={[Navigation, A11y]}
          spaceBetween={20}
          slidesPerView={1.4}
          loop={isLoop}
          navigation={{ prevEl: ".topten-prev", nextEl: ".topten-next" }}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
            setActiveIndex(swiper.realIndex ?? 0);
          }}
          onRealIndexChange={(swiper) => {
            setActiveIndex(swiper.realIndex ?? 0);
          }}
          onTouchStart={() => setHasInteracted(true)}
          breakpoints={{
            640: { slidesPerView: 2.3, spaceBetween: 20 },
            768: { slidesPerView: 3.2, spaceBetween: 22 },
            1024: { slidesPerView: 4.2, spaceBetween: 24 },
            1280: { slidesPerView: 5, spaceBetween: 24 },
          }}
          className="!pt-14 sm:!pt-16 !pb-2 !overflow-visible"
        >
          {trending.map((item, index) => (
            <SwiperSlide key={`${item.media_type || "m"}-${item.id}`}>
              <motion.div
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${trending.length}`}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{
                  duration: 0.35,
                  delay: (index % 5) * 0.04,
                }}
                className="relative"
              >
                {/* Oversized Ranking Number */}
                <div
                  aria-hidden="true"
                  className="absolute -top-[52px] -left-2 sm:-top-[60px] sm:-left-3 z-0 pointer-events-none select-none"
                >
                  <span
                    className="
                      block
                      font-black
                      text-[136px] sm:text-[156px]
                      leading-[0.82]
                      tracking-[-0.12em]
                      text-primary/35
                      tabular-nums
                    "
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                {/* Movie Card */}
                <div className="relative z-10">
                  <HomeCards MovieCard={item} showRating={showRatings} />
                </div>

                {/* Ranking Footer */}
                {/* <div className="flex items-center justify-between mt-3 px-0.5">
                  <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground">
                    Ranking / {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="w-6 h-px bg-primary/40" />
                </div> */}
              </motion.div>
            </SwiperSlide>
          ))}
        </Swiper>

        {/* Screen-reader live slide status */}
        <p className="sr-only" role="status" aria-live="polite">
          {hasInteracted
            ? `Slide ${activeIndex + 1} of ${trending.length}`
            : ""}
        </p>

        {/* Indicator Dashes */}
        {trending.length > 1 && (
          <nav
            aria-label="Top 10 slide indicators"
            className="mt-5 flex items-center justify-center gap-0.5"
          >
            {trending.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={`${item.media_type || "m"}-${item.id}-indicator`}
                  type="button"
                  aria-label={`Go to slide ${idx + 1} of ${trending.length}`}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => {
                    setHasInteracted(true);
                    if (!swiperRef.current) return;
                    if (isLoop) {
                      swiperRef.current.slideToLoop(idx);
                    } else {
                      swiperRef.current.slideTo(idx);
                    }
                  }}
                  className="relative flex items-center justify-center h-7 w-7 sm:h-6 sm:w-6 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      isActive
                        ? "w-6 bg-primary"
                        : "w-1.5 bg-muted-foreground/35 hover:bg-muted-foreground/60"
                    }`}
                  />
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </section>
  );
};

export default TopTen;
