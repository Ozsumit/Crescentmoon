"use client";

import React, { useEffect, useState } from "react";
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
  infiniteLoop = true,
}) => {
  const hasInitial = Array.isArray(initialData) && initialData.length > 0;

  const [trending, setTrending] = useState(() =>
    hasInitial ? initialData.slice(0, itemLimit) : [],
  );
  const [loading, setLoading] = useState(!hasInitial);

  useEffect(() => {
    if (hasInitial) {
      setTrending(initialData.slice(0, itemLimit));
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
      <section className="w-full max-w-[1600px] mx-auto py-8 sm:py-10 px-4 sm:px-6 md:px-12 lg:px-16 bg-background overflow-hidden">
        <div className="flex items-end justify-between gap-4 border-b border-border/70 pb-4 mb-6">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-28 rounded" />
            <Skeleton className="h-8 sm:h-9 w-56 sm:w-64 rounded-lg" />
          </div>
        </div>
        <div className="flex gap-5 pt-6 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="w-[65vw] min-w-[200px] max-w-[250px] shrink-0 md:w-[calc(25%-15px)] lg:w-[calc(20%-16px)] md:max-w-none"
            >
              <PosterCardSkeleton />
              <div className="flex items-center justify-between mt-3 px-0.5">
                <Skeleton className="h-3 w-20 rounded" />
                <span className="w-6 h-px bg-border" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (trending.length === 0) return null;

  return (
    <section className="w-full max-w-[1600px] mx-auto py-8 sm:py-10 px-4 sm:px-6 md:px-12 lg:px-16 bg-background text-foreground overflow-hidden">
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
            className="topten-prev w-9 h-9 rounded-full bg-card border border-border text-foreground flex items-center justify-center hover:bg-secondary transition-colors disabled:opacity-35 disabled:pointer-events-none"
          >
            <ChevronLeft size={16} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            aria-label="Next top 10 slide"
            className="topten-next w-9 h-9 rounded-full bg-card border border-border text-foreground flex items-center justify-center hover:bg-secondary transition-colors disabled:opacity-35 disabled:pointer-events-none"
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
          loop={Boolean(infiniteLoop && trending.length > 5)}
          navigation={{ prevEl: ".topten-prev", nextEl: ".topten-next" }}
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
                <div className="flex items-center justify-between mt-3 px-0.5">
                  <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-muted-foreground">
                    Ranking / {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="w-6 h-px bg-primary/40" />
                </div>
              </motion.div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
};

export default TopTen;
