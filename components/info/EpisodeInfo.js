"use client";
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Play,
  Star,
  Clock,
  Calendar,
  Server,
  Heart,
  Share2,
  Film,
  Languages,
  Check,
  Crown,
  Webhook,
  Clapperboard,
  ShieldAlert,
  List,
  X,
  Info,
  ChevronRight,
  ChevronDown,
  Download,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ShareButton from "@/components/ShareButton";

import { LiquidHeart } from "@/components/ui/liquid-heart";
import { OriginModal } from "@/components/ui/origin-modal";
import { captureTriggerOrigin } from "@/lib/motion";
import useSettingsStore from "@/components/settings-store";
import { TV_SERVERS as DEFAULT_TV_SOURCES } from "@/lib/config";
import { lockBodyScroll, unlockBodyScroll } from "@/lib/body-scroll-lock";
import { DEFAULT_SITE_CONFIG, buildDownloadUrl } from "@/lib/config-schema";

// --- CONSTANTS & HELPERS ---

const getIcon = (iconName, props = { className: "w-4 h-4" }) => {
  const icons = {
    Play,
    Star,
    Clock,
    Calendar,
    Server,
    Heart,
    Share2,
    Film,
    Languages,
    Check,
    Crown,
    Webhook,
    Clapperboard,
    ShieldAlert,
    List,
    X,
    Info,
    ChevronRight,
    ChevronDown,
    Download,
  };
  const IconComponent = icons[iconName] || Play;
  return <IconComponent {...props} />;
};

// --- MAIN COMPONENT ---

const EpisodeInfo = ({
  episodeDetails,
  seriesId,
  seasonData,
  seriesData,
  videoSources = [],
  adminDefaultServer = "",
  cast: initialCast = [],
  recommendations: initialRecommendations = [],
}) => {
  const {
    defaultTvServer,
    tvServerUserSet,
    adminDefaultTvServer,
    cachedTvSources,
    cachedSiteConfig,
    syncWithDatabase,
    setDefaultTvServer,
    showAdNotice,
  } = useSettingsStore();

  const downloadConfig = useMemo(
    () => ({
      ...DEFAULT_SITE_CONFIG.downloads,
      ...(cachedSiteConfig?.downloads || {}),
    }),
    [cachedSiteConfig],
  );
  const canDownloadTv =
    downloadConfig.enabled !== false && downloadConfig.tvEnabled !== false;

  // Memoize sources to prevent unnecessary re-runs of the initialization effect
  const sources = useMemo(() => {
    const baseList =
      videoSources.length > 0
        ? videoSources
        : cachedTvSources && cachedTvSources.length > 0
          ? cachedTvSources
          : [];
    const activeSources = baseList.filter((s) => s.active !== false);
    return activeSources.length > 0 ? activeSources : DEFAULT_TV_SOURCES;
  }, [videoSources, cachedTvSources]);

  const [isMounted, setIsMounted] = useState(false);
  const [selectedServer, setSelectedServer] = useState(sources[0]);
  const [defaultServerName, setDefaultServerName] = useState("");
  const [selectedSeason, setSelectedSeason] = useState(seasonData);
  const [selectedEpisode, setSelectedEpisode] = useState(episodeDetails);
  const [iframeSrc, setIframeSrc] = useState("");

  const [cast, setCast] = useState(initialCast);
  const [recommendations, setRecommendations] = useState(
    initialRecommendations,
  );
  const [isFavorite, setIsFavorite] = useState(false);
  const [synopsisExpanded, setSynopsisExpanded] = useState(false);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [showAdPopup, setShowAdPopup] = useState(false);
  const [showDownloadPopup, setShowDownloadPopup] = useState(false);
  const [downloadOrigin, setDownloadOrigin] = useState(null);
  const [isSeasonDropdownOpen, setIsSeasonDropdownOpen] = useState(false);

  useEffect(() => {
    if (!showDownloadPopup) return;
    lockBodyScroll("episode-info-popup");
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setShowDownloadPopup(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      unlockBodyScroll("episode-info-popup");
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showDownloadPopup]);

  const lastSavedTime = useRef(0);
  const dropdownRef = useRef(null);

  // Determine Prev & Next Episode
  const prevEpisode = selectedSeason.episodes?.find(
    (ep) => ep.episode_number === selectedEpisode.episode_number - 1,
  );
  const nextEpisode = selectedSeason.episodes?.find(
    (ep) => ep.episode_number === selectedEpisode.episode_number + 1,
  );

  // --- HYDRATION & INITIALIZATION ---
  useEffect(() => {
    setIsMounted(true);
    syncWithDatabase(false).catch(() => {});
    const dismissed = sessionStorage.getItem("adblockerNoticeDismissed");
    if (dismissed !== "true" && showAdNotice) setShowAdPopup(true);

    // Resolve saved configurations with admin default unless user explicitly overrode
    const effectiveAdminDefault =
      adminDefaultServer || adminDefaultTvServer || "";
    const savedDefault = tvServerUserSet
      ? defaultTvServer || localStorage.getItem("defaultTvServerName") || ""
      : effectiveAdminDefault || defaultTvServer || "";
    const savedSession = sessionStorage.getItem("sessionTvServerName");

    if (savedDefault) {
      setDefaultServerName(savedDefault);
    }

    const initialServerName =
      savedSession || savedDefault || sources[0]?.name || "";
    const initialServer =
      sources.find((s) => s.name === initialServerName) || sources[0];

    if (initialServer) {
      setSelectedServer(initialServer);
    }
  }, [
    sources,
    defaultTvServer,
    tvServerUserSet,
    adminDefaultServer,
    adminDefaultTvServer,
    showAdNotice,
    syncWithDatabase,
  ]);

  // Click outside listener for dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsSeasonDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // --- DATA FETCHING ---
  useEffect(() => {
    const favs = JSON.parse(localStorage.getItem("favorites") || "[]");
    setIsFavorite(favs.some((i) => i.id === seriesData.id));
  }, [seriesId, seriesData.id]);

  // --- URL BUILDER ---
  useEffect(() => {
    if (!isMounted || !selectedServer || !seriesId || !selectedEpisode) return;
    const { url, paramStyle } = selectedServer;
    const { season_number, episode_number } = selectedEpisode;
    let finalUrl = "";

    switch (paramStyle) {
      case "path-hyphen-mapi":
        finalUrl = `${url}${seriesId}-${season_number}-${episode_number}`;
        break;
      case "cinesrc":
        finalUrl = `${url}${seriesId}?s=${season_number}&e=${episode_number}`;
        break;
      default:
        finalUrl = `${url}${seriesId}/${season_number}/${episode_number}`;
        break;
    }
    setIframeSrc(finalUrl);
  }, [selectedServer, seriesId, selectedEpisode, isMounted]);

  // --- PROGRESS TRACKING ---
  useEffect(() => {
    if (!seriesData || !selectedEpisode || typeof window === "undefined")
      return;
    const saveProgressPayload = (currentTime, duration) => {
      try {
        const progressDict = JSON.parse(
          localStorage.getItem("mediaProgress") || "{}",
        );
        progressDict[seriesData.id] = {
          id: seriesData.id,
          type: "tv",
          title: seriesData.name,
          poster_path: seriesData.poster_path,
          backdrop_path: seriesData.backdrop_path,
          overview: seriesData.overview,
          vote_average: seriesData.vote_average,
          last_season_watched: selectedEpisode.season_number,
          last_episode_watched: selectedEpisode.episode_number,
          last_updated: Date.now(),
          progress: {
            watched: Number(currentTime),
            duration: Number(duration),
          },
        };
        localStorage.setItem("mediaProgress", JSON.stringify(progressDict));
        window.dispatchEvent(new Event("storage"));
      } catch (e) {}
    };

    const currentProgress = JSON.parse(
      localStorage.getItem("mediaProgress") || "{}",
    )[seriesData.id];
    const isSameEpisode =
      currentProgress &&
      currentProgress.last_season_watched === selectedEpisode.season_number &&
      currentProgress.last_episode_watched === selectedEpisode.episode_number;

    if (!isSameEpisode) {
      saveProgressPayload(0, (selectedEpisode.runtime || 24) * 60);
      lastSavedTime.current = 0;
    }

    const handleMessage = (event) => {
      try {
        let data = event.data;
        if (typeof data === "string") data = JSON.parse(data);
        const isTimeUpdate =
          data.event === "timeupdate" || data.type === "timeupdate";
        if (
          isTimeUpdate ||
          data.currentTime !== undefined ||
          data?.data?.currentTime !== undefined
        ) {
          const currentTime =
            data.currentTime ?? data.data?.currentTime ?? data.time ?? 0;
          const duration =
            data.duration ??
            data.data?.duration ??
            selectedEpisode.runtime * 60 ??
            1440;

          if (
            currentTime > 0 &&
            Math.abs(currentTime - lastSavedTime.current) >= 5
          ) {
            saveProgressPayload(currentTime, duration);
            lastSavedTime.current = currentTime;
          }
        }
      } catch (err) {}
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [seriesData, selectedEpisode]);

  // --- HANDLERS ---
  const handleServerChange = (server) => {
    setSelectedServer(server);
    sessionStorage.setItem("sessionTvServerName", server.name);
  };

  const handleSetDefault = (serverName) => {
    setDefaultServerName(serverName);
    localStorage.setItem("defaultTvServerName", serverName);

    // Sync with state store if the setter is available
    if (typeof setDefaultTvServer === "function") {
      setDefaultTvServer(serverName);
    }

    setToast(`Set ${serverName} as default source`);
    setTimeout(() => setToast(null), 3000);
  };

  const updateURL = (seasonNumber, episodeNumber) => {
    window.history.pushState(
      null,
      "",
      `/series/${seriesId}/season/${seasonNumber}/${episodeNumber}`,
    );
  };

  const handleSeasonChange = async (seasonNumber) => {
    if (seasonNumber === selectedSeason.season_number) return;
    try {
      const res = await fetch(
        `/api/tmdb/details?type=tv&id=${seriesId}&kind=season&season=${seasonNumber}`,
      );
      const data = await res.json();
      setSelectedSeason(data); // Browsing context updated, active video unchanged.
    } catch (e) {
      setToast(`Error loading Season ${seasonNumber}`);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleEpisodeClick = (ep) => {
    setSelectedEpisode(ep);
    updateURL(ep.season_number, ep.episode_number);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleFav = () => {
    const favs = JSON.parse(localStorage.getItem("favorites") || "[]");
    if (isFavorite) {
      localStorage.setItem(
        "favorites",
        JSON.stringify(favs.filter((i) => i.id !== seriesData.id)),
      );
      setToast("Removed from Library");
    } else {
      localStorage.setItem("favorites", JSON.stringify([...favs, seriesData]));
      setToast("Added to Library");
    }
    setIsFavorite(!isFavorite);
    setTimeout(() => setToast(null), 3000);
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setToast("Link copied to clipboard");
    setTimeout(() => setToast(null), 3000);
  };

  const dismissAd = () => {
    sessionStorage.setItem("adblockerNoticeDismissed", "true");
    setShowAdPopup(false);
  };

  const bgImage = seriesData.backdrop_path
    ? `https://image.tmdb.org/t/p/original${seriesData.backdrop_path}`
    : `https://image.tmdb.org/t/p/original${seriesData.poster_path}`;

  return (
    <div className="min-h-screen bg-background text-foreground font-sans pt-20 lg:pt-[90px] lg:mt-[2rem] pb-16 selection:bg-primary/30 relative">
      {/* Cinematic Background Layer */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background to-background z-10" />
        <img
          src={bgImage}
          decoding="async"
          className="w-full h-full object-cover blur-[64px] opacity-20 scale-105"
          alt=""
        />
      </div>

      <div className="max-w-[1800px] mx-auto px-3 sm:px-6 sm:pt-16 lg:px-8 relative z-10">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
          {/* =========================================
              LEFT COLUMN: PLAYER & INFO
              ========================================= */}
          <div className="flex-1 min-w-0 lg:w-[65%] xl:w-[70%] flex flex-col gap-4 sm:gap-6">
            {/* 1. THE PLAYER */}
            <div className="w-full aspect-video bg-black rounded-xl sm:rounded-2xl overflow-hidden shadow-2xl border border-border relative group ring-1 ring-border">
              {isMounted && iframeSrc ? (
                <iframe
                  src={iframeSrc}
                  className="w-full h-full absolute inset-0 z-10"
                  allowFullScreen
                  allow="autoplay; encrypted-media; picture-in-picture; accelerometer; gyroscope"
                  referrerPolicy="no-referrer"
                  title="Player"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground text-xs sm:text-sm gap-3 sm:gap-4 absolute inset-0 z-0 bg-background">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 border-border border-t-primary animate-spin" />
                  <span className="font-medium tracking-wide">
                    Loading Player...
                  </span>
                </div>
              )}
            </div>

            {/* 2. HEADER INFO & METADATA (Parity with MovieInfo) */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-between items-start bg-card/40 p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-border backdrop-blur-md">
              <div className="flex-1 min-w-0 w-full">
                {/* Episode & Rating Pills */}
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-2">
                  <span className="text-primary font-bold bg-primary/10 px-2 sm:px-2.5 py-0.5 rounded-md text-[10px] sm:text-xs border border-primary/20">
                    S{selectedEpisode.season_number} E{selectedEpisode.episode_number}
                  </span>
                  {selectedEpisode.vote_average > 0 && (
                    <span className="text-primary font-bold flex items-center gap-1 bg-primary/10 px-2 py-0.5 rounded-md text-[10px] sm:text-xs border border-primary/20">
                      <Star size={11} className="fill-current" />
                      {selectedEpisode.vote_average.toFixed(1)}
                    </span>
                  )}
                </div>

                <h1 className="text-xl sm:text-3xl lg:text-4xl font-black tracking-tight text-foreground mb-1 leading-tight break-words [overflow-wrap:anywhere]">
                  {seriesData.name}
                </h1>

                {selectedEpisode.name && (
                  <p className="text-xs sm:text-sm text-foreground/85 font-semibold mb-2 break-words">
                    {selectedEpisode.name}
                  </p>
                )}

                {/* Expandable Synopsis */}
                <div className="mb-3">
                  <p
                    className={`text-xs sm:text-sm text-muted-foreground font-medium leading-relaxed ${
                      synopsisExpanded ? "" : "line-clamp-3"
                    }`}
                  >
                    {selectedEpisode.overview ||
                      seriesData.overview ||
                      "No synopsis available for this episode."}
                  </p>
                  {(selectedEpisode.overview || "").length > 140 && (
                    <button
                      type="button"
                      onClick={() => setSynopsisExpanded((v) => !v)}
                      className="mt-1 text-[11px] font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                    >
                      {synopsisExpanded ? "Show less" : "Read more"}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs sm:text-sm font-medium">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Clock size={13} /> {selectedEpisode.runtime || 24}m
                  </span>
                  <span className="text-foreground/30">•</span>
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Calendar size={13} />{" "}
                    {selectedEpisode.air_date?.split("-")[0] || "-"}
                  </span>
                  {selectedSeason.episodes?.length > 0 && (
                    <>
                      <span className="text-foreground/30">•</span>
                      <span className="text-muted-foreground text-xs">
                        {selectedSeason.episodes.length} episodes
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Action Buttons (Unified Mobile Parity with MovieInfo) */}
              <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border">
                <button
                  type="button"
                  onClick={toggleFav}
                  className={`flex-1 min-w-0 sm:flex-none min-h-[44px] h-11 sm:w-12 sm:h-12 flex items-center justify-center gap-1.5 px-2 sm:px-0 rounded-xl transition-all active:scale-95 shadow-md border ${
                    isFavorite
                      ? "bg-destructive/10 border-destructive/20 text-destructive hover:bg-destructive/20"
                      : "bg-primary text-primary-foreground border-primary hover:opacity-90"
                  }`}
                  title="Save to Library"
                  aria-label={isFavorite ? "Remove from Library" : "Save to Library"}
                >
                  <LiquidHeart active={isFavorite} size={18} />
                  <span className="sm:hidden text-[11px] font-bold whitespace-nowrap">
                    {isFavorite ? "Saved" : "Save"}
                  </span>
                </button>

                {canDownloadTv && (
                  <button
                    type="button"
                    onClick={(e) => {
                      if (downloadConfig.openInNewTab && selectedEpisode) {
                        const url =
                          buildDownloadUrl(downloadConfig.tvUrlTemplate, {
                            id: seriesId,
                            season: selectedEpisode.season_number,
                            episode: selectedEpisode.episode_number,
                          }) ||
                          `https://vidvault.to/tv/${seriesId}/${selectedEpisode.season_number}/${selectedEpisode.episode_number}`;
                        window.open(url, "_blank", "noopener,noreferrer");
                      } else {
                        setDownloadOrigin(captureTriggerOrigin(e));
                        setShowDownloadPopup(true);
                      }
                    }}
                    className="flex-1 min-w-0 sm:flex-none min-h-[44px] h-11 sm:w-12 sm:h-12 flex items-center justify-center gap-1.5 px-2 sm:px-0 rounded-xl transition-all active:scale-95 shadow-md border border-primary/50 text-foreground hover:bg-primary/5"
                    title="Download Episode"
                    aria-label="Download Episode"
                  >
                    <Download size={18} />
                    <span className="sm:hidden text-[11px] font-bold whitespace-nowrap">
                      Download
                    </span>
                  </button>
                )}

                <ShareButton
                  title={`${seriesData.name} — S${selectedEpisode?.season_number}E${selectedEpisode?.episode_number}`}
                  text={`Watch ${seriesData.name} S${selectedEpisode?.season_number}E${selectedEpisode?.episode_number} (${selectedEpisode?.name || "Episode"}) on Cmoon`}
                  url={`/series/${seriesId}/season/${selectedEpisode?.season_number}/${selectedEpisode?.episode_number}`}
                  variant="outline"
                  align="right"
                  direction="down"
                  className="flex-1 min-w-0 sm:flex-none justify-center"
                />
              </div>
            </div>

            {/* Prev / Next Episode Quick Switcher */}
            {(prevEpisode || nextEpisode) && (
              <div className="flex items-center gap-2 sm:gap-3">
                {prevEpisode ? (
                  <button
                    type="button"
                    onClick={() => handleEpisodeClick(prevEpisode)}
                    className="flex-1 min-w-0 min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-border/70 bg-card/40 hover:bg-accent/60 px-3 py-2 text-xs font-semibold text-foreground transition-colors active:scale-[0.98]"
                  >
                    <ChevronRight size={14} className="rotate-180 shrink-0 text-muted-foreground" />
                    <span className="truncate">
                      Prev: E{prevEpisode.episode_number}
                    </span>
                  </button>
                ) : (
                  <div className="flex-1" />
                )}
                {nextEpisode ? (
                  <button
                    type="button"
                    onClick={() => handleEpisodeClick(nextEpisode)}
                    className="flex-1 min-w-0 min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary/20 px-3 py-2 text-xs font-semibold text-primary transition-colors active:scale-[0.98]"
                  >
                    <span className="truncate">
                      Next: E{nextEpisode.episode_number}
                    </span>
                    <ChevronRight size={14} className="shrink-0" />
                  </button>
                ) : (
                  <div className="flex-1" />
                )}
              </div>
            )}

            {/* 3. SOURCE SELECTION GRID */}
            <div className="bg-card/40 p-4 sm:p-5 rounded-xl sm:rounded-2xl border border-border backdrop-blur-md">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Server size={14} className="text-primary" />
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                    Select Stream Server
                  </h3>
                </div>
                <span className="text-[10px] text-muted-foreground bg-foreground/5 px-2.5 py-1 rounded-full border border-border">
                  {sources.length} Available
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {sources.map((s) => {
                  const isActive = selectedServer?.name === s.name;
                  const isDefault = s.name === defaultServerName;
                  return (
                    <div
                      key={s.name}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleServerChange(s)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleServerChange(s);
                        }
                      }}
                      onDoubleClick={() => handleSetDefault(s.name)}
                      className={`relative cursor-pointer p-2.5 sm:p-3 rounded-xl border text-left flex items-center gap-2.5 sm:gap-3 transition-all duration-200 group active:scale-95
                        ${
                          isActive
                            ? "bg-primary/10 border-primary/40 ring-1 ring-primary/20"
                            : "bg-foreground/[0.02] border-border hover:bg-foreground/[0.05] hover:border-foreground/10"
                        }
                      `}
                    >
                      {/* Icon Container */}
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border transition-colors
                        ${
                          isActive
                            ? "bg-primary/20 text-primary border-primary/20"
                            : "bg-muted text-muted-foreground border-border group-hover:text-foreground"
                        }
                      `}
                      >
                        {typeof s.icon === "string"
                          ? getIcon(s.icon, { className: "w-4 h-4" })
                          : s.icon}
                      </div>

                      {/* Server Details */}
                      <div className="min-w-0 flex-1">
                        <span
                          className={`text-xs font-bold block truncate transition-colors ${isActive ? "text-foreground" : "text-muted-foreground"}`}
                        >
                          {s.name}
                        </span>
                        <span className="text-[9px] text-muted-foreground font-medium block uppercase tracking-wide mt-0.5">
                          {s.features?.[0] || "Standard"}
                        </span>
                      </div>

                      {/* Default Server Indicator / Touch Setter */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSetDefault(s.name);
                        }}
                        aria-label={
                          isDefault
                            ? `${s.name} is the default source`
                            : `Set ${s.name} as default source`
                        }
                        className={`absolute top-0 right-0 sm:top-2 sm:right-2 flex items-center justify-center w-11 h-11 sm:w-auto sm:h-auto sm:p-0 rounded-full hover:bg-foreground/10 transition-colors sm:after:absolute sm:after:-inset-1.5 sm:after:content-[''] ${
                          isDefault ? "" : "sm:hidden"
                        }`}
                        title={
                          isDefault ? "Default source" : "Tap to set as default"
                        }
                      >
                        <Star
                          size={isDefault ? 10 : 12}
                          className={
                            isDefault
                              ? "text-amber-500 fill-amber-500"
                              : "text-muted-foreground/50 hover:text-amber-500"
                          }
                        />
                      </button>
                    </div>
                  );
                })}
              </div>

              <p className="text-[10px] text-neutral-500 mt-3 px-1 flex items-center gap-1.5">
                <Info size={11} className="text-neutral-600" />
                <span>
                  Double-click a server card to save as your default preference.
                </span>
              </p>
            </div>

            {/* 4. DETAILS TABS (Overview & Cast) */}
            <div className="mt-2">
              <div className="flex gap-1 p-1 bg-foreground/[0.04] border border-border rounded-2xl w-full sm:w-fit mb-5">
                {["overview", "cast"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className="relative flex-1 sm:flex-none min-h-[44px] sm:min-h-0 px-6 py-2.5 rounded-xl text-xs font-bold capitalize tracking-wide transition-colors shrink-0 text-center"
                  >
                    {activeTab === tab && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute inset-0 bg-primary/10 border border-primary/20 rounded-xl z-0"
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 30,
                        }}
                      />
                    )}
                    <span
                      className={`relative z-10 ${activeTab === tab ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
                    >
                      {tab}
                    </span>
                  </button>
                ))}
              </div>

              <div className="bg-card/40 border border-border rounded-2xl p-4 sm:p-6 backdrop-blur-md min-h-[200px]">
                <AnimatePresence mode="wait">
                  {activeTab === "overview" && (
                    <motion.div
                      key="overview"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-6"
                    >
                      <div>
                        <h3 className="text-[10px] font-bold uppercase text-primary tracking-widest mb-2">
                          Episode Synopsis
                        </h3>
                        <p className="text-sm leading-relaxed text-muted-foreground font-medium">
                          {selectedEpisode.overview ||
                            "No overview available for this episode."}
                        </p>
                      </div>
                      <div className="pt-4 border-t border-border">
                        <h3 className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest mb-2">
                          Series Overview
                        </h3>
                        <p className="text-xs leading-relaxed text-muted-foreground/60">
                          {seriesData.overview}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === "cast" && (
                    <motion.div
                      key="cast"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                    >
                      {cast.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center gap-3 p-2 rounded-xl hover:bg-foreground/5 transition-colors group"
                        >
                          <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 bg-muted border border-border">
                            <img
                              src={
                                c.profile_path
                                  ? `https://image.tmdb.org/t/p/w185${c.profile_path}`
                                  : "https://via.placeholder.com/50"
                              }
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                              alt={c.name}
                            />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-foreground truncate">
                              {c.name}
                            </div>
                            <div className="text-[10px] text-muted-foreground uppercase tracking-wide truncate mt-0.5">
                              {c.character}
                            </div>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* =========================================
              RIGHT COLUMN: SIDEBAR FEED
              ========================================= */}
          <div className="w-full lg:w-[35%] xl:w-[30%] shrink-0 space-y-6">
            {/* 1. UP NEXT / NEXT EPISODE */}
            {nextEpisode && (
              <div className="bg-card/50 p-4 border border-border rounded-2xl backdrop-blur-xl">
                <span className="text-[11px] font-bold text-primary uppercase tracking-wider block mb-3">
                  Up Next
                </span>

                <div
                  onClick={() => handleEpisodeClick(nextEpisode)}
                  className="flex gap-3.5 cursor-pointer group"
                >
                  <div className="relative w-36 aspect-video bg-muted rounded-lg overflow-hidden shrink-0 border border-border">
                    {nextEpisode.still_path ? (
                      <img
                        src={`https://image.tmdb.org/t/p/w300${nextEpisode.still_path}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        alt={nextEpisode.name}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
                        <Film size={16} />
                      </div>
                    )}
                    <span className="absolute bottom-1 right-1 bg-background/80 text-[10px] font-bold px-1.5 py-0.5 rounded text-foreground tracking-wide">
                      {nextEpisode.runtime || 24}m
                    </span>
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-start">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1">
                      Episode {nextEpisode.episode_number}
                    </span>
                    <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                      {nextEpisode.name}
                    </h4>
                    <p className="text-[11px] text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
                      {nextEpisode.overview || "No summary available."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 2. OTHER EPISODES WITH DROPDOWN SELECTOR */}
            <div className="bg-card/50 p-4 border border-border rounded-2xl backdrop-blur-xl space-y-4">
              <div className="space-y-3">
                {/* Custom Dropdown */}
                <div className="relative w-full" ref={dropdownRef}>
                  <button
                    onClick={() =>
                      setIsSeasonDropdownOpen(!isSeasonDropdownOpen)
                    }
                    className="w-full min-h-[44px] sm:min-h-0 flex items-center justify-between gap-2 px-4 py-2.5 bg-foreground/5 border border-border rounded-xl text-xs font-bold tracking-wide text-foreground hover:bg-foreground/10 hover:border-foreground/20 transition-all"
                  >
                    <span className="flex items-center gap-2">
                      <List size={14} className="text-primary" />
                      {selectedSeason.name ||
                        `Season ${selectedSeason.season_number}`}
                    </span>
                    <ChevronDown
                      size={14}
                      className={`text-muted-foreground transition-transform duration-200 ${isSeasonDropdownOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  <AnimatePresence>
                    {isSeasonDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.15 }}
                        className="absolute left-0 right-0 mt-2 z-50 max-h-64 overflow-y-auto bg-card border border-border rounded-xl shadow-2xl custom-scrollbar"
                      >
                        {seriesData.seasons
                          ?.filter((s) => s.episode_count > 0)
                          .map((s) => {
                            const isActive =
                              selectedSeason.season_number === s.season_number;
                            return (
                              <button
                                key={s.id}
                                onClick={() => {
                                  handleSeasonChange(s.season_number);
                                  setIsSeasonDropdownOpen(false);
                                }}
                                className={`w-full min-h-[44px] sm:min-h-0 text-left px-4 py-3 text-xs font-semibold transition-colors flex items-center justify-between
                                  ${isActive ? "text-primary bg-primary/10" : "text-foreground/80 hover:bg-foreground/5 hover:text-foreground"}`}
                              >
                                <span>{s.name}</span>
                                <span className="text-[10px] text-muted-foreground font-normal">
                                  {s.episode_count} Episodes
                                </span>
                              </button>
                            );
                          })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Episodes List */}
              <div className="space-y-4 sm:max-h-[350px] overflow-y-auto custom-scrollbar pr-1 pt-1">
                {selectedSeason.episodes?.map((ep) => {
                  const isCurrentPlaying =
                    selectedEpisode.season_number === ep.season_number &&
                    selectedEpisode.episode_number === ep.episode_number;

                  return (
                    <div
                      key={ep.id}
                      onClick={() => handleEpisodeClick(ep)}
                      className={`flex gap-3 cursor-pointer group p-1.5 rounded-lg transition-colors
                          ${isCurrentPlaying ? "bg-primary/10 border border-primary/20" : "hover:bg-foreground/5"}`}
                    >
                      <div className="relative w-28 aspect-video bg-muted rounded-lg overflow-hidden shrink-0 border border-border">
                        {ep.still_path ? (
                          <img
                            src={`https://image.tmdb.org/t/p/w300${ep.still_path}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            alt={ep.name}
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
                            <Film size={14} />
                          </div>
                        )}
                        <span className="absolute bottom-1 right-1 bg-background/80 text-[9px] font-bold px-1 rounded text-foreground">
                          {ep.runtime || 24}m
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <span
                          className={`text-[9px] font-bold ${isCurrentPlaying ? "text-primary" : "text-muted-foreground"} uppercase`}
                        >
                          {isCurrentPlaying
                            ? "Now Playing"
                            : `Episode ${ep.episode_number}`}
                        </span>
                        <h4
                          className={`text-xs font-bold group-hover:text-primary transition-colors line-clamp-1 mt-0.5
                            ${isCurrentPlaying ? "text-foreground" : "text-muted-foreground"}`}
                        >
                          {ep.name}
                        </h4>
                        <p className="text-[10px] text-muted-foreground/60 truncate mt-0.5">
                          {ep.air_date?.split("-")[0] || "-"}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. RECOMMENDATIONS */}
            <div className="bg-card/50 p-4 border border-border rounded-2xl backdrop-blur-xl space-y-4">
              <h3 className="text-sm font-bold text-foreground border-b border-border pb-2">
                Recommended Shows
              </h3>

              <div className="space-y-4 sm:max-h-[400px] overflow-y-auto custom-scrollbar pr-1">
                {recommendations.map((m) => (
                  <a
                    key={m.id}
                    href={`/series/${m.id}`}
                    className="flex gap-3 cursor-pointer group"
                  >
                    <div className="relative w-28 h-16 bg-muted rounded-lg overflow-hidden shrink-0 border border-border">
                      <img
                        src={`https://image.tmdb.org/t/p/w300${m.backdrop_path || m.poster_path}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        alt={m.name}
                        loading="lazy"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                        {m.name}
                      </h4>
                      <div className="flex items-center gap-1.5 mt-1 text-[10px] text-muted-foreground font-semibold">
                        <span className="flex items-center gap-0.5 text-primary">
                          <Star size={8} className="fill-current" />
                          {m.vote_average?.toFixed(1)}
                        </span>
                        <span>•</span>
                        <span>{m.first_air_date?.split("-")[0] || "-"}</span>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* TOAST NOTIFICATIONS */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-50 bg-card border border-border text-foreground px-5 py-3.5 rounded-full shadow-2xl font-bold text-xs flex items-center gap-3 min-w-[250px] max-w-[90vw] justify-center backdrop-blur-xl"
          >
            <div className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0">
              <Check size={12} strokeWidth={3} />
            </div>
            {toast}
          </motion.div>
        )}

        {/* ADBLOCK WARNING */}
        {showAdPopup && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-4 right-4 sm:left-auto sm:right-6 z-[100] sm:w-[340px] max-w-[calc(100vw-2rem)] bg-card border border-border p-4 sm:p-5 rounded-2xl shadow-2xl backdrop-blur-xl"
          >
            <div className="flex gap-4 items-start">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
                <ShieldAlert className="text-primary" size={18} />
              </div>
              <div className="flex-1 pt-0.5">
                <h4 className="font-bold text-foreground text-sm mb-1">
                  Adblock Recommended
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Third-party sources may contain popups. We strongly advise
                  using{" "}
                  <span className="text-primary font-bold">uBlock Origin</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={dismissAd}
                aria-label="Dismiss adblock notice"
                className="flex items-center justify-center w-11 h-11 sm:w-auto sm:h-auto sm:p-1.5 shrink-0 text-muted-foreground hover:text-foreground bg-foreground/5 hover:bg-foreground/10 rounded-full transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          </motion.div>
        )}

        {/* DOWNLOAD PORTAL MODAL */}
        <OriginModal
          isOpen={showDownloadPopup}
          onClose={() => setShowDownloadPopup(false)}
          origin={downloadOrigin}
          scrollLockId="episode-download-modal"
          ariaLabel="Download episode"
          zIndexClass="z-[110]"
          backdropClassName="bg-black/80 backdrop-blur-md"
          contentClassName="max-w-4xl"
        >
          <div className="relative w-full max-w-4xl h-[80dvh] sm:h-[80vh] max-h-[calc(100dvh-1.5rem)] bg-background border border-border rounded-2xl overflow-hidden flex flex-col shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)]">
            {/* Header */}
            <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4 border-b border-border bg-foreground/[0.02]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shrink-0">
                  <Download size={16} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-foreground uppercase tracking-wider truncate">
                    {downloadConfig.modalTitle || "Download Options"}
                  </h3>
                  <p className="text-[10px] text-muted-foreground font-light truncate">
                    {downloadConfig.modalNotice ||
                      `S${selectedEpisode?.season_number} E${selectedEpisode?.episode_number} — Download links${
                        downloadConfig.providerName
                          ? ` via ${downloadConfig.providerName}`
                          : ""
                      }`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDownloadPopup(false)}
                aria-label="Close download dialog"
                className="flex items-center justify-center w-11 h-11 sm:w-auto sm:h-auto sm:p-2 shrink-0 text-muted-foreground hover:text-foreground bg-foreground/5 hover:bg-foreground/10 rounded-full transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Iframe Body */}
            <div className="flex-1 bg-background relative">
              {selectedEpisode && (
                <iframe
                  src={
                    buildDownloadUrl(downloadConfig.tvUrlTemplate, {
                      id: seriesId,
                      season: selectedEpisode.season_number,
                      episode: selectedEpisode.episode_number,
                    }) ||
                    `https://vidvault.to/tv/${seriesId}/${selectedEpisode.season_number}/${selectedEpisode.episode_number}`
                  }
                  className="w-full h-full absolute inset-0 z-10 border-0"
                  allowFullScreen
                  title="Download Portal"
                />
              )}
            </div>
          </div>
        </OriginModal>
      </AnimatePresence>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
};

export default EpisodeInfo;
