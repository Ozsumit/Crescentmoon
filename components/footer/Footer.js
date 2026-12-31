"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Github,
  Instagram,
  Facebook,
  Mail,
  Clapperboard,
  PlayCircle,
  Download,
  Smartphone,
} from "lucide-react";
import { StaticDeveloperFeedback } from "@/components/feedback";
import { getCmsIcon } from "@/lib/cms-icons";

const AppleIcon = ({ className = "w-5 h-5" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.59.68-1.11 1.79-.97 2.84 1.04.08 2.09-.52 2.73-1.3" />
  </svg>
);

const AndroidIcon = ({ className = "w-5 h-5" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M17.6 9.48l1.84-3.18a.49.49 0 00-.18-.67.5.5 0 00-.68.18l-1.87 3.23A11.46 11.46 0 0012 8c-1.71 0-3.32.37-4.71 1.04L5.42 5.81a.5.5 0 00-.68-.18.49.49 0 00-.18.67L6.4 9.48A10.78 10.78 0 001 18h22a10.78 10.78 0 00-5.4-8.52zM7 15.25a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5zm10 0a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5z" />
  </svg>
);

const WindowsIcon = ({ className = "w-5 h-5" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M2 4.5l8.2-1.1v7.9H2V4.5zm9.4-1.3L22 1.7v9.6H11.4V3.2zM2 12.6h8.2v7.9L2 19.4v-6.8zm9.4 0H22v9.7l-10.6-1.5v-8.2z" />
  </svg>
);

const Footer = ({ siteConfig = null }) => {
  const footerCfg = siteConfig?.footer || {};
  const siteName = siteConfig?.general?.siteName || "Crescent Moon";
  const footerTagline =
    footerCfg.description ||
    siteConfig?.visual?.footerTagline ||
    "The new standard for digital cinema exploration.";
  const enableFeedback =
    footerCfg.showFeedback !== false &&
    siteConfig?.general?.featureFlags?.enableFeedback !== false;
  const showApps = footerCfg.showApps !== false;
  const showMoviePick = footerCfg.showMoviePick !== false;
  const showSocialLinks = footerCfg.showSocialLinks !== false;
  const watermarkText = footerCfg.watermarkText ?? "CRESCENT";
  const contactEmail = footerCfg.contactEmail || "";
  const customContent = footerCfg.customContent || "";

  const appsCfg = siteConfig?.downloads?.apps || {};
  const fallbackMacUrl =
    "https://github.com/Ozsumit/Crescentmoon/releases/download/v2/Cmoon_0.1.0_aarch64.dmg";
  const appPlatforms = [
    {
      key: "mac",
      enabled: appsCfg.mac?.enabled !== undefined ? appsCfg.mac.enabled : true,
      platform: appsCfg.mac?.label || "macOS",
      format: appsCfg.mac?.format || "Download .dmg",
      version: appsCfg.mac?.version || "",
      href:
        appsCfg.mac?.url ||
        (typeof siteConfig?.downloads?.mac === "string"
          ? siteConfig.downloads.mac
          : fallbackMacUrl),
      icon: AppleIcon,
    },
    {
      key: "windows",
      enabled: Boolean(appsCfg.windows?.enabled),
      platform: appsCfg.windows?.label || "Windows",
      format: appsCfg.windows?.format || "Download .exe",
      version: appsCfg.windows?.version || "",
      href: appsCfg.windows?.url || "",
      icon: WindowsIcon,
    },
    {
      key: "android",
      enabled: Boolean(appsCfg.android?.enabled),
      platform: appsCfg.android?.label || "Android",
      format: appsCfg.android?.format || "Download .apk",
      version: appsCfg.android?.version || "",
      href:
        appsCfg.android?.url ||
        (typeof siteConfig?.downloads?.android === "string"
          ? siteConfig.downloads.android
          : ""),
      icon: AndroidIcon,
    },
    {
      key: "ios",
      enabled: Boolean(appsCfg.ios?.enabled),
      platform: appsCfg.ios?.label || "iOS",
      format: appsCfg.ios?.format || "App Store / IPA",
      version: appsCfg.ios?.version || "",
      href: appsCfg.ios?.url || "",
      icon: Smartphone,
    },
  ];
  const appDownloads = appPlatforms.filter(
    (app) => app.enabled && app.href && /^https?:\/\//i.test(app.href),
  );

  const [movieOfTheDay, setMovieOfTheDay] = useState(null);
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    try {
      const cached = sessionStorage.getItem("cmoon_footer_pick");
      if (cached) {
        setMovieOfTheDay(JSON.parse(cached));
        return;
      }
    } catch {
      // Ignore storage errors
    }

    const fetchMovie = async () => {
      try {
        const resp = await fetch(`/api/tmdb/discover?mode=top_rated&page=1`);

        if (!resp.ok) throw new Error("Failed to fetch");
        const data = await resp.json();
        const movies = data.results || [];
        if (movies.length > 0) {
          const picked = movies[Math.floor(Math.random() * movies.length)];
          setMovieOfTheDay(picked);
          try {
            sessionStorage.setItem("cmoon_footer_pick", JSON.stringify(picked));
          } catch {
            // Ignore storage errors
          }
        }
      } catch (error) {
        console.error(error);
      }
    };
    fetchMovie();
  }, []);

  const defaultFooterSections = [
    {
      title: "Discover",
      links: [
        { label: "Now Playing", href: "/#movies" },
        { label: "Trending TV", href: "/#series" },
        { label: "Top Rated", href: "/#top-rated" },
        { label: "Upcoming", href: "/#upcoming" },
      ],
    },
    {
      title: "Studio",
      links: [
        { label: "About Crescent", href: "/about" },
        { label: "The Team", href: "/team" },
        { label: "Careers", href: "/careers" },
        { label: "Press Kit", href: "/press" },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Privacy Policy", href: "/legal/privacy" },
        { label: "Terms of Use", href: "/legal/terms" },
        { label: "Cookie Policy", href: "/legal/cookies" },
      ],
    },
  ];

  const footerSections =
    Array.isArray(footerCfg.columns) && footerCfg.columns.length > 0
      ? footerCfg.columns
      : defaultFooterSections;

  const copyrightLine = (
    footerCfg.copyrightText || "© {year} VASS INC. / COMSIC"
  ).replace(/\{year\}/g, String(currentYear));

  const configuredSocials = Array.isArray(siteConfig?.socialProfiles?.items)
    ? siteConfig.socialProfiles.items
        .filter((s) => s && s.enabled !== false && s.url && s.url.trim())
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : [];

  const socialItems =
    configuredSocials.length > 0
      ? configuredSocials.map((s) => ({
          id: s.id,
          label: s.label || s.platform,
          href: s.url,
          Icon: getCmsIcon(s.icon, Github),
        }))
      : [
          { id: "gh", Icon: Github, label: "GitHub", href: "#" },
          { id: "ig", Icon: Instagram, label: "Instagram", href: "#" },
          { id: "fb", Icon: Facebook, label: "Facebook", href: "#" },
          { id: "em", Icon: Mail, label: "Email", href: "#" },
        ];

  return (
    <footer className="w-full bg-card text-foreground border-t border-border mt-20 relative overflow-hidden">
      {/* Massive Background Brand Text (Subtle) */}
      {watermarkText && (
        <div className="absolute bottom-[-5vw] z-100 left-0 w-full select-none pointer-events-none opacity-[0.05] overflow-hidden leading-none">
          <h1 className="text-[25vw] font-black tracking-tighter text-foreground whitespace-nowrap">
            {watermarkText}
          </h1>
        </div>
      )}

      <div className="max-w-[1600px] mx-auto">
        {/* --- ROW 1: BRAND & FEEDBACK --- */}
        <div className="grid grid-cols-1 lg:grid-cols-2 border-b border-border">
          {/* Brand Identity + App Downloads */}
          <div className="p-5 sm:p-8 md:p-12 lg:p-16 border-b lg:border-b-0 lg:border-r border-border flex flex-col justify-between gap-6 sm:gap-10 h-full">
            <div>
              <div className="flex items-center gap-2 mb-6">
                <div className="w-8 h-8 bg-none text-primary-foreground rounded-lg flex items-center justify-center">
                  <Image src="/logo.svg" alt="alt" width={50} height={50} />
                </div>
                <span className="text-2xl font-sans font-bold tracking-tight leading-10 text-foreground">
                  {siteName}
                </span>
              </div>
              <h2 className="text-3xl md:text-5xl font-medium tracking-tight leading-[1.1] max-w-full">
                {footerTagline}
              </h2>
            </div>

            {/* App Downloads */}
            {showApps && appDownloads.length > 0 && (
              <div className="relative z-10">
                <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-4">
                  Get the App
                </p>
                <div className="flex flex-wrap gap-3">
                  {appDownloads.map(
                    ({ key, platform, format, version, href, icon: Icon }) => (
                      <a
                        key={key || platform}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="group flex items-center gap-3 px-4 py-3 rounded-xl border border-border bg-foreground/[0.02] hover:bg-foreground/[0.06] hover:border-foreground/30 transition-all duration-300 min-w-[175px]"
                      >
                        <Icon className="w-5 h-5 text-foreground shrink-0" />
                        <div className="flex flex-col leading-tight">
                          <span className="text-sm font-semibold text-foreground">
                            {platform}
                            {version ? (
                              <span className="ml-1.5 text-[10px] font-mono text-muted-foreground font-normal">
                                {version}
                              </span>
                            ) : null}
                          </span>
                          <span className="text-[11px] font-mono text-muted-foreground">
                            {format}
                          </span>
                        </div>
                        <Download
                          size={14}
                          className="ml-auto text-muted-foreground group-hover:text-foreground group-hover:translate-y-0.5 transition-all"
                        />
                      </a>
                    ),
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Inline Developer Feedback Form */}
          {enableFeedback && (
            <div className="p-5 sm:p-8 md:p-12 lg:p-4 flex flex-col justify-center bg-foreground/[0.01]">
              <StaticDeveloperFeedback />
            </div>
          )}
        </div>

        {/* --- ROW 2: LINKS & MOVIE PICK --- */}
        <div className="grid z-1 grid-cols-1 md:grid-cols-12">
          {/* Navigation Links (Takes up 8 columns) */}
          <div className={`${showMoviePick ? "md:col-span-8" : "md:col-span-12"} grid grid-cols-2 sm:grid-cols-3 border-b md:border-b-0 ${showMoviePick ? "md:border-r border-border" : ""}`}>
            {footerSections.map((section) => (
              <div
                key={section.id || section.title}
                className="p-5 sm:p-8 md:p-12 border-r border-border last:border-r-0"
              >
                <h3 className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-4 sm:mb-6">
                  {section.title}
                </h3>
                <ul className="space-y-0.5 sm:space-y-4">
                  {(section.links || []).map((link) => {
                    const isExt =
                      link.openInNewTab ||
                      /^https?:\/\//i.test(link.href || "");
                    return (
                      <li key={link.id || link.href}>
                        {isExt ? (
                          <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center min-h-[44px] md:min-h-0 py-1 md:py-0 text-sm text-muted-foreground hover:text-foreground transition-colors hover:translate-x-1 duration-300"
                          >
                            {link.label}
                          </a>
                        ) : (
                          <Link
                            href={link.href || "#"}
                            className="flex items-center min-h-[44px] md:min-h-0 py-1 md:py-0 text-sm text-muted-foreground hover:text-foreground transition-colors hover:translate-x-1 duration-300"
                          >
                            {link.label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          {/* Movie of the Day (Takes up 4 columns) */}
          {showMoviePick && (
          <div className="md:col-span-4 p-5 sm:p-8 md:p-12 flex flex-col bg-transparent justify-between min-h-[240px] sm:min-h-[300px] relative group overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-xs font-mono uppercase text-muted-foreground">
                  <Clapperboard size={14} />
                  <span>Creator's Pick</span>
                </div>
              </div>

              {movieOfTheDay ? (
                <Link href={`/movie/${movieOfTheDay.id}`} className="block">
                  <h4 className="text-2xl font-bold leading-tight mb-2 group-hover:underline decoration-1 underline-offset-4 decoration-border">
                    {movieOfTheDay.title}
                  </h4>
                  <p className="text-sm text-muted-foreground line-clamp-3 mb-6">
                    {movieOfTheDay.overview}
                  </p>
                  <div className="inline-flex items-center gap-2 text-sm font-bold border-b border-foreground pb-0.5">
                    <PlayCircle size={16} />
                    Watch Trailer
                  </div>
                </Link>
              ) : (
                <div className="animate-pulse bg-muted w-full h-32 rounded-lg" />
              )}
            </div>
          </div>
          )}
        </div>

        {/* --- ROW 3: FOOTER BOTTOM --- */}
        <div className="border-t border-border p-5 sm:p-6 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 md:pb-8 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs text-muted-foreground font-mono text-center sm:text-left">
            <span>{copyrightLine}</span>
            {contactEmail && (
              <a
                href={`mailto:${contactEmail}`}
                className="hover:text-foreground transition-colors"
              >
                {contactEmail}
              </a>
            )}
            {customContent && (
              <span className="text-muted-foreground/80">{customContent}</span>
            )}
          </div>
          {showSocialLinks && socialItems.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-6">
              {socialItems.map(({ id, Icon, label, href }) => {
                const isPlaceholder = href === "#";
                const isMail = href.startsWith("mailto:");
                return (
                  <a
                    key={id}
                    href={href}
                    target={isPlaceholder || isMail ? undefined : "_blank"}
                    rel={isPlaceholder || isMail ? undefined : "noopener noreferrer"}
                    aria-label={label}
                    className="flex items-center justify-center min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 text-muted-foreground hover:text-foreground transition-colors hover:-translate-y-1 duration-300"
                  >
                    <Icon size={20} />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
