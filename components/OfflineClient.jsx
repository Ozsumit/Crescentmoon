"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { WifiOff, RefreshCw, Heart, Clock, Home, CheckCircle2, XCircle } from "lucide-react";

export default function OfflineClient() {
  const [counts, setCounts] = useState({ favorites: 0, progress: 0 });
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    try {
      const favs = JSON.parse(localStorage.getItem("favorites") || "[]");
      const progress = JSON.parse(localStorage.getItem("mediaProgress") || "{}");
      setCounts({
        favorites: Array.isArray(favs) ? favs.length : 0,
        progress: progress && typeof progress === "object" ? Object.keys(progress).length : 0,
      });
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const handleRetry = () => {
    setRetrying(true);
    window.location.reload();
  };

  return (
    <div className="min-h-[80svh] flex items-center justify-center px-4 py-24">
      <div className="w-full max-w-lg rounded-2xl border border-border/60 bg-card/85 backdrop-blur-md p-6 sm:p-8 shadow-[0_18px_48px_-20px_hsl(var(--primary)/0.25)] space-y-6">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary">
            <WifiOff size={22} />
          </div>
          <div className="min-w-0 space-y-1">
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              You&apos;re offline
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We couldn&apos;t reach Cmoon right now. Check your internet
              connection and try again.
            </p>
          </div>
        </div>

        {/* What works vs unavailable */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-border/50 bg-background/50 p-3.5 space-y-2">
            <p className="font-semibold text-foreground flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-emerald-400" />
              Available Offline
            </p>
            <ul className="space-y-1 text-muted-foreground">
              <li>• Saved library ({counts.favorites})</li>
              <li>• Watch progress ({counts.progress})</li>
              <li>• Previously visited pages</li>
              <li>• Theme &amp; player settings</li>
            </ul>
          </div>
          <div className="rounded-xl border border-border/50 bg-background/50 p-3.5 space-y-2">
            <p className="font-semibold text-foreground flex items-center gap-1.5">
              <XCircle size={14} className="text-rose-400" />
              Needs Connection
            </p>
            <ul className="space-y-1 text-muted-foreground">
              <li>• Video streaming playback</li>
              <li>• Live search &amp; new titles</li>
              <li>• Submitting feedback</li>
              <li>• Admin panel updates</li>
            </ul>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="flex-1 min-w-[140px] min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-[opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            <RefreshCw size={14} className={retrying ? "animate-spin" : ""} />
            {retrying ? "Checking..." : "Retry Connection"}
          </button>

          <Link
            href="/favourites"
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-muted/70 border border-border/60 text-foreground px-4 text-xs font-medium hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Heart size={14} />
            Library
          </Link>

          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-muted/70 border border-border/60 text-foreground px-4 text-xs font-medium hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Home size={14} />
            Home
          </Link>
        </div>

        {counts.progress > 0 && (
          <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <Clock size={12} className="shrink-0" />
            Your watch progress is saved locally and will resume once you&apos;re
            back online.
          </p>
        )}
      </div>
    </div>
  );
}
