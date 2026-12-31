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
  const [searchOrigin, setSearchOrigin] = useState(null);
  const [settingsOrigin, setSettingsOrigin] = useState(null);
  const [showDomainNotice, setShowDomainNotice] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const pathname = usePathname();
  const lastScrollY = useRef(0);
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
        setIsQuickSearchOpen((prev) => !prev);
      }

      if (e.key === "Escape") {
        setIsSettingsOpen(false);
        setIsMobileMenuOpen(false);
        setIsSearchExpanded(false);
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

  const openQuickSearchFromEl = (el) => {
    setSearchOrigin(captureTriggerOrigin(el));
    setIsSearchExpanded(false);
    setIsQuickSearchOpen(true);
  };

  const handleInlineSearchSubmit = (e) => {
    e?.preventDefault();
    openQuickSearchFromEl(e?.currentTarget);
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
        className={`fixed top-0 left-0 right-0 z-[100] border-b transition-all duration-300 ease-out flex flex-col ${
          isHidden ? "-translate-y-full" : "translate-y-0"
        } ${
          isScrolled || isMobileMenuOpen
            ? "bg-background/80 backdrop-blur-md border-border"
            : "bg-background/95 backdrop-blur-md border-transparent"
        }`}
      >
        {/* MAIN NAVIGATION */}
        <div className="w-full h-16 md:h-20 flex items-stretch relative z-20">
          {/* BRANDING */}
          <div className="flex items-center px-2 sm:px-3 md:px-10 md:border-r border-border bg-gradient-to-r from-foreground/5 to-transparent shrink-0">
            {" "}
            <div
              onClick={handleLogoClick}
              className="relative z-50 cursor-pointer"
            >
              <Logo />
            </div>
          </div>

          {/* DESKTOP NAVIGATION */}
          <div className="hidden xl:flex flex-1 items-center justify-center">
            <nav
              ref={navContainerRef}
              className="relative flex items-center gap-10"
            >
              {navLinks.map((link) => {
                const isActive = pathname === link.href;

                return (
                  <Link
                    key={link.href}
                    ref={registerNavTab(link.href)}
                    href={link.href}
                    className="group relative py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold uppercase tracking-[0.15em] transition-colors duration-300 ${
                          isActive
                            ? "text-foreground"
                            : "text-muted-foreground group-hover:text-foreground"
                        }`}
                      >
                        {link.label}
                      </span>
                    </div>

                    {!isActive && (
                      <span className="absolute bottom-0 left-0 h-[2px] w-0 bg-primary/50 transition-all duration-300 ease-out group-hover:w-full" />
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

          {/* MOBILE SPACER */}
          <div className="xl:hidden flex-1" />

          {/* NAVIGATION ACTIONS */}
          <div className="flex items-center shrink-0">
            {/* SEARCH */}
            {showSearch && (
              <>
                <div className="hidden md:flex items-center h-full px-4 lg:px-5 border-l border-border">
                  <form
                    onSubmit={handleInlineSearchSubmit}
                    className={`flex items-center h-10 rounded-full border transition-[width,background-color,border-color,padding] duration-[240ms] ease-out-expo overflow-hidden ${
                      isSearchExpanded
                        ? "w-64 lg:w-72 bg-card border-primary/50 px-3 gap-2 shadow-sm"
                        : "w-28 lg:w-32 bg-transparent border-transparent hover:bg-accent px-2 gap-2 cursor-pointer"
                    }`}
                    onClick={() => {
                      if (!isSearchExpanded) setIsSearchExpanded(true);
                    }}
                  >
                    <Search
                      size={17}
                      onClick={(e) => {
                        if (!isSearchExpanded) {
                          e.stopPropagation();
                          setIsSearchExpanded(true);
                        }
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
                          onChange={(e) => setSearchQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") {
                              e.stopPropagation();
                              setIsSearchExpanded(false);
                            }
                          }}
                          placeholder="Search titles..."
                          aria-label="Search movies and TV shows"
                          className="w-full min-w-0 bg-transparent text-xs font-medium text-foreground placeholder:text-muted-foreground focus:outline-none animate-in fade-in duration-200"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openQuickSearchFromEl(e.currentTarget);
                          }}
                          title="Open Quick Search Modal (⌘K)"
                          className="shrink-0 text-[10px] font-mono border border-border px-1.5 py-0.5 rounded-sm bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        >
                          ⌘K
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsSearchExpanded(false);
                          }}
                          aria-label="Close search"
                          className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <X size={14} />
                        </button>
                      </>
                    ) : (
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsSearchExpanded(true);
                          }}
                          className="text-xs font-bold uppercase tracking-wider hidden lg:block text-muted-foreground hover:text-foreground transition-colors"
                          aria-label="Expand search"
                        >
                          Search
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openQuickSearchFromEl(e.currentTarget);
                          }}
                          title="Open Quick Search Modal (⌘K)"
                          aria-label="Open Quick Search Modal"
                          className="text-[10px] font-mono border border-border px-1.5 py-0.5 rounded-sm bg-muted text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
                        >
                          ⌘K
                        </button>
                      </div>
                    )}
                  </form>
                </div>

                <button
                  type="button"
                  onClick={() => setIsSearchExpanded((prev) => !prev)}
                  className="md:hidden flex items-center justify-center h-full w-14 text-foreground hover:bg-accent transition-colors press-feedback"
                  aria-label={isSearchExpanded ? "Close search" : "Search"}
                  aria-expanded={isSearchExpanded}
                >
                  {isSearchExpanded ? <X size={20} /> : <Search size={20} />}
                </button>
              </>
            )}

            {/* FAVOURITES */}
            {showFavorites && (
              <div className="flex items-center justify-center h-full w-12 sm:w-14 md:w-16 border-l border-border hover:bg-accent transition-colors">
                <Link
                  href="/favourites"
                  className="flex items-center justify-center w-full h-full min-w-[44px] min-h-[44px] text-foreground"
                  aria-label="Favourites"
                >
                  <Heart
                    size={18}
                    className={`transition-transform duration-300 ${
                      pathname === "/favourites"
                        ? "fill-foreground"
                        : "hover:scale-110"
                    }`}
                  />
                </Link>
              </div>
            )}

            {/* SETTINGS */}
            <div className="flex items-center justify-center h-full w-12 sm:w-14 md:w-16 border-l border-border hover:bg-accent transition-colors">
              <button
                type="button"
                onClick={(e) => {
                  setSettingsOrigin(captureTriggerOrigin(e));
                  setIsSettingsOpen(true);
                }}
                className="flex items-center justify-center w-full h-full min-w-[44px] min-h-[44px] text-foreground focus:outline-none press-feedback"
                aria-label="Open Settings"
              >
                <Settings
                  size={18}
                  className={`transition-all duration-300 ${
                    isSettingsOpen
                      ? "rotate-90 text-primary"
                      : "hover:rotate-45"
                  }`}
                />
              </button>
            </div>

            {/* MOBILE INLINE EXPANDING SEARCH (does not overlap nav bar) */}
        {showSearch && (
          <div
            data-open={isSearchExpanded ? "true" : "false"}
            className="md:hidden accordion-grid border-t border-border/60 bg-background/95"
          >
            <div>
              <form
                onSubmit={handleInlineSearchSubmit}
                className="flex items-center gap-2 px-4 py-2.5"
              >
                <Search size={16} className="text-primary shrink-0" />
                <input
                  ref={mobileSearchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setIsSearchExpanded(false);
                    }
                  }}
                  placeholder="Search movies, TV shows..."
                  aria-label="Search movies and TV shows"
                  className="flex-1 min-w-0 h-10 bg-muted/60 border border-border rounded-full px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60"
                />
                {searchQuery.trim() && (
                  <button
                    type="submit"
                    aria-label="Submit search"
                    className="flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground press-feedback shrink-0"
                  >
                    <ArrowRight size={16} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openQuickSearchFromEl(e.currentTarget);
                  }}
                  aria-label="Open Quick Search Modal"
                  className="shrink-0 h-10 px-3 rounded-full border border-border bg-muted text-xs font-bold text-foreground hover:bg-accent transition-colors press-feedback"
                >
                  Quick
                </button>
              </form>
            </div>
          </div>
        )}

        {/* MOBILE MENU */}
            <div className="xl:hidden flex items-center justify-center h-full w-12 sm:w-16 border-l border-border">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="flex items-center justify-center w-full h-full min-w-[44px] min-h-[44px] text-foreground hover:rotate-90 transition-transform duration-300"
                aria-label="Toggle Menu"
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-menu"
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* MOBILE INLINE EXPANDING SEARCH (does not overlap nav bar) */}
        {showSearch && (
          <div
            data-open={isSearchExpanded ? "true" : "false"}
            className="md:hidden accordion-grid border-t border-border/60 bg-background/95"
          >
            <div>
              <form
                onSubmit={handleInlineSearchSubmit}
                className="flex items-center gap-2 px-4 py-2.5"
              >
                <Search size={16} className="text-primary shrink-0" />
                <input
                  ref={mobileSearchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setIsSearchExpanded(false);
                    }
                  }}
                  placeholder="Search movies, TV shows..."
                  aria-label="Search movies and TV shows"
                  className="flex-1 min-w-0 h-10 bg-muted/60 border border-border rounded-full px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60"
                />
                {searchQuery.trim() && (
                  <button
                    type="submit"
                    aria-label="Submit search"
                    className="flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground press-feedback shrink-0"
                  >
                    <ArrowRight size={16} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openQuickSearchFromEl(e.currentTarget);
                  }}
                  aria-label="Open Quick Search Modal"
                  className="shrink-0 h-10 px-3 rounded-full border border-border bg-muted text-xs font-bold text-foreground hover:bg-accent transition-colors press-feedback"
                >
                  Quick
                </button>
              </form>
            </div>
          </div>
        )}

        {/* MOBILE MENU */}
        {isMobileMenuOpen && (
          <div
            id="mobile-menu"
            className="absolute top-full left-0 right-0 max-h-[calc(100dvh-4rem-env(safe-area-inset-top))] bg-background/95 backdrop-blur-xl border-t border-border transition-opacity duration-300"
          >
            <div className="flex flex-col max-h-[calc(100dvh-4rem-env(safe-area-inset-top))] overflow-y-auto overscroll-contain px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8">
              <nav className="flex flex-col space-y-1">
                {navLinks.map((item, i) => (
                  <div
                    key={item.label}
                    className="animate-in fade-in slide-in-from-left-4 duration-300"
                    style={{
                      animationFillMode: "both",
                      animationDelay: `${i * 50}ms`,
                    }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="group flex items-center justify-between min-h-[56px] py-2"
                    >
                      <span
                        className={`text-3xl sm:text-4xl font-black uppercase tracking-tighter transition-colors ${
                          pathname === item.href
                            ? "text-foreground"
                            : "text-muted-foreground group-hover:text-foreground"
                        }`}
                      >
                        {item.label}
                      </span>

                      <ArrowRight
                        size={24}
                        className="text-foreground opacity-100 sm:opacity-0 sm:group-hover:opacity-100 -rotate-45 group-hover:rotate-0 transition-all"
                      />
                    </Link>
                  </div>
                ))}
              </nav>

              <div className="mt-8 border-t border-border pt-6">
                <p className="text-[10px] text-muted-foreground font-mono uppercase">
                  © 2025 Crescent Moon.
                </p>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* QUICK SEARCH MODAL */}
      {isQuickSearchOpen && (
        <QuickSearch
          open={isQuickSearchOpen}
          onOpenChange={setIsQuickSearchOpen}
          initialQuery={searchQuery}
          origin={searchOrigin}
        />
      )}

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
