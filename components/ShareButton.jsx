"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Share2,
  Copy,
  Check,
  X,
  MessageCircle,
  Send,
  Globe,
  ExternalLink,
} from "lucide-react";

const PLATFORM_LIST = [
  {
    id: "whatsapp",
    label: "WhatsApp",
    color: "hover:bg-emerald-500/15 hover:text-emerald-400",
    getUrl: (url, text) =>
      `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`,
  },
  {
    id: "facebook",
    label: "Facebook",
    color: "hover:bg-blue-500/15 hover:text-blue-400",
    getUrl: (url) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  },
  {
    id: "x",
    label: "X / Twitter",
    color: "hover:bg-sky-500/15 hover:text-sky-400",
    getUrl: (url, text) =>
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
  },
  {
    id: "telegram",
    label: "Telegram",
    color: "hover:bg-cyan-500/15 hover:text-cyan-400",
    getUrl: (url, text) =>
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
  },
  {
    id: "reddit",
    label: "Reddit",
    color: "hover:bg-orange-500/15 hover:text-orange-400",
    getUrl: (url, text) =>
      `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(text)}`,
  },
  {
    id: "instagram",
    label: "Instagram",
    color: "hover:bg-pink-500/15 hover:text-pink-400",
    copyOnly: true,
    hint: "Copied link for Instagram",
  },
  {
    id: "tiktok",
    label: "TikTok",
    color: "hover:bg-rose-500/15 hover:text-rose-400",
    copyOnly: true,
    hint: "Copied link for TikTok",
  },
];

export default function ShareButton({
  title = "Check this out on Cmoon",
  text = "",
  url = "",
  label = "Share",
  variant = "glass", // "glass" | "icon" | "outline"
  className = "",
  align = "left", // "left" | "right"
  direction = "up", // "up" | "down"
}) {
  const [open, setOpen] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState("");
  const containerRef = useRef(null);

  const resolvedUrl =
    url && /^https?:\/\//i.test(url)
      ? url
      : typeof window !== "undefined"
        ? url
          ? `${window.location.origin}${url.startsWith("/") ? url : `/${url}`}`
          : window.location.href
        : "";

  const shareText = text || title || "Watch on Cmoon";

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const copyToClipboard = async (value, feedback = "Link copied!") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedMsg(feedback);
    } catch {
      setCopiedMsg("Copy failed — select URL");
    }
    setTimeout(() => setCopiedMsg(""), 2200);
  };

  const handleNativeShare = async () => {
    if (typeof navigator === "undefined" || !navigator.share) return;
    try {
      await navigator.share({
        title,
        text: shareText,
        url: resolvedUrl,
      });
      setOpen(false);
    } catch {
      // User cancelled native share sheet
    }
  };

  const triggerClasses =
    variant === "icon"
      ? "inline-flex items-center justify-center w-10 h-10 rounded-full bg-card/80 border border-border/60 text-foreground hover:bg-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      : variant === "outline"
        ? "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-muted/70 border border-border/60 text-foreground hover:bg-accent text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        : "inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-xl transition-all font-medium text-sm shadow-lg shadow-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 active:scale-[0.98]";

  const popoverPos =
    direction === "down"
      ? `top-full mt-2 ${align === "right" ? "right-0" : "left-0"}`
      : `bottom-full mb-2.5 ${align === "right" ? "right-0" : "left-0"}`;

  const hasNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={label}
        className={triggerClasses}
      >
        <Share2 size={18} />
        {variant !== "icon" && <span>{label}</span>}
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute ${popoverPos} z-[120] w-64 max-w-[calc(100vw-2rem)] rounded-2xl bg-card/95 backdrop-blur-xl border border-border/70 shadow-[0_18px_48px_-16px_hsl(var(--primary)/0.35)] p-3 text-foreground animate-in fade-in zoom-in-95 duration-150`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-border/50">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-muted-foreground truncate">
              Share Title
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close share menu"
              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X size={13} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {PLATFORM_LIST.map((p) => {
              const Icon =
                p.id === "whatsapp"
                  ? MessageCircle
                  : p.id === "telegram"
                    ? Send
                    : p.copyOnly
                      ? Copy
                      : Globe;

              if (p.copyOnly) {
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="menuitem"
                    onClick={() =>
                      copyToClipboard(`${shareText} — ${resolvedUrl}`, p.hint)
                    }
                    className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium bg-background/50 border border-border/40 text-foreground transition-colors ${p.color}`}
                  >
                    <Icon size={13} className="shrink-0" />
                    <span className="truncate">{p.label}</span>
                  </button>
                );
              }

              return (
                <a
                  key={p.id}
                  href={p.getUrl(resolvedUrl, shareText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium bg-background/50 border border-border/40 text-foreground transition-colors ${p.color}`}
                >
                  <Icon size={13} className="shrink-0" />
                  <span className="truncate">{p.label}</span>
                  <ExternalLink size={10} className="ml-auto opacity-40 shrink-0" />
                </a>
              );
            })}

            {hasNativeShare && (
              <button
                type="button"
                role="menuitem"
                onClick={handleNativeShare}
                className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium bg-primary/12 border border-primary/25 text-primary hover:bg-primary/20 transition-colors"
              >
                <Share2 size={13} className="shrink-0" />
                <span className="truncate">More apps</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => copyToClipboard(resolvedUrl, "Link copied!")}
            className="mt-2.5 w-full flex items-center justify-center gap-1.5 rounded-xl bg-primary text-primary-foreground py-2 text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-[opacity,transform]"
          >
            {copiedMsg ? <Check size={13} /> : <Copy size={13} />}
            <span>{copiedMsg || "Copy Link"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
