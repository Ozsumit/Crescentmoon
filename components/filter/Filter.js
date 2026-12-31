"use client";

import React from "react";
import { X } from "lucide-react";

const FULL_GENRE_LIST = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 14, name: "Fantasy" },
  { id: 36, name: "History" },
  { id: 27, name: "Horror" },
  { id: 10402, name: "Music" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Sci-Fi" },
  { id: 10770, name: "TV Movie" },
  { id: 53, name: "Thriller" },
  { id: 10752, name: "War" },
  { id: 37, name: "Western" },
];

const GenreSelector = ({
  isOpen = true,
  activeGenres = [],
  onGenreToggle,
  onClearGenres,
}) => {
  return (
    <div
      data-open={isOpen ? "true" : "false"}
      aria-hidden={!isOpen}
      className="accordion-grid"
    >
      <div>
        <div
          role="group"
          aria-label="Filter by genre"
          className="flex flex-wrap items-center gap-2 pt-3 border-t border-border/50"
        >
          {FULL_GENRE_LIST.map((genre) => {
            const isActive = activeGenres.some((g) => g.id === genre.id);
            return (
              <button
                type="button"
                key={genre.id}
                tabIndex={isOpen ? 0 : -1}
                onClick={() => onGenreToggle?.(genre)}
                aria-pressed={isActive}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isActive
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-accent"
                }`}
              >
                {genre.name}
              </button>
            );
          })}

          {activeGenres.length > 0 && (
            <button
              type="button"
              tabIndex={isOpen ? 0 : -1}
              onClick={() => onClearGenres?.()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-muted-foreground hover:text-foreground border border-transparent hover:border-border transition-colors press-feedback"
            >
              <X size={12} />
              Clear
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default GenreSelector;
