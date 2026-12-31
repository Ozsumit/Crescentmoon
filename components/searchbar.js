"use client";

import React, { useState, useEffect, useRef, useLayoutEffect, useCallback } from "react";
import { createPortal } from "react-dom";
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
import { motion, AnimatePresence } from "framer-motion";
import {
  buildSearchCacheKey,
  fetchSearchDeduplicated,
  getCachedSearch,
  normalizeSearchQuery,
} from "@/lib/search-cache";
import { recordSearchDiag } from "@/lib/search-diagnostics";
import { prefersReducedMotion } from "@/lib/motion";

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
      className={`group relative flex items-center gap-3.5 p-2.5 sm:p-3 w-full min-w-0 rounded-2xl cursor-pointer transition-[background-color,color,transform] duration-200 ease-out select-none ${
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

// --- 5. ANCHORED LIVE SEARCH DROPDOWN ---
const QuickSearch = ({
  open,
  onOpenChange,
  searchTerm = "",
  onSearchTermChange,
  anchorRef = null,
  mobileAnchorRef = null,
  ignoreOutsideRefs = [],
}) => {
  const [searchResults, setSearchResults] = useState([]);
  const [trending, setTrending] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDebouncing, setIsDebouncing] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState({
    top: 72,
    left: 16,
    width: 440,
    maxHeight: 460,
  });

  const debounceRef = useRef(null);
  const abortControllerRef = useRef(null);
  const latestRequestIdRef = useRef(0);
  const lastNormalizedRef = useRef("");
  const scrollRef = useRef(null);
  const panelRef = useRef(null);
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset selected index when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [searchTerm]);

  // Anchor dropdown directly below the search input container
  const updateAnchorPosition = useCallback(() => {
    if (typeof window === "undefined") return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const padding = 12;
    const gap = 8;

    const anchorEl =
      vw < 768
        ? mobileAnchorRef?.current || anchorRef?.current
        : anchorRef?.current || mobileAnchorRef?.current;
    if (!anchorEl) {
      const width = Math.min(520, vw - padding * 2);
      setDropdownStyle({
        top: 72,
        left: Math.max(padding, (vw - width) / 2),
        width,
        maxHeight: Math.max(240, vh - 96),
      });
      return;
    }

    const rect = anchorEl.getBoundingClientRect();
    const top = Math.round(rect.bottom + gap);
    const maxHeight = Math.max(220, Math.min(480, vh - top - padding));

    if (vw < 768) {
      // Mobile: full available width with consistent side padding
      setDropdownStyle({
        top,
        left: padding,
        width: vw - padding * 2,
        maxHeight,
      });
      return;
    }

    // Desktop: align with search bar, minimum comfortable width for results
    const targetWidth = Math.min(
      Math.max(rect.width, 440),
      vw - padding * 2,
    );
    // Align right edge with search bar's right edge, clamped to viewport
    const rawLeft = rect.right - targetWidth;
    const left = Math.max(padding, Math.min(rawLeft, vw - targetWidth - padding));

    setDropdownStyle({
      top,
      left: Math.round(left),
      width: Math.round(targetWidth),
      maxHeight,
    });
  }, [anchorRef, mobileAnchorRef]);

  useLayoutEffect(() => {
    if (!open) return;
    updateAnchorPosition();
  }, [open, updateAnchorPosition, searchTerm]);

  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", updateAnchorPosition);
    window.addEventListener("scroll", updateAnchorPosition, {
      passive: true,
      capture: true,
    });
    return () => {
      window.removeEventListener("resize", updateAnchorPosition);
      window.removeEventListener("scroll", updateAnchorPosition, {
        capture: true,
      });
    };
  }, [open, updateAnchorPosition]);

  // Outside-click dismissal (ignores clicks on anchor search bar, toggle, or inside panel)
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e) => {
      const target = e.target;
      if (panelRef.current?.contains(target)) return;
      if (anchorRef?.current?.contains(target)) return;
      if (mobileAnchorRef?.current?.contains(target)) return;
      if (ignoreOutsideRefs.some((r) => r?.current?.contains(target))) return;
      onOpenChange(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, anchorRef, mobileAnchorRef, ignoreOutsideRefs, onOpenChange]);

  // Scroll active item safely into view
  useEffect(() => {
    if (scrollRef.current && selectedIndex >= 0) {
      const listContainer = scrollRef.current.querySelector(
        ".results-list-container",
      );
      if (listContainer) {
        const activeItem = listContainer.children[selectedIndex + 1];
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

  const handleSelect = useCallback(
    (item) => {
      if (!item) return;
      onOpenChange(false);
      onSearchTermChange?.("");
      const href =
        item.media_type === "tv" ? `/series/${item.id}` : `/movie/${item.id}`;
      router.push(href);
    },
    [onOpenChange, onSearchTermChange, router],
  );

  // Global keyboard navigation while anchored search dropdown is open
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onOpenChange(false);
        return;
      }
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
        if (currentList[selectedIndex]) {
          e.preventDefault();
          handleSelect(currentList[selectedIndex]);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, currentList, selectedIndex, handleSelect, onOpenChange]);

  if (!mounted) return null;

  const reduced = prefersReducedMotion();

  const dropdownContent = (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          role="listbox"
          aria-label="Search results"
          style={{
            position: "fixed",
            top: dropdownStyle.top,
            left: dropdownStyle.left,
            width: dropdownStyle.width,
            transformOrigin: "top center",
          }}
          initial={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, y: -8, scale: 0.98 }
          }
          animate={
            reduced
              ? { opacity: 1 }
              : { opacity: 1, y: 0, scale: 1 }
          }
          exit={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, y: -8, scale: 0.98 }
          }
          transition={{
            duration: reduced ? 0.01 : 0.22,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="z-[140] bg-card/95 backdrop-blur-2xl border border-border shadow-2xl rounded-2xl overflow-hidden flex flex-col"
        >
          {/* Status bar when typing/loading */}
          {(isLoading || isDebouncing || normalizedTerm.length === 1) && (
            <div className="px-4 py-2 border-b border-border/60 bg-muted/20 flex items-center justify-between text-[11px] font-mono text-muted-foreground">
              <span>
                {normalizedTerm.length === 1
                  ? "Type at least 2 characters..."
                  : isLoading
                    ? "Searching..."
                    : "Typing..."}
              </span>
              {isLoading && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
              )}
            </div>
          )}

          {/* --- BODY: RESULTS --- */}
          <div
            style={{ maxHeight: dropdownStyle.maxHeight - 44 }}
            className="flex flex-col min-w-0 overflow-hidden"
          >
            {/* Empty State */}
            {!normalizedTerm && trending.length === 0 && (
              <div className="flex flex-col items-center justify-center text-muted-foreground gap-3 p-8">
                <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center border border-border">
                  <Command size={20} strokeWidth={1.5} />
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
            <div className="flex-1 overflow-y-auto overscroll-contain p-2 sm:p-2.5" ref={scrollRef}>
              {searchError ? (
                <div className="flex flex-col items-center justify-center text-muted-foreground gap-3 py-10 px-4">
                  <div className="w-10 h-10 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center border border-destructive/20">
                    <Search size={18} />
                  </div>
                  <div className="text-center space-y-2">
                    <p className="text-sm font-medium text-foreground">
                      {searchError}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const q = searchTerm;
                        onSearchTermChange?.("");
                        requestAnimationFrame(() => onSearchTermChange?.(q));
                      }}
                      className="px-4 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-bold press-feedback"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : currentList.length > 0 ? (
                <div className="flex flex-col gap-1 min-w-0 results-list-container">
                  <div className="px-3 py-1.5 text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2 select-none">
                    {normalizedTerm.length >= 2 ? (
                      <>
                        <Layers size={12} className="text-primary" /> Live Matches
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
                  <div className="flex flex-col items-center justify-center text-muted-foreground gap-2.5 py-10 px-4">
                    <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center border border-border">
                      <Search size={18} />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-medium text-foreground mb-1">
                        No matching records found
                      </p>
                      <p className="text-xs max-w-[280px] mx-auto text-muted-foreground/80 leading-relaxed">
                        No matches for{" "}
                        <span className="text-primary font-semibold">
                          "{searchTerm.trim()}"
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
          <div className="h-10 bg-muted/10 border-t border-border flex items-center justify-between px-4 text-[10px] font-mono text-muted-foreground uppercase tracking-wider select-none shrink-0">
            <div>
              {currentList.length > 0 && (
                <span>{currentList.length} results</span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden md:flex items-center gap-1">
                <span className="flex gap-0.5">
                  <ArrowRight size={10} className="-rotate-90" />
                  <ArrowRight size={10} className="rotate-90" />
                </span>
                <span>NAVIGATE</span>
              </span>
              <div className="w-px h-3 bg-border hidden md:block" />
              <span className="hidden sm:flex items-center gap-1">
                <CornerDownLeft size={10} />
                <span>OPEN</span>
              </span>
              <div className="w-px h-3 bg-border hidden sm:block" />
              <span className="hidden md:inline">ESC</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(dropdownContent, document.body);
};

export default QuickSearch;
