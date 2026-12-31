"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { lockBodyScroll, unlockBodyScroll } from "@/lib/body-scroll-lock";
import { useTabGlide, TabGlideIndicator } from "@/components/ui/tab-pill-glide";
import { captureTriggerOrigin } from "@/lib/motion";

const SettingsModal = dynamic(() => import("@/components/settingsmodal"), {
  ssr: false,
});

import {
  Home,
  Film,
  Tv,
  Search,
  Heart,
  Settings,
  Menu,
  X,
  ArrowRight,
} from "lucide-react";

import Logo from "./Logo";

const ALTERNATE_DOMAINS = [
  "skq.qzz.io",
  "comsic.qzz.io",
  "movie.sumit.info.np",
];

const QuickSearch = dynamic(() => import("../searchbar"), {
  ssr: false,
});

const Header = ({ siteConfig = null }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [settingsOrigin, setSettingsOrigin] = useState(null);
  const [showDomainNotice, setShowDomainNotice] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const pathname = usePathname();
  const lastScrollY = useRef(0);
  const desktopSearchRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const mobileSearchToggleRef = useRef(null);
  const desktopSearchInputRef = useRef(null);
  const mobileSearchInputRef = useRef(null);

  // Scroll listener
  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const latest = window.scrollY;
          const previous = lastScrollY.current;
          const scrolledDown = latest > previous && latest > 50;
          const isAtTop = latest < 50;

          setIsScrolled(!isAtTop);

          if (scrolledDown && !isMobileMenuOpen) {
            setIsHidden(true);
          } else {
            setIsHidden(false);
          }

          lastScrollY.current = latest;
          ticking = false;
        });

        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => window.removeEventListener("scroll", handleScroll);
  }, [isMobileMenuOpen]);

  // Close the mobile menu and inline search whenever the route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsSearchExpanded(false);
  }, [pathname]);

  // Auto-focus inline search input when expanded
  useEffect(() => {
    if (!isSearchExpanded) return;
    const isDesktop =
      typeof window !== "undefined" && window.innerWidth >= 768;
    const target = isDesktop
      ? desktopSearchInputRef.current
      : mobileSearchInputRef.current;
    const id = requestAnimationFrame(() => target?.focus());
    return () => cancelAnimationFrame(id);
  }, [isSearchExpanded]);

  // Lock body scroll when mobile menu is active (SettingsModal manages its own lock)
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    lockBodyScroll("header-overlay");
    return () => unlockBodyScroll("header-overlay");
  }, [isMobileMenuOpen]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchExpanded(true);
        setIsQuickSearchOpen(true);
      }

      if (e.key === "Escape") {
        setIsSettingsOpen(false);
        setIsMobileMenuOpen(false);
        setIsSearchExpanded(false);
        setIsQuickSearchOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleLogoClick = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const visual = siteConfig?.visual || {};
  const flags = siteConfig?.general?.featureFlags || {};

  const showSearch = flags.enableSearch !== false;
  const showFavorites =
    visual.showNavFavorites !== false && flags.enableFavorites !== false;

  const openAnchoredSearch = () => {
    setIsSearchExpanded(true);
    setIsQuickSearchOpen(true);
  };

  const closeAnchoredSearch = () => {
    setIsQuickSearchOpen(false);
    setIsSearchExpanded(false);
  };

  const navLinks = [
    visual.showNavHome !== false && {
      href: "/",
      label: "Home",
      icon: Home,
    },
    visual.showNavMovies !== false && {
      href: "/movie",
      label: "Movies",
      icon: Film,
    },
    visual.showNavSeries !== false && {
      href: "/series",
      label: "Series",
      icon: Tv,
    },
  ].filter(Boolean);

  const {
    containerRef: navContainerRef,
    registerTab: registerNavTab,
    indicator: navIndicator,
  } = useTabGlide(pathname, [navLinks.length]);

  return (
    <>
      <header
        style={{ paddingTop: "env(safe-area-inset-top)" }}
        className={`fixed top-0 left-0 right-0 z-[100] border-b transition-[transform,background-color,border-color] duration-300 ease-out flex flex-col ${
          isHidden ? "-translate-y-full" : "translate-y-0"
        } ${
          isScrolled || isMobileMenuOpen || isSearchExpanded
            ? "bg-background/85 backdrop-blur-xl border-border/70 shadow-sm"
            : "bg-background/70 backdrop-blur-md border-transparent"
        }`}
      >
        {/* MAIN NAVIGATION */}
        <div className="w-full max-w-[2000px] mx-auto h-16 md:h-[72px] px-3 sm:px-5 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 relative z-20">
          {/* BRANDING */}
          <div
            onClick={handleLogoClick}
            className="relative z-50 flex items-center shrink-0 cursor-pointer"
          >
            <Logo />
          </div>

          {/* DESKTOP NAVIGATION */}
          <div className="hidden xl:flex flex-1 items-center justify-center min-w-0">
            <nav
              ref={navContainerRef}
              className="relative flex items-center gap-8"
            >
              {navLinks.map((link) => {
                const isActive = pathname === link.href;

                return (
                  <Link
                    key={link.href}
                    ref={registerNavTab(link.href)}
                    href={link.href}
                    className="group relative py-2 px-1"
                  >
                    <span
                      className={`text-xs font-bold uppercase tracking-[0.14em] transition-colors duration-200 ${
                        isActive
                          ? "text-foreground"
                          : "text-muted-foreground group-hover:text-foreground"
                      }`}
                    >
                      {link.label}
                    </span>

                    {!isActive && (
                      <span className="absolute bottom-0 left-0 h-[2px] w-0 bg-primary/40 rounded-full transition-all duration-200 ease-out group-hover:w-full" />
                    )}
                  </Link>
                );
              })}
              <TabGlideIndicator
                indicator={navIndicator}
                variant="underline"
              />
            </nav>
          </div>

          {/* NAVIGATION ACTIONS */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* SEARCH */}
            {showSearch && (
              <>
                {/* Desktop: fixed-width slot so expansion never shifts neighbors or clips borders */}
                <div className="relative hidden md:block w-36 lg:w-44 h-10 shrink-0">
                  <div
                    ref={desktopSearchRef}
                    className={`absolute right-0 top-0 flex items-center h-10 rounded-full border transition-[width,background-color,border-color,padding,box-shadow] duration-[260ms] ease-out-expo overflow-hidden ${
                      isSearchExpanded
                        ? "z-30 w-72 lg:w-80 bg-card border-primary/50 px-3.5 gap-2 shadow-xl"
                        : "z-10 w-36 lg:w-44 bg-muted/50 border-border/60 hover:border-border hover:bg-muted/80 px-3 gap-2 cursor-pointer"
                    }`}
                    onClick={() => {
                      if (!isSearchExpanded) openAnchoredSearch();
                    }}
                  >
                    <Search
                      size={15}
                      onClick={(e) => {
                        e.stopPropagation();
                        openAnchoredSearch();
                      }}
                      className={`shrink-0 transition-colors duration-200 ${
                        isSearchExpanded
                          ? "text-primary"
                          : "text-muted-foreground"
                      }`}
                    />

                    {isSearchExpanded ? (
                      <>
                        <input
                          ref={desktopSearchInputRef}
                          type="text"
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            if (!isQuickSearchOpen) setIsQuickSearchOpen(true);
                          }}
                          onFocus={() => setIsQuickSearchOpen(true)}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") {
                              e.stopPropagation();
                              closeAnchoredSearch();
                            }
                          }}
                          placeholder="Search titles..."
                          aria-label="Search movies and TV shows"
                          className="w-full min-w-0 bg-transparent text-xs font-medium text-foreground placeholder:text-muted-foreground focus:outline-none animate-in fade-in duration-200"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSearchQuery("");
                              desktopSearchInputRef.current?.focus();
                            }}
                            aria-label="Clear search"
                            className="shrink-0 p-0.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                          >
                            <X size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            closeAnchoredSearch();
                          }}
                          aria-label="Close search"
                          className="shrink-0 text-[10px] font-mono border border-border/80 px-1.5 py-0.5 rounded-md bg-muted/70 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          ESC
                        </button>
                      </>
                    ) : (
                      <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
                        <span className="text-xs font-medium text-muted-foreground truncate">
                          Search...
                        </span>
                        <span className="shrink-0 text-[10px] font-mono border border-border/70 px-1.5 py-0.5 rounded-md bg-background/60 text-muted-foreground">
                          ⌘K
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Mobile search toggle */}
                <button
                  ref={mobileSearchToggleRef}
                  type="button"
                  onClick={() => {
                    if (isSearchExpanded) {
                      closeAnchoredSearch();
                    } else {
                      openAnchoredSearch();
                    }
                  }}
                  className={`md:hidden flex items-center justify-center w-10 h-10 rounded-full transition-colors press-feedback ${
                    isSearchExpanded
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground/80 hover:text-foreground hover:bg-accent/70"
                  }`}
                  aria-label={isSearchExpanded ? "Close search" : "Search"}
                  aria-expanded={isSearchExpanded}
                >
                  {isSearchExpanded ? <X size={18} /> : <Search size={18} />}
                </button>
              </>
            )}

            {/* FAVOURITES */}
            {showFavorites && (
              <Link
                href="/favourites"
                className={`flex items-center justify-center w-10 h-10 rounded-full transition-colors press-feedback ${
                  pathname === "/favourites"
                    ? "bg-primary/15 text-primary"
                    : "text-foreground/80 hover:text-foreground hover:bg-accent/70"
                }`}
                aria-label="Favourites"
              >
                <Heart
                  size={18}
                  className={pathname === "/favourites" ? "fill-current" : ""}
                />
              </Link>
            )}

            {/* SETTINGS */}
            <button
              type="button"
              onClick={(e) => {
                setSettingsOrigin(captureTriggerOrigin(e));
                setIsSettingsOpen(true);
              }}
              className={`hidden sm:flex items-center justify-center w-10 h-10 rounded-full transition-colors press-feedback ${
                isSettingsOpen
                  ? "bg-primary/15 text-primary"
                  : "text-foreground/80 hover:text-foreground hover:bg-accent/70"
              }`}
              aria-label="Open Settings"
            >
              <Settings
                size={18}
                className={`transition-transform duration-300 ${
                  isSettingsOpen ? "rotate-90" : "hover:rotate-45"
                }`}
              />
            </button>

            {/* MOBILE MENU */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="xl:hidden flex items-center justify-center w-10 h-10 rounded-full text-foreground/80 hover:text-foreground hover:bg-accent/70 transition-colors press-feedback"
              aria-label="Toggle Menu"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-menu"
            >
              {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* MOBILE INLINE EXPANDING SEARCH (clean full-width pill inside header) */}
        {showSearch && (
          <div
            data-open={isSearchExpanded ? "true" : "false"}
            className="md:hidden accordion-grid bg-background/95"
          >
            <div>
              <div
                ref={mobileSearchRef}
                className="flex items-center gap-2 mx-3 mb-2.5 px-3.5 h-10 rounded-full bg-muted/60 border border-border/80 focus-within:border-primary/60 transition-colors"
              >
                <Search size={15} className="text-primary shrink-0" />
                <input
                  ref={mobileSearchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (!isQuickSearchOpen) setIsQuickSearchOpen(true);
                  }}
                  onFocus={() => setIsQuickSearchOpen(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      closeAnchoredSearch();
                    }
                  }}
                  placeholder="Search movies, TV shows..."
                  aria-label="Search movies and TV shows"
                  inputMode="search"
                  className="flex-1 min-w-0 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      mobileSearchInputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="flex items-center justify-center w-6 h-6 rounded-full bg-muted text-muted-foreground hover:text-foreground press-feedback shrink-0"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MOBILE MENU */}
        {isMobileMenuOpen && (
          <div
            id="mobile-menu"
            className="absolute top-full left-0 right-0 max-h-[calc(100dvh-4rem-env(safe-area-inset-top))] bg-background/95 backdrop-blur-xl border-t border-border/70 shadow-2xl transition-opacity duration-200"
          >
            <div className="flex flex-col max-h-[calc(100dvh-4rem-env(safe-area-inset-top))] overflow-y-auto overscroll-contain px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
              <nav className="flex flex-col gap-1.5">
                {navLinks.map((item, i) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <div
                      key={item.label}
                      className="animate-in fade-in slide-in-from-left-2 duration-200"
                      style={{
                        animationFillMode: "both",
                        animationDelay: `${i * 40}ms`,
                      }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`group flex items-center justify-between px-4 py-3.5 rounded-2xl transition-colors ${
                          isActive
                            ? "bg-primary/10 text-primary"
                            : "text-foreground/85 hover:bg-muted/60"
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          {Icon && <Icon size={20} className="shrink-0" />}
                          <span className="text-lg font-bold tracking-tight">
                            {item.label}
                          </span>
                        </div>

                        <ArrowRight
                          size={18}
                          className={`transition-transform duration-200 ${
                            isActive
                              ? "text-primary"
                              : "text-muted-foreground group-hover:translate-x-0.5"
                          }`}
                        />
                      </Link>
                    </div>
                  );
                })}
              </nav>

              <div className="mt-4 pt-4 border-t border-border/60 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    setIsMobileMenuOpen(false);
                    setSettingsOrigin(captureTriggerOrigin(e));
                    setIsSettingsOpen(true);
                  }}
                  className="sm:hidden flex-1 flex items-center justify-center gap-2 h-11 rounded-2xl bg-muted/60 border border-border/60 text-sm font-semibold text-foreground hover:bg-muted transition-colors press-feedback"
                >
                  <Settings size={16} />
                  <span>Settings</span>
                </button>
                <p className="text-[11px] text-muted-foreground font-mono uppercase">
                  © 2026 Cmoon
                </p>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ANCHORED LIVE SEARCH DROPDOWN */}
      <QuickSearch
        open={isQuickSearchOpen}
        onOpenChange={(nextOpen) => {
          setIsQuickSearchOpen(nextOpen);
          if (!nextOpen) setIsSearchExpanded(false);
        }}
        searchTerm={searchQuery}
        onSearchTermChange={setSearchQuery}
        anchorRef={desktopSearchRef}
        mobileAnchorRef={mobileSearchRef}
        ignoreOutsideRefs={[mobileSearchToggleRef]}
      />

      {/* SETTINGS MODAL */}
      {isSettingsOpen && (
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          origin={settingsOrigin}
        />
      )}
    </>
  );
};

export default Header;
