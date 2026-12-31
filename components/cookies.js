"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export default function CookieConsent() {
  const [showConsent, setShowConsent] = useState(false);

  useEffect(() => {
    let timer;
    try {
      const localConsent = localStorage.getItem("cookieConsent");
      if (!localConsent) {
        // Delay slightly so the page settles calmly before showing the notice
        timer = setTimeout(() => setShowConsent(true), 1200);
      }
    } catch {
      /* ignore storage errors */
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  const acceptCookies = () => {
    setShowConsent(false);
    try {
      localStorage.setItem("cookieConsent", "true");
    } catch {
      /* ignore storage errors */
    }
  };

  const declineCookies = () => {
    setShowConsent(false);
    try {
      localStorage.setItem("cookieConsent", "false");
    } catch {
      /* ignore storage errors */
    }
  };

  if (!showConsent) return null;

  return (
    <div
      role="region"
      aria-label="Cookie and privacy notice"
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 right-3 sm:left-5 sm:right-auto sm:max-w-sm z-[105] animate-in fade-in slide-in-from-bottom-3 duration-300"
    >
      <div className="rounded-2xl bg-card/95 backdrop-blur-xl border border-border/60 shadow-[0_16px_40px_-16px_hsl(var(--primary)/0.28)] p-4 flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary mt-0.5">
            <ShieldCheck size={16} />
          </div>
          <div className="min-w-0 space-y-1">
            <h2 className="font-display text-sm font-semibold text-foreground leading-tight">
              Privacy &amp; Cookies
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              We use essential storage and basic analytics to keep Cmoon fast.{" "}
              <Link
                href="/legal/privacy"
                className="text-foreground font-medium underline decoration-border underline-offset-4 hover:text-primary transition-colors"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={declineCookies}
            className="h-9 px-3.5 rounded-lg bg-muted/70 text-foreground text-xs font-medium hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring whitespace-nowrap"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={acceptCookies}
            className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-[opacity,transform] shadow-[0_6px_18px_-6px_hsl(var(--primary)/0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring whitespace-nowrap"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
