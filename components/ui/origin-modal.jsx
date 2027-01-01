"use client";

import React, { useEffect, useState, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { getModalOriginDelta, prefersReducedMotion } from "@/lib/motion";
import { lockBodyScroll, unlockBodyScroll } from "@/lib/body-scroll-lock";
import { cn } from "@/lib/utils";

/**
 * Reusable origin-aware modal wrapper.
 * - Emerges from the triggering element's bounding box (dx, dy, scale)
 * - Reverses back toward the trigger on close
 * - Recomputes delta on resize/scroll so origin stays accurate
 * - Handles Escape, backdrop click, and reference-counted scroll locking
 */
export function OriginModal({
  isOpen,
  onClose,
  origin = null,
  scrollLockId = "origin-modal",
  ariaLabel,
  ariaLabelledBy,
  backdropClassName,
  contentClassName,
  zIndexClass = "z-[150]",
  children,
}) {
  const syncDelta = useMemo(
    () => (isOpen ? getModalOriginDelta(origin) : { dx: 0, dy: 0, scale: 0.94 }),
    [isOpen, origin],
  );
  const [delta, setDelta] = useState(syncDelta);

  useEffect(() => {
    if (!isOpen) return;

    const update = () => {
      setDelta(getModalOriginDelta(origin));
    };
    setDelta(syncDelta);

    window.addEventListener("resize", update, { passive: true });
    window.addEventListener("scroll", update, { passive: true, capture: true });
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, { capture: true });
    };
  }, [isOpen, origin, syncDelta]);

  useEffect(() => {
    if (!isOpen) return;
    lockBodyScroll(scrollLockId);

    const prevFocus =
      origin?.el && origin.el.isConnected
        ? origin.el
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      unlockBodyScroll(scrollLockId);
      window.removeEventListener("keydown", handleKeyDown);
      if (prevFocus && prevFocus.isConnected && typeof prevFocus.focus === "function") {
        prevFocus.focus({ preventScroll: true });
      }
    };
  }, [isOpen, onClose, origin, scrollLockId]);

  const reduced = prefersReducedMotion();

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className={cn(
            "fixed inset-0 flex items-center justify-center p-3 sm:p-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
            zIndexClass,
          )}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.01 : 0.18, ease: "easeOut" }}
            onClick={onClose}
            className={cn(
              "absolute inset-0 bg-background/80 backdrop-blur-md",
              backdropClassName,
            )}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            initial={
              reduced
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    x: syncDelta.dx,
                    y: syncDelta.dy,
                    scale: syncDelta.scale,
                  }
            }
            animate={
              reduced
                ? { opacity: 1 }
                : {
                    opacity: 1,
                    x: 0,
                    y: 0,
                    scale: 1,
                  }
            }
            exit={
              reduced
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    x: delta.dx,
                    y: delta.dy,
                    scale: delta.scale,
                  }
            }
            transition={{
              duration: reduced ? 0.01 : 0.26,
              ease: [0.16, 1, 0.3, 1],
            }}
            onClick={(e) => e.stopPropagation()}
            className={cn("relative z-10 w-full", contentClassName)}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
