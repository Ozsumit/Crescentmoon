"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Calendar, Film, Star, Tv, ArrowUpRight } from "lucide-react";

function formatShortDate(dateStr) {
  if (!dateStr) return "TBA";
  const parts = String(dateStr).split("-");
  if (parts.length !== 3) return dateStr;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function getYear(dateStr) {
  if (!dateStr) return "";
  return String(dateStr).slice(0, 4);
}

function parseDateMs(dateStr) {
  if (!dateStr) return NaN;
  const parts = String(dateStr).split("-");
  if (parts.length !== 3) return Date.parse(dateStr);
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getTime();
}

export default function ReleaseSchedule({
  upcomingMovies = [],
  onTheAirTv = [],
  title = "Schedule",
  description = "Release Calendar",
  itemLimit = 8,
  showRatings = true,
}) {
  const hasTv = Array.isArray(onTheAirTv) && onTheAirTv.length > 0;
  const hasMovies = Array.isArray(upcomingMovies) && upcomingMovies.length > 0;

  const [tab, setTab] = useState(hasMovies ? "movie" : "tv");

  const items = useMemo(() => {
    const now = new Date();
    const todayStartMs = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    ).getTime();

    if (tab === "movie") {
      const seen = new Set();
      const unique = (upcomingMovies || []).filter((m) => {
        if (!m?.id || seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
      });

      const future = unique
        .filter((m) => {
          const ms = parseDateMs(m.release_date);
          return Number.isFinite(ms) && ms >= todayStartMs;
        })
        .sort((a, b) => parseDateMs(a.release_date) - parseDateMs(b.release_date));

      const chosen =
        future.length > 0
          ? future
          : unique
              .filter((m) => Number.isFinite(parseDateMs(m.release_date)))
              .sort(
                (a, b) =>
                  parseDateMs(b.release_date) - parseDateMs(a.release_date),
              );

      return chosen.slice(0, itemLimit);
    }

    const seenTv = new Set();
    return (onTheAirTv || [])
      .filter((s) => {
        if (!s?.id || seenTv.has(s.id)) return false;
        seenTv.add(s.id);
        return true;
      })
      .sort((a, b) => {
        const da = parseDateMs(a.first_air_date) || 0;
        const db = parseDateMs(b.first_air_date) || 0;
        return db - da;
      })
      .slice(0, itemLimit);
  }, [tab, upcomingMovies, onTheAirTv, itemLimit]);

  if (!hasTv && !hasMovies) return null;

  return (
    <section className="w-full py-10 sm:py-14 px-4 sm:px-6 md:px-12 lg:px-16">
      <div className="max-w-[2400px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5 mb-6">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary/80">
              <Calendar size={13} />
              <span>{description}</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              {title}
            </h2>
          </div>

          {hasTv && hasMovies && (
            <div
              role="tablist"
              aria-label="Schedule filter"
              className="inline-flex items-center gap-1 p-1 rounded-full bg-card border border-border self-start sm:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "movie"}
                onClick={() => setTab("movie")}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  tab === "movie"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Film size={13} />
                Upcoming
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "tv"}
                onClick={() => setTab("tv")}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  tab === "tv"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Tv size={13} />
                On the Air
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {items.map((item) => {
            const isTv = tab === "tv";
            const itemTitle = item.title || item.name || "Untitled";
            const dateStr = isTv ? item.first_air_date : item.release_date;
            const href = isTv ? `/series/${item.id}` : `/movie/${item.id}`;
            const poster = item.poster_path
              ? `https://image.tmdb.org/t/p/w185${item.poster_path}`
              : null;
            const rating =
              showRatings && item.vote_average > 0
                ? item.vote_average.toFixed(1)
                : null;

            return (
              <Link
                key={`${tab}-${item.id}`}
                href={href}
                className="group flex items-center gap-3.5 sm:gap-4 p-3 rounded-2xl bg-card border border-border/70 hover:border-primary/40 hover:bg-card/80 transition-colors"
              >
                <div className="shrink-0 w-16 text-center py-2 px-1 rounded-xl bg-secondary/70 border border-border/50">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-primary leading-tight">
                    {formatShortDate(dateStr)}
                  </span>
                  <span className="block text-[10px] font-mono text-muted-foreground mt-0.5 tabular-nums">
                    {getYear(dateStr) || "—"}
                  </span>
                </div>

                <div className="relative shrink-0 w-12 aspect-[2/3] rounded-lg overflow-hidden bg-muted border border-border/40">
                  {poster ? (
                    <Image
                      src={poster}
                      alt={itemTitle}
                      fill
                      loading="lazy"
                      sizes="48px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      {isTv ? <Tv size={16} /> : <Film size={16} />}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="text-sm sm:text-base font-bold text-foreground truncate group-hover:text-primary transition-colors">
                    {itemTitle}
                  </h3>
                  <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                    <span className="uppercase font-mono text-[10px] tracking-wider">
                      {isTv ? "Series" : "Movie"}
                    </span>
                    {rating && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-foreground/80">
                        <Star
                          size={11}
                          className="fill-primary text-primary"
                        />
                        {rating}
                      </span>
                    )}
                  </div>
                </div>

                <ArrowUpRight
                  size={16}
                  className="shrink-0 text-muted-foreground group-hover:text-primary transition-colors mr-1"
                />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
