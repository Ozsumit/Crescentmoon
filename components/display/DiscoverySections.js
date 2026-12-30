"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Brain,
  Heart,
  Zap,
  Mountain,
  BookOpen,
  Fingerprint,
  Smile,
  Sparkles,
  Timer,
  Camera,
  Flame,
  Film,
  Tv,
  Compass,
  Globe,
  Clock,
  Star,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, A11y } from "swiper/modules";
import HomeCards from "./HomeCard";
import "swiper/css";
import "swiper/css/navigation";

const ICON_MAP = {
  Brain,
  Heart,
  Zap,
  Mountain,
  BookOpen,
  Fingerprint,
  Smile,
  Sparkles,
  Timer,
  Camera,
  Flame,
  Film,
  Tv,
  Compass,
  Globe,
  Clock,
  Star,
};

function SectionHeader({ eyebrow, title, subtitle, action = null }) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-border/70 pb-4 mb-6">
      <div className="space-y-1 min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-primary/80">
            {eyebrow}
          </p>
        )}
        <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-foreground leading-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

function DualMediaPills({ movieHref, tvHref, label }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
      <Link
        href={movieHref}
        aria-label={`Browse ${label} movies`}
        className="rounded-full border border-white/25 bg-black/50 backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-white hover:bg-white hover:text-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Movies
      </Link>
      <Link
        href={tvHref}
        aria-label={`Browse ${label} TV shows`}
        className="rounded-full border border-white/25 bg-black/50 backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-white hover:bg-white hover:text-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        TV Shows
      </Link>
    </div>
  );
}

function buildMoodHref(item) {
  const base = item.mediaType === "tv" ? "/series" : "/movie";
  const params = new URLSearchParams();
  if (item.genres) params.set("genre", item.genres);
  if (item.maxRuntime > 0) params.set("maxRuntime", String(item.maxRuntime));
  if (item.title) params.set("label", item.title);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export function MoodSection({
  eyebrow,
  title,
  subtitle,
  items = [],
  maxWidthClass = "max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12 lg:px-16 py-8 sm:py-10",
}) {
  if (!items || items.length === 0) return null;

  return (
    <section className={`w-full ${maxWidthClass}`}>
      <SectionHeader eyebrow={eyebrow} title={title} subtitle={subtitle} />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
        {items.map((item) => {
          const Icon = ICON_MAP[item.icon] || Sparkles;
          return (
            <Link
              key={item.id}
              href={buildMoodHref(item)}
              className="group relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-card border border-border/60 transition-transform duration-300 ease-out hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {item.resolvedImage ? (
                <Image
                  src={item.resolvedImage}
                  alt={item.title}
                  fill
                  loading="lazy"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 bg-secondary" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />

              <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4 flex flex-col items-start gap-1.5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-black/45 backdrop-blur-md text-white">
                  <Icon size={14} strokeWidth={2.2} />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white leading-tight line-clamp-1">
                    {item.title}
                  </h3>
                  {item.subtitle && (
                    <p className="text-[11px] text-zinc-300 line-clamp-1 mt-0.5">
                      {item.subtitle}
                    </p>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function ServiceBrowseSection({
  eyebrow,
  title,
  subtitle,
  items = [],
  maxWidthClass = "max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12 lg:px-16 py-8 sm:py-10",
}) {
  if (!items || items.length === 0) return null;

  return (
    <section className={`w-full ${maxWidthClass}`}>
      <SectionHeader eyebrow={eyebrow} title={title} subtitle={subtitle} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((item) => {
          const qs = `provider=${encodeURIComponent(item.providerId || "")}&label=${encodeURIComponent(item.name || "")}`;
          return (
            <div
              key={item.id}
              className="group relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-card border border-border/60 transition-transform duration-300 ease-out hover:-translate-y-1"
            >
              {item.resolvedImage ? (
                <Image
                  src={item.resolvedImage}
                  alt={item.name}
                  fill
                  loading="lazy"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 bg-secondary" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/15" />

              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                <h3 className="font-display text-xl sm:text-2xl font-black tracking-tight text-white drop-shadow-sm">
                  {item.name}
                </h3>
                <DualMediaPills
                  label={item.name}
                  movieHref={`/movie?${qs}`}
                  tvHref={`/series?${qs}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function AroundWorldSection({
  eyebrow,
  title,
  subtitle,
  items = [],
  maxWidthClass = "max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12 lg:px-16 py-8 sm:py-10",
}) {
  if (!items || items.length === 0) return null;

  return (
    <section className={`w-full ${maxWidthClass}`}>
      <SectionHeader eyebrow={eyebrow} title={title} subtitle={subtitle} />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
        {items.map((item) => {
          const qs = `lang=${encodeURIComponent(item.language || "")}&label=${encodeURIComponent(item.name || "")}`;
          return (
            <div
              key={item.id}
              className="group relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-card border border-border/60 transition-transform duration-300 ease-out hover:-translate-y-1"
            >
              {item.resolvedImage ? (
                <Image
                  src={item.resolvedImage}
                  alt={item.name}
                  fill
                  loading="lazy"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 bg-secondary" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/15" />

              <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                <h3 className="text-base sm:text-lg font-bold tracking-tight text-white">
                  {item.name}
                </h3>
                <DualMediaPills
                  label={item.name}
                  movieHref={`/movie?${qs}`}
                  tvHref={`/series?${qs}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function TimeMachineSection({
  eyebrow,
  title,
  subtitle,
  items = [],
  maxWidthClass = "max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12 lg:px-16 py-8 sm:py-10",
}) {
  if (!items || items.length === 0) return null;

  return (
    <section className={`w-full ${maxWidthClass}`}>
      <SectionHeader eyebrow={eyebrow} title={title} subtitle={subtitle} />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
        {items.map((item) => {
          const qs = `gte=${encodeURIComponent(item.startDate || "")}&lte=${encodeURIComponent(item.endDate || "")}&label=${encodeURIComponent(item.label || "")}`;
          return (
            <div
              key={item.id}
              className="group relative aspect-[2/3] w-full rounded-2xl overflow-hidden bg-card border border-border/60 transition-transform duration-300 ease-out hover:-translate-y-1"
            >
              {item.resolvedImage ? (
                <Image
                  src={item.resolvedImage}
                  alt={item.label}
                  fill
                  loading="lazy"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 bg-secondary" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                <h3 className="font-display text-lg sm:text-xl font-black tracking-tight text-white">
                  {item.label}
                </h3>
                <DualMediaPills
                  label={item.label}
                  movieHref={`/movie?${qs}`}
                  tvHref={`/series?${qs}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function JustPremieredSection({
  eyebrow,
  title,
  subtitle,
  items = [],
  showRatings = true,
  maxWidthClass = "max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12 lg:px-16 py-8 sm:py-10",
}) {
  if (!items || items.length === 0) return null;

  return (
    <section className={`w-full overflow-hidden ${maxWidthClass}`}>
      <SectionHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        action={
          <div className="flex items-center gap-2">
            <Link
              href="/series?sort=premiered&label=Just%20Premiered"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View All <ArrowRight size={13} />
            </Link>
            <div className="hidden md:flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous premiered slide"
                className="premiered-prev w-9 h-9 rounded-full bg-card border border-border text-foreground flex items-center justify-center hover:bg-secondary transition-colors disabled:opacity-35 disabled:pointer-events-none"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                aria-label="Next premiered slide"
                className="premiered-next w-9 h-9 rounded-full bg-card border border-border text-foreground flex items-center justify-center hover:bg-secondary transition-colors disabled:opacity-35 disabled:pointer-events-none"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        }
      />

      <Swiper
        modules={[Navigation, A11y]}
        spaceBetween={16}
        slidesPerView={2.15}
        navigation={{
          prevEl: ".premiered-prev",
          nextEl: ".premiered-next",
        }}
        breakpoints={{
          640: { slidesPerView: 3.2, spaceBetween: 16 },
          768: { slidesPerView: 4.2, spaceBetween: 18 },
          1024: { slidesPerView: 5.2, spaceBetween: 18 },
          1280: { slidesPerView: 6.2, spaceBetween: 20 },
        }}
      >
        {items.map((item) => (
          <SwiperSlide key={`prem-${item.id}`}>
            <HomeCards
              MovieCard={{ ...item, media_type: "tv" }}
              showRating={showRatings}
            />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
