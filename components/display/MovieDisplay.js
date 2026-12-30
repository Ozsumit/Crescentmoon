import React from "react";
import Link from "next/link";
import MovieCards from "./HomeCard";
import MoviePagination from "../pagination/MoviePagination";
import { X } from "lucide-react";

const MovieDisplay = ({ movies, pageid, filterLabel = "" }) => {
  return (
    <div className="min-h-screen w-full bg-background text-foreground selection:bg-primary/30">
      {/* --- Ambient Background Glow --- */}
      <div className="fixed top-0 left-0 right-0 h-[500px] bg-gradient-to-b from-primary/10 via-primary/5 to-transparent blur-3xl pointer-events-none z-0" />

      <div className="relative z-10 mx-auto max-w-[1600px] px-4 sm:px-6 md:px-10 lg:px-16 py-8 sm:py-16">
        {/* --- Header Section --- */}
        <div className="mb-8 sm:mb-16 flex flex-col items-start gap-3 sm:gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight md:text-7xl text-foreground">
              {filterLabel || "Movies"}
            </h1>
            {filterLabel && (
              <Link
                href="/movie"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              >
                <X size={13} /> Clear filter
              </Link>
            )}
          </div>

          <p className="max-w-xl text-base sm:text-lg text-muted-foreground">
            {filterLabel
              ? `Showing curated movie results for ${filterLabel}.`
              : "Explore the latest releases, top-rated classics, and hidden gems. Curated just for you."}
          </p>
        </div>

        {/* --- Card Grid --- */}
        {/* 
           Note: We removed 'hover:scale-105' from here because 
           MovieCards handles its own Framer Motion animation internally.
        */}
        <div className="grid grid-cols-2 gap-3 sm:gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-5 xl:gap-8">
          {movies.map((movie) => (
            <div key={movie.id} className="w-full h-full">
              <MovieCards MovieCard={movie} />
            </div>
          ))}
        </div>

        {/* --- Pagination Section --- */}
        {/* Styled to look like a floating glass panel */}
        <div className="mt-10 sm:mt-24 flex justify-center">
          <div className="max-w-full rounded-2xl border border-border bg-card/50 p-2 sm:p-4 backdrop-blur-xl shadow-2xl">
            <MoviePagination pageid={pageid} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MovieDisplay;
