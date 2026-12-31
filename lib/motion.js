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
  holdConfirm: 650,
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
 * Captures a stable origin snapshot (element reference + last known center point)
 * from a DOM element or synthetic/native event.
 */
export function captureTriggerOrigin(targetOrEvent) {
  if (typeof window === "undefined") return null;
  const el =
    targetOrEvent?.currentTarget instanceof Element
      ? targetOrEvent.currentTarget
      : targetOrEvent?.target instanceof Element
        ? targetOrEvent.target
        : targetOrEvent instanceof Element
          ? targetOrEvent
          : document.activeElement instanceof Element
            ? document.activeElement
            : null;

  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return {
    el,
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    width: rect.width,
    height: rect.height,
  };
}

/**
 * Computes translation deltas (dx, dy) and initial scale from a trigger origin
 * to the viewport-centered modal resting position.
 * Re-reads the live element rect if still connected to handle scroll/resize.
 */
export function getModalOriginDelta(origin) {
  if (typeof window === "undefined" || !origin || prefersReducedMotion()) {
    return { dx: 0, dy: 0, scale: 0.96 };
  }

  let cx = origin.x;
  let cy = origin.y;
  let tw = origin.width || 44;

  if (origin.el && origin.el.isConnected) {
    const rect = origin.el.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      cx = rect.left + rect.width / 2;
      cy = rect.top + rect.height / 2;
      tw = rect.width;
    }
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rawDx = cx - vw / 2;
  const rawDy = cy - vh / 2;

  // Clamp travel distance on small viewports so the modal never starts off-screen
  const maxDx = vw * 0.42;
  const maxDy = vh * 0.42;
  const dx = Math.max(-maxDx, Math.min(maxDx, rawDx));
  const dy = Math.max(-maxDy, Math.min(maxDy, rawDy));
  const scale = Math.max(0.28, Math.min(0.65, tw / Math.min(vw * 0.85, 520)));

  return {
    dx: Math.round(dx),
    dy: Math.round(dy),
    scale: Number(scale.toFixed(3)),
  };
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

  const triggerCenterX = triggerRect.left + triggerRect.width / 2;
  const rawLeft = triggerRect.left;
  const left = Math.max(padding, Math.min(rawLeft, vw - width - padding));

  const originX = Math.max(12, Math.min(width - 12, triggerCenterX - left));
  const originY = openUpward ? "100%" : "0%";

  return {
    top,
    left,
    transformOrigin: `${Math.round(originX)}px ${originY}`,
    placement: openUpward ? "top" : "bottom",
  };
}
