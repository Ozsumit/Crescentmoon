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
import useSettingsStore from "@/components/settings-store";

const ALTERNATE_DOMAINS = [
  "skq.qzz.io",
  "comsic.qzz.io",
  "movie.sumit.info.np",
];

const QuickSearch = dynamic(() => import("../searchbar"), {
  ssr: false,
});

const Header = ({ siteConfig = null }) => {
  const autoHideHeader = useSettingsStore((s) => s.autoHideHeader);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [settingsOrigin, setSettingsOrigin] = useState(null);
  const [showDomainNotice, setShowDomainNotice] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [hasOpenedSettings, setHasOpenedSettings] = useState(false);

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

          if (autoHideHeader !== false && scrolledDown && !isMobileMenuOpen) {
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
  }, [isMobileMenuOpen, autoHideHeader]);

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
                setHasOpenedSettings(true);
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

      {/* FULLSCREEN MOBILE MENU */}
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
          className="xl:hidden fixed inset-0 z-[130] bg-background/95 backdrop-blur-md flex flex-col animate-in fade-in duration-200"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between h-16 px-4 sm:px-6 shrink-0">
            <div onClick={() => setIsMobileMenuOpen(false)}>
              <Logo />
            </div>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="Close Menu"
              className="flex items-center justify-center w-10 h-10 rounded-full bg-muted/70 text-foreground hover:bg-accent transition-colors duration-150 press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X size={20} />
            </button>
          </div>

          {/* Fullscreen Nav Links */}
          <nav className="flex-1 flex flex-col justify-center overflow-y-auto overscroll-contain px-5 sm:px-8 py-6">
            <div className="w-full max-w-md mx-auto space-y-2">
              {navLinks.map((item, i) => {
                const isActive = pathname === item.href;
                const Icon = item.icon || Home;
                const isExt =
                  item.openInNewTab || /^https?:\/\//i.test(item.href || "");

                const linkContent = (
                  <>
                    <div className="flex items-center gap-4 min-w-0">
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                          isActive
                            ? "bg-primary text-primary-foreground shadow-[0_8px_20px_-8px_hsl(var(--primary)/0.65)]"
                            : "bg-muted/70 text-muted-foreground group-hover:text-foreground group-hover:bg-accent"
                        }`}
                      >
                        <Icon size={18} />
                      </span>
                      <span
                        className={`font-display text-2xl sm:text-3xl font-bold tracking-tight truncate ${
                          isActive
                            ? "text-primary"
                            : "text-foreground"
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>

                    <ArrowRight
                      size={20}
                      className={`shrink-0 transition-transform duration-200 ${
                        isActive
                          ? "text-primary translate-x-0.5"
                          : "text-muted-foreground/70 group-hover:text-foreground group-hover:translate-x-1"
                      }`}
                    />
                  </>
                );

                return (
                  <div
                    key={item.id || item.label}
                    className="animate-in fade-in slide-in-from-bottom-2 duration-200"
                    style={{
                      animationFillMode: "both",
                      animationDelay: `${i * 40}ms`,
                    }}
                  >
                    {isExt ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="group flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3 hover:bg-card/80 transition-colors"
                      >
                        {linkContent}
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`group flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3 transition-colors ${
                          isActive
                            ? "bg-primary/10"
                            : "hover:bg-card/80"
                        }`}
                      >
                        {linkContent}
                      </Link>
                    )}

                    {item.children?.length > 0 && (
                      <div className="pl-16 pr-3 pt-1 pb-2 flex flex-wrap gap-2">
                        {item.children.map((child) => (
                          <Link
                            key={child.id || child.href}
                            href={child.href}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="rounded-full bg-muted/60 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                          >
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </nav>

          {/* Utility Footer */}
          <div className="shrink-0 px-5 sm:px-8 pb-5 pt-3 border-t border-border/40">
            <div className="w-full max-w-md mx-auto space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                {showFavorites && (
                  <Link
                    href="/favourites"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center justify-center gap-2 h-12 rounded-xl text-xs font-semibold transition-colors press-feedback ${
                      pathname === "/favourites"
                        ? "bg-primary text-primary-foreground shadow-[0_6px_18px_-6px_hsl(var(--primary)/0.55)]"
                        : "bg-card/80 text-foreground border border-border/50 hover:bg-accent/70"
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
                    setHasOpenedSettings(true);
                    setIsSettingsOpen(true);
                  }}
                  className={`flex items-center justify-center gap-2 h-12 rounded-xl text-xs font-semibold bg-card/80 text-foreground border border-border/50 hover:bg-accent/70 transition-colors press-feedback ${
                    showFavorites ? "" : "col-span-2"
                  }`}
                >
                  <Settings size={15} />
                  <span>Settings</span>
                </button>
              </div>
              <p className="text-center text-[11px] font-mono text-muted-foreground/70">
                © {new Date().getFullYear()} {siteConfig?.general?.siteName || "Crescent Moon"}
              </p>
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

      {/* SETTINGS MODAL (stays mounted after first open so exit animation returns to trigger) */}
      {hasOpenedSettings && (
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
