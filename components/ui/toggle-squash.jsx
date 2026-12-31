"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Accessible switch with subtle CSS squash-and-stretch feedback on press/toggle.
 * Zero continuous JS loops; uses GPU-friendly transforms.
 */
export function SquashSwitch({
  checked = false,
  onCheckedChange,
  disabled = false,
  ariaLabel,
  className,
  ...props
}) {
  const [isPressed, setIsPressed] = useState(false);

  const handleToggle = () => {
    if (disabled) return;
    onCheckedChange?.(!checked);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        handleToggle();
      }}
      onPointerDown={() => !disabled && setIsPressed(true)}
      onPointerUp={() => setIsPressed(false)}
      onPointerLeave={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          setIsPressed(true);
          handleToggle();
        }
      }}
      onKeyUp={() => setIsPressed(false)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-[background-color,transform] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-primary" : "bg-muted",
        isPressed ? "scale-x-[1.06] scale-y-[0.92]" : "scale-100",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none block h-4 rounded-full bg-background shadow-md transition-[transform,width] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
          isPressed ? "w-5" : "w-4",
          checked
            ? isPressed
              ? "translate-x-[18px]"
              : "translate-x-[22px]"
            : "translate-x-[2px]",
        )}
      />
    </button>
  );
}
