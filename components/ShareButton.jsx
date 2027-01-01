"use client";

import React, { useState, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import { Share2 } from "lucide-react";

const ShareMenuPanel = dynamic(() => import("@/components/ShareMenuPanel"), {
  ssr: false,
});

export default function ShareButton({
  title = "Check this out on Cmoon",
  text = "",
  url = "",
  label = "",
  variant = "glass", // "glass" | "icon" | "outline"
  className = "",
  align = "left", // "left" | "right" | "center"
  direction = "down", // "down" | "up"
}) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);

  const handleClose = useCallback(() => setOpen(false), []);

  const showLabel = Boolean(label) && variant !== "icon";

  const triggerClasses =
    variant === "icon"
      ? "inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] rounded-full bg-card/80 border border-border/60 text-foreground hover:bg-accent transition-[background-color,transform] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
      : variant === "outline"
        ? `inline-flex items-center justify-center gap-2 rounded-xl bg-muted/70 border border-border/60 text-foreground hover:bg-accent text-sm font-medium transition-[background-color,transform] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0 ${
            showLabel
              ? "min-h-[44px] sm:min-h-[48px] px-4 w-full"
              : "min-h-[44px] min-w-[44px] sm:h-12 sm:w-12"
          }`
        : `inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md transition-[background-color,transform] font-medium text-sm shadow-lg shadow-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 active:scale-[0.97] shrink-0 ${
            showLabel
              ? "min-h-[44px] sm:min-h-[48px] px-4 sm:px-5"
              : "min-h-[44px] min-w-[44px] sm:h-12 sm:w-12"
          }`;

  return (
    <div className={`relative inline-flex ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={label || "Share"}
        className={triggerClasses}
      >
        <Share2 size={18} className="shrink-0" />
        {showLabel && <span className="whitespace-nowrap">{label}</span>}
      </button>

      {open && (
        <ShareMenuPanel
          buttonRef={buttonRef}
          title={title}
          text={text}
          url={url}
          align={align}
          direction={direction}
          onClose={handleClose}
        />
      )}
    </div>
  );
}
