"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { computeOriginMenuPosition } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Hook that computes viewport-clamped coordinates and dynamic transform-origin
 * from a trigger element so custom menus/popovers animate from their trigger.
 */
export function useOriginMenu(isOpen) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const [style, setStyle] = useState({
    top: 0,
    left: 0,
    transformOrigin: "top center",
    placement: "bottom",
  });

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger) return;

    const triggerRect = trigger.getBoundingClientRect();
    const menuRect = menu ? menu.getBoundingClientRect() : null;
    const pos = computeOriginMenuPosition(triggerRect, {
      width: menuRect?.width || 220,
      height: menuRect?.height || 240,
    });
    setStyle(pos);
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen, updatePosition]);

  return { triggerRef, menuRef, style };
}

/**
 * Origin-aware floating panel that animates from its trigger position
 * with subtle scale + opacity and never overflows the viewport.
 */
export function OriginMenuPanel({
  isOpen,
  menuRef,
  positionStyle,
  className,
  children,
  ...props
}) {
  if (!isOpen) return null;

  return (
    <div
      ref={menuRef}
      style={{
        position: "fixed",
        top: positionStyle?.top ?? 0,
        left: positionStyle?.left ?? 0,
        transformOrigin: positionStyle?.transformOrigin ?? "top center",
      }}
      className={cn(
        "z-[120] rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl animate-in fade-in-0 zoom-in-95 duration-[180ms] ease-out-expo",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
