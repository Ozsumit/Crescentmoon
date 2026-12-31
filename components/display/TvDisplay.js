"use client";

import React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import TvCards from "./HomeCard";
import HomePagination from "../pagination/HomePagination";
import { Tv, X } from "lucide-react";

const TvDisplay = ({
  series = [],
  pageid = 1,
  totalPages = 10,
  filterLabel = "",
  hasFilter = false,
  providers = [],
  activeProvider = "",
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentPage = Math.max(Number(pageid) || 1, 1);

  const handlePageChange = (nextPage) => {
    if (hasFilter) {
      const params = new URLSearchParams(searchParams?.toString() || "");
      params.set("page", String(nextPage));
      router.push(`/series?${params.toString()}`);
      return;
    }
    router.push(`/series/trending/page/${nextPage}`);
  };

  return (
    <div className="min-h-screen w-full bg-background text-foreground selection:bg-primary/30">
      <div className="relative z-10 max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        {/* Header aligned with Homepage */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-6 border-b border-border/60">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-muted-foreground">
              <Tv size={13} className="text-primary" />
              <span>Browse</span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-foreground">
                {filterLabel || "TV Series"}
              </h1>
              {filterLabel && (
                <Link
                  href="/series"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-accent transition-colors press-feedback"
                >
                  <X size={13} /> Clear filter
                </Link>
              )}
            </div>
            <p className="max-w-xl text-sm sm:text-base text-muted-foreground">
              {filterLabel
                ? `TV shows matching ${filterLabel}.`
                : "Binge-worthy collections, trending seasons, and the best of television."}
            </p>
          </div>
        </div>

        {/* Admin-configured Streaming Provider Filter Pills */}
        {providers.length > 0 && (
          <div className="mb-6 flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
            <Link
              href="/series"
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors press-feedback ${
                !activeProvider && !filterLabel
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-accent"
              }`}
            >
              All
            </Link>
            {providers.map((p) => {
              const isActive = String(activeProvider) === String(p.providerId);
              const href = `/series?provider=${encodeURIComponent(p.providerId)}&label=${encodeURIComponent(p.name)}`;
              return (
                <Link
                  key={p.id || p.providerId}
                  href={href}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors press-feedback ${
                    isActive
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-accent"
                  }`}
                >
                  {p.name}
                </Link>
              );
            })}
          </div>
        )}

        {/* Card Grid matching Homepage density */}
        {series.length > 0 ? (
          <div
            id="tv-shows"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4 md:gap-5"
          >
            {series.map((serie) => (
              <TvCards key={serie.id} MovieCard={serie} />
            ))}
          </div>
        ) : (
          <div className="p-12 text-center text-muted-foreground rounded-2xl border border-border bg-card/40">
            No TV series found for the selected filter.
          </div>
        )}

        {/* Unified Pill Pagination matching Homepage */}
        <div className="mt-8 sm:mt-10 pt-6 border-t border-border/60">
          <HomePagination
            page={currentPage}
            setPage={handlePageChange}
            totalPages={Math.max(Number(totalPages) || 1, 1)}
          />
        </div>
      </div>
    </div>
  );
};

export default TvDisplay;
