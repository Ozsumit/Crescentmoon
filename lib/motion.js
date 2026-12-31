/**
 * Lightweight, GPU-first motion tokens and geometry helpers.
 * Matches CrescentMoon's performance-first microinteraction guidelines.
 */

export const MOTION_DURATIONS = {
  buttonPress: 130,
  iconTransition: 180,
  dropdown: 180,
  modal: 220,
  searchExpand: 240,
  tabGlide: 250,
  liquidHeart: 320,
  holdConfirm: 900,
};

export const MOTION_EASINGS = {
  outExpo: "cubic-bezier(0.16, 1, 0.3, 1)",
  outQuart: "cubic-bezier(0.25, 1, 0.5, 1)",
  springSubtle: "cubic-bezier(0.22, 1, 0.36, 1)",
};

export function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Computes viewport-safe position and dynamic transform-origin for a menu/popover
 * relative to its trigger element so it never overflows the viewport.
 */
export function computeOriginMenuPosition(
  triggerRect,
  menuSize,
  { gap = 8, padding = 12 } = {},
) {
  if (!triggerRect || typeof window === "undefined") {
    return {
      top: 0,
      left: 0,
      transformOrigin: "top center",
      placement: "bottom",
    };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = menuSize?.width || 220;
  const height = menuSize?.height || 240;

  const spaceBelow = vh - triggerRect.bottom - padding;
  const spaceAbove = triggerRect.top - padding;
  const openUpward = spaceBelow < height && spaceAbove > spaceBelow;

  const rawTop = openUpward
    ? triggerRect.top - height - gap
    : triggerRect.bottom + gap;
  const top = Math.max(padding, Math.min(rawTop, vh - height - padding));

  // Align left edge with trigger, then clamp within viewport
  const triggerCenterX = triggerRect.left + triggerRect.width / 2;
  const rawLeft = triggerRect.left;
  const left = Math.max(padding, Math.min(rawLeft, vw - width - padding));

  const originX = Math.max(
    12,
    Math.min(width - 12, triggerCenterX - left),
  );
  const originY = openUpward ? "100%" : "0%";

  return {
    top,
    left,
    transformOrigin: `${Math.round(originX)}px ${originY}`,
    placement: openUpward ? "top" : "bottom",
  };
}
