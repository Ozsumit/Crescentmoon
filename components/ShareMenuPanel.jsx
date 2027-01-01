"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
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

const DESKTOP_MENU_WIDTH = 288;
const MOBILE_MENU_WIDTH = 264;
const EDGE_GAP = 12;

export default function ShareMenuPanel({
  buttonRef,
  title,
  text,
  url,
  align = "left",
  direction = "down",
  onClose,
}) {
  const menuRef = useRef(null);
  const [copiedMsg, setCopiedMsg] = useState("");
  const [coords, setCoords] = useState({
    top: 0,
    left: EDGE_GAP,
    width: MOBILE_MENU_WIDTH,
    maxHeight: 340,
    origin: "top center",
    ready: false,
  });

  const hasNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const resolvedUrl =
    url && /^https?:\/\//i.test(url)
      ? url
      : typeof window !== "undefined"
        ? url
          ? `${window.location.origin}${url.startsWith("/") ? url : `/${url}`}`
          : window.location.href
        : "";

  const shareText = text || title || "Watch on Cmoon";

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn || typeof window === "undefined") return;

    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < 640;

    const width = isMobile
      ? Math.min(MOBILE_MENU_WIDTH, vw - EDGE_GAP * 2)
      : Math.min(DESKTOP_MENU_WIDTH, vw - EDGE_GAP * 2);

    let left;
    if (align === "right") {
      left = rect.right - width;
    } else if (align === "center") {
      left = rect.left + rect.width / 2 - width / 2;
    } else {
      left = rect.left;
    }
    left = Math.max(EDGE_GAP, Math.min(left, vw - width - EDGE_GAP));

    const gap = 8;
    const menuHeight = menuRef.current?.offsetHeight || 290;
    const spaceBelow = vh - rect.bottom - gap - EDGE_GAP;
    const spaceAbove = rect.top - gap - EDGE_GAP;

    const placeUp =
      direction === "up"
        ? spaceAbove >= Math.min(menuHeight, 220) || spaceAbove > spaceBelow
        : spaceBelow < Math.min(menuHeight, 220) && spaceAbove > spaceBelow;

    const top = placeUp
      ? Math.max(EDGE_GAP, rect.top - menuHeight - gap)
      : Math.max(EDGE_GAP, Math.min(rect.bottom + gap, vh - 140));

    const maxHeight = Math.max(
      160,
      placeUp ? rect.top - gap - EDGE_GAP : vh - top - EDGE_GAP,
    );

    const originX =
      align === "right" ? "right" : align === "center" ? "center" : "left";
    const originY = placeUp ? "bottom" : "top";

    setCoords({
      top,
      left,
      width,
      maxHeight,
      origin: `${originY} ${originX}`,
      ready: true,
    });
  }, [align, direction, buttonRef]);

  useEffect(() => {
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);

    const onOutside = (e) => {
      if (
        buttonRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      onClose();
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        onClose();
        buttonRef.current?.focus();
      }
    };

    window.addEventListener("resize", updatePosition, { passive: true });
    window.addEventListener("scroll", updatePosition, {
      passive: true,
      capture: true,
    });
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [updatePosition, buttonRef, onClose]);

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
    if (!hasNativeShare) return;
    try {
      await navigator.share({
        title,
        text: shareText,
        url: resolvedUrl,
      });
      onClose();
    } catch {
      // User cancelled native share sheet
    }
  };

  const totalGridItems = PLATFORM_LIST.length + (hasNativeShare ? 1 : 0);

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      style={{
        position: "fixed",
        top: `${coords.top}px`,
        left: `${coords.left}px`,
        width: `${coords.width}px`,
        maxHeight: `${coords.maxHeight}px`,
        transformOrigin: coords.origin,
        paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
      }}
      className={`z-[9999] overflow-y-auto overscroll-contain rounded-2xl bg-card/95 backdrop-blur-xl border border-border/70 shadow-[0_18px_48px_-16px_hsl(var(--primary)/0.35)] p-3 text-foreground transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none ${
        coords.ready
          ? "opacity-100 scale-100"
          : "opacity-0 scale-95 pointer-events-none"
      }`}
    >
      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-border/50">
        <span className="font-display text-xs font-bold uppercase tracking-wider text-muted-foreground truncate">
          Share Title
        </span>
        <button
          type="button"
          onClick={() => {
            onClose();
            buttonRef.current?.focus();
          }}
          aria-label="Close share menu"
          className="flex items-center justify-center w-8 h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X size={14} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {PLATFORM_LIST.map((p, index) => {
          const Icon =
            p.id === "whatsapp"
              ? MessageCircle
              : p.id === "telegram"
                ? Send
                : p.copyOnly
                  ? Copy
                  : Globe;

          const isLastOrphan =
            !hasNativeShare &&
            totalGridItems % 2 !== 0 &&
            index === PLATFORM_LIST.length - 1;

          const itemClasses = `flex items-center gap-2 rounded-xl px-2.5 min-h-[40px] text-xs font-medium bg-background/50 border border-border/40 text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${p.color} ${
            isLastOrphan ? "col-span-2 justify-center" : ""
          }`;

          if (p.copyOnly) {
            return (
              <button
                key={p.id}
                type="button"
                role="menuitem"
                onClick={() =>
                  copyToClipboard(`${shareText} — ${resolvedUrl}`, p.hint)
                }
                className={itemClasses}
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
              onClick={onClose}
              className={itemClasses}
            >
              <Icon size={13} className="shrink-0" />
              <span className="truncate">{p.label}</span>
              <ExternalLink
                size={10}
                className={`${isLastOrphan ? "ml-1" : "ml-auto"} opacity-40 shrink-0`}
              />
            </a>
          );
        })}

        {hasNativeShare && (
          <button
            type="button"
            role="menuitem"
            onClick={handleNativeShare}
            className="flex items-center gap-2 rounded-xl px-2.5 min-h-[40px] text-xs font-medium bg-primary/12 border border-primary/25 text-primary hover:bg-primary/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Share2 size={13} className="shrink-0" />
            <span className="truncate">More apps</span>
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => copyToClipboard(resolvedUrl, "Link copied!")}
        className="mt-2.5 w-full flex items-center justify-center gap-1.5 rounded-xl bg-primary text-primary-foreground min-h-[44px] text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-[opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {copiedMsg ? <Check size={14} /> : <Copy size={14} />}
        <span>{copiedMsg || "Copy Link"}</span>
      </button>
    </div>,
    document.body,
  );
}
