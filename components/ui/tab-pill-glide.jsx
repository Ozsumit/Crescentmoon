"use client";

import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Measures the active tab element inside a container and tracks its
 * x-offset and width without causing sibling layout reflows.
 */
export function useTabGlide(activeKey, deps = []) {
  const containerRef = useRef(null);
  const itemRefs = useRef(new Map());
  const [indicator, setIndicator] = useState({
    x: 0,
    width: 0,
    ready: false,
  });

  const registerTab = useCallback((key) => {
    return (el) => {
      if (el) {
        itemRefs.current.set(key, el);
      } else {
        itemRefs.current.delete(key);
      }
    };
  }, []);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const activeEl = itemRefs.current.get(activeKey);
    if (!container || !activeEl) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }

    const nextX = activeEl.offsetLeft;
    const nextWidth = activeEl.offsetWidth;

    setIndicator((prev) => {
      if (
        prev.ready &&
        Math.abs(prev.x - nextX) < 0.5 &&
        Math.abs(prev.width - nextWidth) < 0.5
      ) {
        return prev;
      }
      return { x: nextX, width: nextWidth, ready: true };
    });
  }, [activeKey]);

  useLayoutEffect(() => {
    measure();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      measure();
    });
    observer.observe(container);
    const activeEl = itemRefs.current.get(activeKey);
    if (activeEl) observer.observe(activeEl);

    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, activeKey, ...deps]);

  return { containerRef, registerTab, indicator, measure };
}

/**
 * GPU-accelerated sliding indicator for pill or underline tabs.
 */
export function TabGlideIndicator({
  indicator,
  variant = "pill",
  className,
}) {
  if (!indicator?.ready || indicator.width <= 0) return null;

  return (
    <span
      aria-hidden="true"
      style={{
        width: `${indicator.width}px`,
        transform: `translate3d(${indicator.x}px, 0, 0)`,
      }}
      className={cn(
        "pointer-events-none absolute left-0 transition-[transform,width] duration-[250ms] ease-out-expo",
        variant === "pill" &&
          "inset-y-1 rounded-full bg-primary shadow-sm",
        variant === "underline" &&
          "bottom-0 h-[2px] rounded-full bg-primary",
        className,
      )}
    />
  );
}
