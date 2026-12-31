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
  ChevronDown,
  ExternalLink,
} from "lucide-react";

import Logo from "./Logo";
import { getCmsIcon } from "@/lib/cms-icons";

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

  const [openDropdownId, setOpenDropdownId] = useState(null);
  const configuredNav = Array.isArray(siteConfig?.navigation?.items)
    ? siteConfig.navigation.items.filter((item) => item && item.enabled !== false)
    : [];

  const navLinks =
    configuredNav.length > 0
      ? configuredNav.map((item) => ({
          id: item.id || item.href,
          href: item.href || "/",
          label: item.label || "Link",
          icon: getCmsIcon(item.icon, Home),
          openInNewTab: Boolean(item.openInNewTab),
          children: Array.isArray(item.children)
            ? item.children.filter((c) => c && c.enabled !== false)
            : [],
        }))
      : [
          visual.showNavHome !== false && {
            id: "home",
            href: "/",
            label: "Home",
            icon: Home,
            openInNewTab: false,
            children: [],
          },
          visual.showNavMovies !== false && {
            id: "movies",
            href: "/movie",
            label: "Movies",
            icon: Film,
            openInNewTab: false,
            children: [],
          },
          visual.showNavSeries !== false && {
            id: "series",
            href: "/series",
            label: "Series",
            icon: Tv,
            openInNewTab: false,
            children: [],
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
        style={{
          top: "var(--announcement-height, 0px)",
          paddingTop: "env(safe-area-inset-top)",
        }}
        className={`fixed left-0 right-0 z-[100] border-b transition-[transform,top,background-color,border-color] duration-300 ease-out flex flex-col ${
          isHidden ? "-translate-y-[calc(100%+var(--announcement-height,0px))]" : "translate-y-0"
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
                const hasChildren = link.children && link.children.length > 0;
                const isExternal = /^https?:\/\//i.test(link.href);

                if (hasChildren) {
                  const isOpen = openDropdownId === link.id;
                  return (
                    <div
                      key={link.id}
                      className="relative"
                      onMouseEnter={() => setOpenDropdownId(link.id)}
                      onMouseLeave={() => setOpenDropdownId(null)}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenDropdownId(isOpen ? null : link.id)
                        }
                        aria-expanded={isOpen}
                        className="group relative flex items-center gap-1 py-2 px-1"
                      >
                        <span
                          className={`text-xs font-bold uppercase tracking-[0.14em] transition-colors duration-200 ${
                            isActive || isOpen
                              ? "text-foreground"
                              : "text-muted-foreground group-hover:text-foreground"
                          }`}
                        >
                          {link.label}
                        </span>
                        <ChevronDown
                          size={12}
                          className={`text-muted-foreground transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-foreground" : ""
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="absolute left-0 top-full pt-2 z-50 min-w-[220px]">
                          <div className="rounded-xl border border-border bg-card/95 backdrop-blur-xl p-1.5 shadow-xl">
                            {link.children.map((child) => {
                              const ChildIcon = getCmsIcon(child.icon);
                              const childExt =
                                child.openInNewTab ||
                                /^https?:\/\//i.test(child.href || "");
                              return childExt ? (
                                <a
                                  key={child.id || child.href}
                                  href={child.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setOpenDropdownId(null)}
                                  className="flex items-start gap-2.5 rounded-lg px-3 py-2 text-xs hover:bg-accent/60 transition-colors"
                                >
                                  <ChildIcon
                                    size={14}
                                    className="mt-0.5 text-muted-foreground shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-foreground flex items-center gap-1">
                                      {child.label}
                                      <ExternalLink size={10} className="opacity-60" />
                                    </p>
                                    {child.description && (
                                      <p className="text-[11px] text-muted-foreground truncate">
                                        {child.description}
                                      </p>
                                    )}
                                  </div>
                                </a>
                              ) : (
                                <Link
                                  key={child.id || child.href}
                                  href={child.href}
                                  onClick={() => setOpenDropdownId(null)}
                                  className="flex items-start gap-2.5 rounded-lg px-3 py-2 text-xs hover:bg-accent/60 transition-colors"
                                >
                                  <ChildIcon
                                    size={14}
                                    className="mt-0.5 text-muted-foreground shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-foreground">
                                      {child.label}
                                    </p>
                                    {child.description && (
                                      <p className="text-[11px] text-muted-foreground truncate">
                                        {child.description}
                                      </p>
                                    )}
                                  </div>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                if (isExternal || link.openInNewTab) {
                  return (
                    <a
                      key={link.id}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative py-2 px-1 inline-flex items-center gap-1"
                    >
                      <span className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground group-hover:text-foreground transition-colors duration-200">
                        {link.label}
                      </span>
                      <ExternalLink size={10} className="text-muted-foreground" />
                    </a>
                  );
                }

                return (
                  <Link
                    key={link.id}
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

      </header>

      {/* FULLSCREEN BRUTALIST MOBILE MENU */}
      {isMobileMenuOpen && (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation Menu"
          style={{
            paddingTop: "env(safe-area-inset-top)",
            paddingBottom: "env(safe-area-inset-bottom)",
          }}
          className="xl:hidden fixed inset-0 z-[130] bg-background flex flex-col animate-in fade-in duration-200"
        >
          {/* Brutalist Top Bar */}
          <div className="flex items-center justify-between h-16 px-4 sm:px-6 border-b-2 border-border shrink-0">
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.25em] text-muted-foreground">
              Menu
            </span>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="Close Menu"
              className="flex items-center justify-center w-11 h-11 border-2 border-foreground text-foreground hover:bg-foreground hover:text-background transition-colors duration-150 press-feedback"
            >
              <X size={22} strokeWidth={2.5} />
            </button>
          </div>

          {/* Fullscreen Nav Links */}
          <nav className="flex-1 flex flex-col justify-center overflow-y-auto overscroll-contain px-4 sm:px-8">
            <div className="border-t-2 border-border">
              {navLinks.map((item, i) => {
                const isActive = pathname === item.href;
                return (
                  <div
                    key={item.label}
                    className="border-b-2 border-border animate-in fade-in slide-in-from-bottom-2 duration-200"
                    style={{
                      animationFillMode: "both",
                      animationDelay: `${i * 45}ms`,
                    }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`group flex items-center justify-between py-5 sm:py-7 px-2 transition-colors duration-150 ${
                        isActive
                          ? "bg-foreground text-background"
                          : "text-foreground hover:bg-muted/60"
                      }`}
                    >
                      <div className="flex items-baseline gap-4 min-w-0">
                        <span
                          className={`text-xs font-mono font-bold tracking-widest shrink-0 ${
                            isActive
                              ? "text-background/70"
                              : "text-muted-foreground"
                          }`}
                        >
                          0{i + 1}
                        </span>
                        <span className="text-4xl sm:text-6xl font-black uppercase tracking-tighter leading-none truncate">
                          {item.label}
                        </span>
                      </div>

                      <ArrowRight
                        size={28}
                        strokeWidth={2.5}
                        className={`shrink-0 transition-transform duration-200 ${
                          isActive
                            ? "rotate-0 text-background"
                            : "-rotate-45 group-hover:rotate-0 text-foreground"
                        }`}
                      />
                    </Link>
                  </div>
                );
              })}
            </div>
          </nav>

          {/* Brutalist Utility Footer */}
          <div className="shrink-0 border-t-2 border-border">
            <div className="grid grid-cols-2 divide-x-2 divide-border">
              {showFavorites && (
                <Link
                  href="/favourites"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center justify-center gap-2.5 h-14 text-xs font-mono font-bold uppercase tracking-[0.18em] transition-colors press-feedback ${
                    pathname === "/favourites"
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-foreground hover:text-background"
                  }`}
                >
                  <Heart
                    size={15}
                    className={pathname === "/favourites" ? "fill-current" : ""}
                  />
                  <span>Favourites</span>
                </Link>
              )}
              <button
                type="button"
                onClick={(e) => {
                  setIsMobileMenuOpen(false);
                  setSettingsOrigin(captureTriggerOrigin(e));
                  setIsSettingsOpen(true);
                }}
                className={`flex items-center justify-center gap-2.5 h-14 text-xs font-mono font-bold uppercase tracking-[0.18em] text-foreground hover:bg-foreground hover:text-background transition-colors press-feedback ${
                  showFavorites ? "" : "col-span-2"
                }`}
              >
                <Settings size={15} />
                <span>Settings</span>
              </button>
            </div>
            <div className="px-4 sm:px-6 py-3 border-t border-border/60 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
              <span>© 2026 Crescent Moon</span>
              <span>Cmoon</span>
            </div>
          </div>
        </div>
      )}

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
