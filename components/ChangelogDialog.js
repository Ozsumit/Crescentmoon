"use client";

import React, { useEffect, useState } from "react";
import { Sparkles, Wrench, Zap, X } from "lucide-react";
import { OriginModal } from "@/components/ui/origin-modal";

const TYPE_META = {
  new: {
    label: "New",
    cls: "bg-primary/15 text-primary border-primary/25",
    icon: Sparkles,
  },
  improved: {
    label: "Improved",
    cls: "bg-sky-500/15 text-sky-400 border-sky-500/25",
    icon: Zap,
  },
  fixed: {
    label: "Fixed",
    cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
    icon: Wrench,
  },
};

export default function ChangelogDialog({ changelog }) {
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState(null);

  const enabled = Boolean(changelog?.enabled);
  const version = changelog?.version || "1.0.0";
  const autoOpen = changelog?.autoOpen !== false;
  const entries = Array.isArray(changelog?.entries)
    ? changelog.entries.filter((e) => e && (e.title || e.description))
    : [];

  // Auto-open once per version for returning visitors (never collide with first-load cookie notice)
  useEffect(() => {
    if (!enabled || !autoOpen || entries.length === 0) return;
    let timer;
    try {
      const hasConsentChoice = Boolean(localStorage.getItem("cookieConsent"));
      if (!hasConsentChoice) return;

      const seenKey = `cmoon_changelog_seen_${version}`;
      if (localStorage.getItem(seenKey) !== "1") {
        timer = setTimeout(() => {
          setOrigin(null);
          setOpen(true);
        }, 1200);
      }
    } catch {
      /* ignore storage errors */
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [enabled, autoOpen, version, entries.length]);

  // Allow any button (e.g. Footer "What's New") to open the dialog with trigger origin
  useEffect(() => {
    const handleOpen = (e) => {
      if (!enabled) return;
      setOrigin(e?.detail?.origin || null);
      setOpen(true);
    };
    window.addEventListener("cmoon:open-changelog", handleOpen);
    return () => window.removeEventListener("cmoon:open-changelog", handleOpen);
  }, [enabled]);

  const handleClose = () => {
    setOpen(false);
    try {
      localStorage.setItem(`cmoon_changelog_seen_${version}`, "1");
    } catch {
      /* ignore storage errors */
    }
  };

  if (!enabled) return null;

  return (
    <OriginModal
      isOpen={open}
      onClose={handleClose}
      origin={origin}
      scrollLockId="changelog-modal"
      ariaLabel={changelog?.title || "What's New"}
      zIndexClass="z-[160]"
      contentClassName="max-w-lg"
    >
      <div className="bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82dvh]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 py-4 sm:py-5 border-b border-border/70 bg-muted/20 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              {changelog?.badgeLabel && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/15 text-primary border border-primary/25">
                  {changelog.badgeLabel}
                </span>
              )}
              <span className="text-[11px] font-mono text-muted-foreground">
                v{version}
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-black tracking-tight text-foreground truncate">
              {changelog?.title || "What's New"}
            </h2>
            {changelog?.subtitle && (
              <p className="text-xs sm:text-sm text-muted-foreground">
                {changelog.subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close changelog"
            className="flex items-center justify-center w-9 h-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 press-feedback"
          >
            <X size={18} />
          </button>
        </div>

        {/* Entries */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-3.5">
          {entries.length > 0 ? (
            entries.map((entry, idx) => {
              const meta = TYPE_META[entry.type] || TYPE_META.new;
              const Icon = meta.icon;
              return (
                <div
                  key={entry.id || idx}
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-background/60 border border-border/70"
                >
                  <div className={`mt-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider shrink-0 ${meta.cls}`}>
                    <Icon size={10} />
                    {meta.label}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    {entry.title && (
                      <h3 className="text-sm font-bold text-foreground leading-snug">
                        {entry.title}
                      </h3>
                    )}
                    {entry.description && (
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {entry.description}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6">
              No updates listed for this version yet.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-border/70 bg-muted/15 flex justify-end shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="h-10 px-5 rounded-full bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity press-feedback"
          >
            {changelog?.ctaLabel || "Got it"}
          </button>
        </div>
      </div>
    </OriginModal>
  );
}
