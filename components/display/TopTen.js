"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import HomeCards from "./HomeCard";

const TopTen = ({
  initialData = null,
  title = "Top 10 Today",
  description = "Current Leaderboard",
  itemLimit = 5,
  showRatings = true,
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
      <div className="w-full py-8 sm:py-12 px-4 sm:px-6 md:px-12 lg:px-16 bg-background">
        <div className="border-b border-border pb-6 mb-6 sm:mb-10 space-y-1.5">
          <div className="h-3 w-28 bg-muted/60 animate-pulse rounded" />
          <div className="h-9 sm:h-12 w-56 bg-muted/60 animate-pulse rounded-xl" />
        </div>
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-5 pb-6 pt-12 sm:pt-10 sm:pb-0 sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 sm:gap-x-6 sm:gap-y-12 scrollbar-none sm:overflow-visible">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="w-[65vw] min-w-[200px] max-w-[250px] shrink-0 snap-start aspect-[2/3] bg-muted/50 animate-pulse rounded-2xl border border-border/40 sm:w-auto sm:min-w-0 sm:max-w-none"
            />
          ))}
        </div>
      </div>
    );
  }

  if (trending.length === 0) return null;

  return (
    <section className="w-full py-8 sm:py-16 px-4 sm:px-6 md:px-12 lg:px-16 bg-background text-foreground overflow-hidden">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6 mb-10">
        <div className="space-y-1.5">
          <p className="text-xs font-black uppercase tracking-widest text-primary/80">
            {description}
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tighter uppercase leading-none">
            {title}
          </h2>
        </div>
      </div>

      {/* Swiss Ranking Grid */}
      <div className="flex overflow-x-auto snap-x snap-mandatory gap-5 pb-6 pt-12 sm:pt-10 sm:pb-0 sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 sm:gap-x-6 sm:gap-y-12 scrollbar-none sm:overflow-visible">
        {trending.map((item, index) => (
          <motion.div
            key={`${item.media_type || "m"}-${item.id}`}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{
              duration: 0.4,
              delay: (index % 5) * 0.05,
            }}
            className="w-[65vw] min-w-[200px] max-w-[250px] sm:w-auto sm:min-w-0 sm:max-w-none shrink-0 sm:shrink snap-start relative"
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
                  text-[140px] sm:text-[160px]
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
        ))}
      </div>
    </section>
  );
};

export default TopTen;
