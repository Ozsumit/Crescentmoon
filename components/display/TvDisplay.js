import React from "react";
import Link from "next/link";
import TvPagination from "../pagination/TvPagination";
import TvCards from "./HomeCard";
import { X } from "lucide-react";

const TvDisplay = ({ series, pageid, filterLabel = "" }) => {
  return (
    <div className="min-h-screen w-full bg-background text-foreground selection:bg-primary/30">
      {/* --- Ambient Background Glow (Blue/Purple for TV) --- */}
      <div className="fixed top-0 left-0 right-0 h-[500px] bg-gradient-to-b from-primary/10 via-secondary/5 to-transparent blur-3xl pointer-events-none z-0" />

      <div className="relative z-10 mx-auto max-w-[1600px] px-4 sm:px-6 md:px-10 lg:px-16 py-8 sm:py-16">
        {/* --- Header Section --- */}
        <div className="mb-8 sm:mb-16 flex flex-col items-start gap-3 sm:gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight md:text-7xl text-foreground">
              {filterLabel || "TV Series"}
            </h1>
            {filterLabel && (
              <Link
                href="/series"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              >
                <X size={13} /> Clear filter
              </Link>
            )}
          </div>

          <p className="max-w-xl text-base sm:text-lg text-muted-foreground">
            {filterLabel
              ? `Showing curated TV series results for ${filterLabel}.`
              : "Binge-worthy collections, trending seasons, and the best of television."}
          </p>
        </div>

        {/* --- Card Grid --- */}
        <div
          id="tv-shows"
          className="grid grid-cols-2 gap-3 sm:gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-5 xl:gap-8"
        >
          {series.map((serie) => (
            <div key={serie.id} className="w-full h-full">
              <TvCards MovieCard={serie} />
            </div>
          ))}
        </div>

        {/* --- Pagination Section --- */}
        <div className="mt-10 sm:mt-24 flex justify-center">
          <div className="max-w-full rounded-2xl border border-border bg-card/50 p-2 sm:p-4 backdrop-blur-xl shadow-2xl">
            <TvPagination pageid={pageid} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TvDisplay;
