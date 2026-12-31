"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Lightweight, GPU-friendly animated Heart icon.
 * Uses layered SVG paths + CSS transform/clip-path transitions (no SVG filters,
 * no continuous GPU loops) to create a subtle liquid-fill + restrained pop.
 */
export function LiquidHeart({
  active = false,
  size = 16,
  strokeWidth = 2,
  className,
}) {
  const [animating, setAnimating] = useState(false);
  const prevActiveRef = useRef(active);

  useEffect(() => {
    if (prevActiveRef.current !== active) {
      prevActiveRef.current = active;
      if (active) {
        setAnimating(true);
        const id = setTimeout(() => setAnimating(false), 340);
        return () => clearTimeout(id);
      }
    }
  }, [active]);

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn(
        "relative inline-flex items-center justify-center shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        animating && "liquid-heart-pop",
        className,
      )}
    >
      {/* Outline base */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="block"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>

      {/* Liquid fill layer rising from bottom via clip-path + opacity */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{
          clipPath: active ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)",
        }}
        className={cn(
          "pointer-events-none absolute inset-0 transition-[clip-path,opacity] duration-[300ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
          active ? "opacity-100" : "opacity-0",
        )}
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    </span>
  );
}
