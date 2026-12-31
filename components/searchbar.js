"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Search,
  Film,
  Tv,
  ArrowRight,
  Command,
  CornerDownLeft,
  Calendar,
  Star,
  TrendingUp,
  Layers,
} from "lucide-react";
import { Dialog, DialogContent } from "@/components/dialog";
import { lockBodyScroll, unlockBodyScroll } from "@/lib/body-scroll-lock";
import { motion } from "framer-motion";
import {
  buildSearchCacheKey,
  fetchSearchDeduplicated,
  getCachedSearch,
  normalizeSearchQuery,
} from "@/lib/search-cache";
import { recordSearchDiag } from "@/lib/search-diagnostics";

const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;

// --- 1. EXPANDED PHONETIC GENERATOR (COMBINATORIAL PERMUTATION ENGINE) ---
export const generatePhoneticVariations = (q) => {
  if (!q || typeof q !== "string") return [];
  const lowerQ = q.toLowerCase();

  const phoneticMap = [
    { rules: ["i", "ee", "ea", "y"] },
    { rules: ["u", "oo", "ou"] },
    { rules: ["v", "w", "b"] },
    { rules: ["ph", "f", "gh"] },
    { rules: ["c", "k", "q", "ch"] },
    { rules: ["s", "z", "sh", "c"] },
    { rules: ["g", "j", "ge"] },
    { rules: ["ae", "ai", "ay", "a"] },
    { rules: ["o", "oa", "ow"] },
    { rules: ["t", "d"] },
    { rules: ["m", "n"] },
  ];

  const variations = new Set();

  function permute(str, index = 0) {
    if (index >= str.length) {
      variations.add(str);
      return;
    }

    let matched = false;

    for (const group of phoneticMap) {
      for (const rule of group.rules) {
        if (str.startsWith(rule, index)) {
          matched = true;
          for (const replacement of group.rules) {
            const nextStr =
              str.slice(0, index) +
              replacement +
              str.slice(index + rule.length);
            permute(nextStr, index + replacement.length);
          }
        }
      }
    }

    if (!matched) {
      permute(str, index + 1);
    }
  }

  permute(lowerQ);

  const getLevenshteinDist = (a, b) => {
    const matrix = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) matrix[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        matrix[i][j] =
          b[j - 1] === a[i - 1]
            ? matrix[i - 1][j - 1]
            : Math.min(
                matrix[i - 1][j - 1] + 1,
                matrix[i][j - 1] + 1,
                matrix[i - 1][j] + 1,
              );
      }
    }
    return matrix[a.length][b.length];
  };

  return Array.from(variations)
    .filter((v) => v !== lowerQ)
    .sort(
      (a, b) => getLevenshteinDist(lowerQ, a) - getLevenshteinDist(lowerQ, b),
    )
    .slice(0, 6);
};

// --- 2. UTILITY: HOOK RENDERER FOR HIGHLIGHTING ---
function renderParts(sourceText, regexPattern, conditionFn) {
  const parts = sourceText.split(regexPattern);
  return (
    <span>
      {parts.map((part, i) =>
        conditionFn(part) ? (
          <mark
            key={i}
            className="text-primary-foreground font-bold bg-primary px-1 rounded-[4px] normal-case decoration-clone"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </span>
  );
}

// --- 3. UPGRADED SMART TEXT HIGHLIGHTER COMPONENT ---
export const HighlightText = ({ text, highlight }) => {
  if (!text) return null;
  if (!highlight || !highlight.trim()) return <>{text}</>;

  const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const exactRegex = new RegExp(`(${escapeRegExp(highlight.trim())})`, "gi");
  if (exactRegex.test(text)) {
    return renderParts(
      text,
      exactRegex,
      (match) => match.toLowerCase() === highlight.trim().toLowerCase(),
    );
  }

  const targetWords = highlight
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 1);

  if (targetWords.length === 0) return <>{text}</>;

  const wordRegex = new RegExp(
    `(${targetWords.map((w) => escapeRegExp(w)).join("|")})`,
    "gi",
  );

  return renderParts(text, wordRegex, (match) =>
    targetWords.some((w) => w.toLowerCase() === match.toLowerCase()),
  );
};

// --- 4. RESULT ITEM (Swiss Layout + Material Motion) ---
const SearchResultItem = ({ item, isSelected, onClick, searchQuery }) => {
  const mediaType = item.media_type === "movie" ? "MOVIE" : "SERIES";
  const year =
    item.release_date || item.first_air_date
      ? new Date(item.release_date || item.first_air_date).getFullYear()
      : "N/A";

  const Icon = item.media_type === "movie" ? Film : Tv;
  const title = item.title || item.name;

  return (
    <div
      onClick={onClick}
      className={`group relative flex items-center gap-4 p-3 rounded-2xl cursor-pointer transition-[background-color,color,transform] duration-200 ease-out select-none ${
        isSelected
          ? "text-foreground"
          : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {/* MATERIAL 3: GLIDING CURSOR */}
      {isSelected && (
        <motion.div
          layoutId="activeSearchItem"
          className="absolute inset-0 bg-muted rounded-2xl z-0 border border-border/60"
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        />
      )}

      {/* Poster / Thumbnail */}
      <div className="relative z-10 flex-shrink-0 w-12 h-16 rounded-[6px] overflow-hidden bg-muted shadow-sm ring-1 ring-border">
        {item.poster_path ? (
          <Image
            src={`https://image.tmdb.org/t/p/w92${item.poster_path}`}
            alt={title}
            fill
            loading="lazy"
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
            sizes="48px"
          />
        ) : (
          <div className="flex items-center justify-center w-full h-full text-muted-foreground">
            <Icon size={20} />
          </div>
        )}
      </div>

      {/* Text Content */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm sm:text-base font-semibold truncate text-foreground">
            <HighlightText text={title} highlight={searchQuery} />
          </h4>

          {/* Rating Badge */}
          {item.vote_average > 0 && (
            <div className="flex items-center gap-1 text-[10px] font-mono bg-muted-foreground/15 px-1.5 py-0.5 rounded text-foreground backdrop-blur-md flex-shrink-0">
              <Star size={8} fill="currentColor" className="text-amber-500" />
              <span>{item.vote_average.toFixed(1)}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-wider text-muted-foreground/90">
          <span className="flex items-center gap-1.5 font-bold">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                item.media_type === "movie" ? "bg-primary" : "bg-sky-500"
              }`}
            />
            {mediaType}
          </span>
          <span className="w-px h-3 bg-border" />
          <span className="flex items-center gap-1">
            <Calendar size={10} />
            {year}
          </span>
        </div>
      </div>

      {/* Action Icon */}
      <div
        className={`relative z-10 flex-shrink-0 transition-all duration-200 ${
          isSelected
            ? "opacity-100 translate-x-0 text-foreground"
            : "opacity-0 -translate-x-2 pointer-events-none"
        }`}
      >
        <ArrowRight size={16} />
      </div>
    </div>
  );
};

// --- 5. MAIN COMPONENT ---
const QuickSearch = ({
  open,
  onOpenChange,
  initialQuery = "",
  origin = null,
}) => {
  const [searchResults, setSearchResults] = useState([]);
  const [trending, setTrending] = useState([]);
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [isLoading, setIsLoading] = useState(false);
  const [isDebouncing, setIsDebouncing] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const debounceRef = useRef(null);
  const abortControllerRef = useRef(null);
  const latestRequestIdRef = useRef(0);
  const lastNormalizedRef = useRef("");
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const router = useRouter();

  // Sync initialQuery when modal opens
  useEffect(() => {
    if (open && initialQuery) {
      setSearchTerm(initialQuery);
    }
  }, [open, initialQuery]);

  // Reset indices on list shifts
  useEffect(() => {
    setSelectedIndex(0);
  }, [searchTerm]);

  // Lock body scroll while the search dialog is open. Radix Dialog handles
  // pointer-events, but we also need a hard scroll lock for mobile browsers.
  useEffect(() => {
    if (!open) return;
    lockBodyScroll("quick-search");
    return () => unlockBodyScroll("quick-search");
  }, [open]);

  // Only auto-focus on desktop; auto-focus on mobile pops the keyboard
  // immediately and hides most of the results behind it.
  useEffect(() => {
    if (!open) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(min-width: 768px)").matches) {
      const t = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [open]);

  // Scroll active item safely into view
  useEffect(() => {
    if (scrollRef.current && selectedIndex >= 0) {
      const listContainer = scrollRef.current.querySelector(
        ".results-list-container",
      );
      if (listContainer) {
        const activeItem = listContainer.children[selectedIndex + 1]; // Offset index for the header element
        if (activeItem) {
          activeItem.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      }
    }
  }, [selectedIndex]);

  // Fetch Trending on Mount
  useEffect(() => {
    if (open && trending.length === 0) {
      fetch(`/api/tmdb/discover?mode=trending_all&page=1`)
        .then((res) => res.json())
        .then((data) => {
          const filtered = (data.results || []).filter(
            (i) => i.media_type === "movie" || i.media_type === "tv",
          );
          setTrending(filtered.slice(0, 5));
        })
        .catch(() => {});
    }
  }, [open, trending.length]);

  // --- OMNI-SEARCH ENGINE (Exact first, single phonetic fallback only on 0 results) ---
  const fetchOmniSearch = async (normalizedQuery, signal) => {
    const fetchTMDB = async (q) => {
      recordSearchDiag("browserRequestsInitiated", 1);
      const res = await fetch(
        `/api/tmdb/search?q=${encodeURIComponent(q)}&page=1&preview=1`,
        { signal },
      );
      if (!res.ok) {
        throw new Error(`Search request failed (${res.status})`);
      }
      const data = await res.json();
      return (data.results || [])
        .filter((i) => i.media_type === "movie" || i.media_type === "tv")
        .slice(0, 8);
    };

    const exactResults = await fetchTMDB(normalizedQuery);
    if (exactResults.length > 0 || normalizedQuery.length < 3) {
      return exactResults;
    }

    // Only run 1 phonetic fallback if exact search returned 0 results
    const phonetic = generatePhoneticVariations(normalizedQuery)[0];
    if (!phonetic) return exactResults;
    return await fetchTMDB(phonetic).catch(() => exactResults);
  };

  // Debounced Search Logic with shared SWR cache, deduplication, and AbortController
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const normalized = normalizeSearchQuery(searchTerm);

    if (!normalized) {
      abortControllerRef.current?.abort();
      lastNormalizedRef.current = "";
      setSearchResults([]);
      setIsDebouncing(false);
      setIsLoading(false);
      setSearchError(null);
      return;
    }

    if (normalized.length < 2) {
      abortControllerRef.current?.abort();
      lastNormalizedRef.current = normalized;
      setIsDebouncing(false);
      setIsLoading(false);
      setSearchError(null);
      return;
    }

    const cacheKey = buildSearchCacheKey(normalized, 1, true);
    const cached = getCachedSearch(cacheKey);

    if (cached.status === "fresh") {
      abortControllerRef.current?.abort();
      lastNormalizedRef.current = normalized;
      setSearchResults(cached.results);
      setIsDebouncing(false);
      setIsLoading(false);
      setSearchError(null);
      return;
    }

    // Avoid duplicate requests when only whitespace/casing changed for an active query
    if (
      normalized === lastNormalizedRef.current &&
      (isLoading || isDebouncing)
    ) {
      return;
    }
    lastNormalizedRef.current = normalized;

    // Stale-while-revalidate: render stale cache immediately and refresh in background
    if (cached.status === "stale") {
      setSearchResults(cached.results);
    }

    setSearchError(null);
    setIsDebouncing(true);

    debounceRef.current = setTimeout(async () => {
      abortControllerRef.current?.abort();
      const requestId = ++latestRequestIdRef.current;
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsDebouncing(false);
      setIsLoading(true);

      try {
        const results = await fetchSearchDeduplicated(
          cacheKey,
          (sig) => fetchOmniSearch(normalized, sig),
          controller.signal,
        );
        if (requestId !== latestRequestIdRef.current) return;
        setSearchResults(results);
        setSearchError(null);
      } catch (err) {
        if (
          err.name === "AbortError" ||
          requestId !== latestRequestIdRef.current
        ) {
          return;
        }
        console.error("Search failed:", err);
        setSearchError("Unable to reach search service. Please try again.");
      } finally {
        if (requestId === latestRequestIdRef.current) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  useEffect(() => {
    return () => {
      clearTimeout(debounceRef.current);
      abortControllerRef.current?.abort();
    };
  }, []);

  const normalizedTerm = normalizeSearchQuery(searchTerm);
  const currentList =
    normalizedTerm.length >= 2 ? searchResults : trending;

  // Keyboard Navigation
  const handleKeyDown = (e) => {
    if (!currentList.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % currentList.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex(
        (prev) => (prev - 1 + currentList.length) % currentList.length,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (currentList[selectedIndex]) {
        handleSelect(currentList[selectedIndex]);
      }
    }
  };

  const handleSelect = (item) => {
    if (!item) return;
    onOpenChange(false);
    setSearchTerm("");
    const href =
      item.media_type === "tv" ? `/series/${item.id}` : `/movie/${item.id}`;
    router.push(href);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        origin={origin}
        className="p-0 gap-0 w-[calc(100%-1rem)] max-w-2xl max-h-[calc(100dvh-1rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] bg-card/95 backdrop-blur-2xl border border-border shadow-2xl rounded-[24px] overflow-hidden sm:w-full"
      >
        {/* --- HEADER: INPUT FIELD --- */}
        <div className="relative flex items-center h-16 sm:h-20 pl-4 pr-12 sm:pl-6 sm:pr-6 border-b border-border bg-muted/20">
          <Search
            className={`w-5 h-5 transition-colors duration-300 ${
              isLoading ? "text-primary" : "text-muted-foreground"
            }`}
          />

          <input
            ref={inputRef}
            className="flex-1 h-full bg-transparent border-none outline-none px-3 sm:px-4 text-base sm:text-lg font-medium text-foreground placeholder-muted-foreground w-full"
            placeholder="Search titles or phonetics..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleKeyDown}
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck="false"
          />

          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          ) : isDebouncing ? (
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground animate-pulse">
              Typing...
            </span>
          ) : (
            <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded bg-muted border border-border text-[10px] font-mono text-muted-foreground select-none">
              <span>ESC</span>
            </div>
          )}
        </div>

        {/* --- BODY: RESULTS --- */}
        <div className="min-h-[min(340px,50dvh)] max-h-[min(60dvh,480px)] sm:min-h-[340px] sm:max-h-[480px] flex flex-col min-w-0">
          {/* Empty State */}
          {!searchTerm && trending.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-4 p-8">
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center border border-border">
                <Command size={24} strokeWidth={1.5} />
              </div>
              <div className="text-center space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  Search for anything
                </p>
                <p className="text-xs font-mono uppercase tracking-wide opacity-60">
                  Movies • Series
                </p>
              </div>
            </div>
          )}

          {/* Results Grid */}
          <div className="flex-1 overflow-y-auto p-2 sm:p-3" ref={scrollRef}>
            {searchError ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3 py-14 px-4">
                <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center border border-destructive/20">
                  <Search size={20} />
                </div>
                <div className="text-center space-y-2">
                  <p className="text-sm font-medium text-foreground">
                    {searchError}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const q = searchTerm.trim();
                      setSearchTerm("");
                      requestAnimationFrame(() => setSearchTerm(q));
                    }}
                    className="px-4 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-bold press-feedback"
                  >
                    Retry
                  </button>
                </div>
              </div>
            ) : currentList.length > 0 ? (
              <div className="grid gap-1 results-list-container">
                {/* Section Label (Swiss Style) */}
                <div className="px-3 py-2 text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2 select-none">
                  {searchTerm ? (
                    <>
                      <Layers size={12} className="text-primary" /> Matches &
                      Guesses
                    </>
                  ) : (
                    <>
                      <TrendingUp size={12} className="text-sky-500" /> Trending
                      Today
                    </>
                  )}
                  <div className="h-px bg-border/60 flex-1" />
                </div>

                {currentList.map((item, index) => (
                  <SearchResultItem
                    key={item.id}
                    item={item}
                    searchQuery={searchTerm}
                    isSelected={index === selectedIndex}
                    onClick={() => handleSelect(item)}
                  />
                ))}
              </div>
            ) : (
              !isLoading &&
              !isDebouncing &&
              normalizedTerm.length >= 2 && (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3 py-14">
                  <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center border border-border">
                    <Search size={20} />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-foreground mb-1">
                      No matching records found
                    </p>
                    <p className="text-xs max-w-[280px] mx-auto text-muted-foreground/80 leading-relaxed">
                      Checked exact matches, phonetics, and misspellings for{" "}
                      <span className="text-primary font-semibold">
                        "{searchTerm}"
                      </span>
                      .
                    </p>
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        {/* --- FOOTER: SPECS --- */}
        <div className="h-11 bg-muted/10 border-t border-border flex items-center justify-between px-4 sm:px-6 text-[10px] font-mono text-muted-foreground uppercase tracking-wider select-none">
          <div>
            {currentList.length > 0 && (
              <span>{currentList.length} items cataloged</span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden md:flex items-center gap-1.5">
              <span className="flex gap-0.5">
                <ArrowRight size={10} className="-rotate-90" />
                <ArrowRight size={10} className="rotate-90" />
              </span>
              <span>NAVIGATE</span>
            </span>
            <div className="w-px h-3 bg-border hidden md:block" />
            <span className="hidden sm:flex items-center gap-1.5">
              <CornerDownLeft size={10} />
              <span>OPEN</span>
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default QuickSearch;
