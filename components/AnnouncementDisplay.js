"use client";

import React, { useEffect, useState, useRef } from "react";
import { X, Megaphone, Sparkles, AlertTriangle, CheckCircle2, ArrowRight } from "lucide-react";
import { lockBodyScroll, unlockBodyScroll } from "@/lib/body-scroll-lock";

const VARIANT_STYLES = {
  info: {
    banner: "bg-indigo-600/95 text-white border-indigo-500/40",
    badge: "bg-white/15 text-white",
    icon: Megaphone,
  },
  promo: {
    banner: "bg-zinc-900 text-zinc-100 border-indigo-500/50",
    badge: "bg-indigo-500/20 text-indigo-300",
    icon: Sparkles,
  },
  warning: {
    banner: "bg-amber-500/95 text-zinc-950 border-amber-400/50",
    badge: "bg-black/15 text-zinc-950",
    icon: AlertTriangle,
  },
  success: {
    banner: "bg-emerald-600/95 text-white border-emerald-500/40",
    badge: "bg-white/15 text-white",
    icon: CheckCircle2,
  },
};

export default function AnnouncementDisplay({ announcement }) {
  const [visible, setVisible] = useState(false);
  const bannerRef = useRef(null);

  const enabled = Boolean(announcement?.enabled && announcement?.text?.trim());
  const id = announcement?.id || "ann-default";
  const frequency = announcement?.frequency || "every_visit";
  const displayStyle = announcement?.displayStyle === "modal" ? "modal" : "banner";
  const variant = VARIANT_STYLES[announcement?.variant] ? announcement.variant : "info";

  useEffect(() => {
    if (!enabled) {
      setVisible(false);
      return;
    }

    try {
      const seenKey = `cmoon_ann_seen_${id}`;
      const visitsKey = `cmoon_ann_visits_${id}`;
      const sessionCountedKey = `cmoon_ann_session_counted_${id}`;
      const sessionDismissedKey = `cmoon_ann_session_dismissed_${id}`;

      if (frequency === "once") {
        if (localStorage.getItem(seenKey) === "1") {
          setVisible(false);
          return;
        }
        setVisible(true);
        return;
      }

      if (frequency === "every_third") {
        if (sessionStorage.getItem(sessionDismissedKey) === "1") {
          setVisible(false);
          return;
        }

        let visits = Number(localStorage.getItem(visitsKey) || "0");
        if (sessionStorage.getItem(sessionCountedKey) !== "1") {
          visits += 1;
          localStorage.setItem(visitsKey, String(visits));
          sessionStorage.setItem(sessionCountedKey, "1");
        }

        setVisible((visits - 1) % 3 === 0);
        return;
      }

      // Default: every_visit (dismissible for current browser session)
      if (sessionStorage.getItem(sessionDismissedKey) === "1") {
        setVisible(false);
        return;
      }
      setVisible(true);
    } catch {
      setVisible(true);
    }
  }, [enabled, id, frequency]);

  useEffect(() => {
    if (displayStyle !== "modal" || !enabled || !visible) return;
    lockBodyScroll("announcement-modal");
    return () => unlockBodyScroll("announcement-modal");
  }, [displayStyle, enabled, visible]);

  const handleDismiss = () => {
    setVisible(false);
    try {
      if (frequency === "once") {
        localStorage.setItem(`cmoon_ann_seen_${id}`, "1");
      } else {
        sessionStorage.setItem(`cmoon_ann_session_dismissed_${id}`, "1");
      }
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!enabled || !visible || displayStyle !== "modal") return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") handleDismiss();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, visible, displayStyle, frequency, id]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (!enabled || !visible || displayStyle !== "banner") {
      root.style.setProperty("--announcement-height", "0px");
      return;
    }

    const el = bannerRef.current;
    if (!el) return;

    const updateHeight = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      root.style.setProperty("--announcement-height", `${h}px`);
    };

    updateHeight();

    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateHeight);
      ro.observe(el);
    }
    window.addEventListener("resize", updateHeight, { passive: true });

    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateHeight);
      root.style.setProperty("--announcement-height", "0px");
    };
  }, [enabled, visible, displayStyle, announcement?.text, announcement?.title]);

  if (!enabled || !visible) return null;

  const style = VARIANT_STYLES[variant];
  const Icon = style.icon;

  if (displayStyle === "modal") {
    return (
      <div
        className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-xl border border-border bg-card text-foreground p-5 sm:p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Icon size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold break-words">
                  {announcement.title || "Announcement"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              className="flex items-center justify-center w-11 h-11 sm:w-auto sm:h-auto sm:p-1 shrink-0 rounded-md text-muted-foreground hover:text-foreground"
              aria-label="Dismiss announcement"
            >
              <X size={16} />
            </button>
          </div>

          <p className="mt-3 text-sm text-muted-foreground leading-relaxed break-words [overflow-wrap:anywhere]">
            {announcement.text}
          </p>

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleDismiss}
              className="min-h-[44px] sm:min-h-0 rounded-md border border-border px-3.5 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Dismiss
            </button>
            {announcement.link && (
              <a
                href={announcement.link}
                onClick={handleDismiss}
                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 rounded-md bg-primary text-primary-foreground px-3.5 py-2 text-xs font-medium hover:opacity-90"
              >
                {announcement.linkLabel || "Learn more"}
                <ArrowRight size={13} />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={bannerRef}
      style={{ paddingTop: "calc(0.5rem + env(safe-area-inset-top))" }}
      className={`fixed top-0 left-0 right-0 w-full border-b pl-4 pr-10 sm:px-4 pb-2 text-xs sm:text-sm font-medium z-[110] flex items-center justify-center gap-3 ${style.banner}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Icon size={14} className="shrink-0" />
        {announcement.title && (
          <span
            className={`hidden sm:inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0 ${style.badge}`}
          >
            {announcement.title}
          </span>
        )}
        <span className="truncate">{announcement.text}</span>
        {announcement.link && (
          <a
            href={announcement.link}
            className="inline-flex items-center gap-1 underline underline-offset-2 hover:opacity-90 shrink-0 font-semibold"
          >
            {announcement.linkLabel || "View"}
            <ArrowRight size={12} />
          </a>
        )}
      </div>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Close announcement"
        className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 rounded opacity-80 hover:opacity-100 after:absolute after:-inset-1.5 after:content-['']"
      >
        <X size={14} />
      </button>
    </div>
  );
}
