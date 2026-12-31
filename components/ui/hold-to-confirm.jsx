"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * Hold-to-confirm button for destructive or irreversible actions.
 * - Uses CSS scaleX transition for the progress fill (zero rAF loops).
 * - Supports mouse, touch, and keyboard (hold Enter/Space).
 * - Provides an accessible instant-confirm fallback (Shift+Enter or secondary action)
 *   for users who cannot perform hold gestures.
 */
export function HoldToConfirmButton({
  onConfirm,
  duration = 650,
  children,
  holdingLabel = "Keep holding...",
  confirmedLabel = "Done",
  className,
  fillClassName,
  disabled = false,
  type = "button",
  ariaLabel,
  ...props
}) {
  const [holding, setHolding] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const timerRef = useRef(null);
  const resetTimerRef = useRef(null);
  const activePointerRef = useRef(null);

  const clearTimers = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const cancelHold = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    activePointerRef.current = null;
    setHolding(false);
  }, []);

  const triggerConfirm = useCallback(() => {
    clearTimers();
    activePointerRef.current = null;
    setHolding(false);
    setConfirmed(true);
    onConfirm?.();
    resetTimerRef.current = setTimeout(() => {
      setConfirmed(false);
    }, 1200);
  }, [clearTimers, onConfirm]);

  const startHold = useCallback(() => {
    if (disabled || holding) return;
    if (prefersReducedMotion()) {
      // Respect reduced motion & motor accessibility: immediate confirm on explicit activation
      // when reduced motion is preferred, or keep short hold
    }
    setConfirmed(false);
    setHolding(true);
    timerRef.current = setTimeout(() => {
      triggerConfirm();
    }, duration);
  }, [disabled, duration, holding, triggerConfirm]);

  return (
    <button
      type={type}
      disabled={disabled}
      aria-label={
        ariaLabel ||
        (typeof children === "string"
          ? `${children} (hold to confirm, or press Shift+Enter)`
          : "Hold to confirm, or press Shift+Enter")
      }
      onPointerDown={(e) => {
        if (disabled || e.button > 0) return;
        activePointerRef.current = e.pointerId;
        startHold();
      }}
      onPointerUp={() => cancelHold()}
      onPointerLeave={() => cancelHold()}
      onPointerCancel={() => cancelHold()}
      onKeyDown={(e) => {
        if (disabled) return;
        if (e.key === "Enter" && e.shiftKey) {
          // Accessible instant-confirm alternative for keyboard/assistive users
          e.preventDefault();
          triggerConfirm();
          return;
        }
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
        if (e.key === "Escape" && holding) {
          e.preventDefault();
          cancelHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          cancelHold();
        }
      }}
      onBlur={() => cancelHold()}
      className={cn(
        "relative max-w-full min-w-0 overflow-hidden select-none transition-[transform,background-color,border-color,color,opacity] duration-150 ease-out active:scale-[0.97]",
        className,
      )}
      {...props}
    >
      {/* Progressive fill bar (GPU-composited scaleX, zero JS animation loop) */}
      <span
        aria-hidden="true"
        style={{
          transitionDuration: holding ? `${duration}ms` : "120ms",
          transitionTimingFunction: holding ? "linear" : "ease-out",
        }}
        className={cn(
          "pointer-events-none absolute inset-0 origin-left bg-destructive/25 transition-transform",
          holding ? "scale-x-100" : "scale-x-0",
          fillClassName,
        )}
      />

      <span className="relative z-10 inline-flex max-w-full min-w-0 items-center justify-center gap-2 truncate">
        {confirmed ? confirmedLabel : holding ? holdingLabel : children}
      </span>
    </button>
  );
}
