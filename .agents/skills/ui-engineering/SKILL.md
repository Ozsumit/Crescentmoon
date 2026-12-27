---
name: ui-engineering
description: >-
  CrescentMoon UI engineering standards. Use when building, styling, or
  reviewing components, pages, layouts, themes, or animations.
---

# UI Engineering (CrescentMoon)

## Visual Identity & Design Tokens
- Use semantic CSS-variable tokens from `tailwind.config.js` and `app/globals.css` (`bg-background`, `text-foreground`, `bg-card`, `border-border`, `text-primary`, `bg-accent`, `text-muted-foreground`).
- Respect `SITE_THEMES` in `lib/themes.js` (M3 tonal palettes, default `midnight`) applied by `components/themewrappr.jsx`. Avoid hardcoded hex/RGB colors that break user-selected dark/light themes.
- Typography: default body font is `Inter` (`html` in `app/globals.css`); use `.font-display` (`Space Grotesk`) for display headings.
- Borders & surfaces: keep subtle, low-contrast borders (`border-border`) and consistent radii (`rounded-sm`, `rounded-md`, `rounded-lg` mapped to `--radius`).

## Minimalist, Functional UI
- Prefer clean, content-first media interfaces over generic AI dashboard patterns (no gratuitous KPI cards, decorative gradient blobs, fake sparklines, or cluttered multi-widget grids).
- Preserve clear visual hierarchy: primary media/action first, secondary metadata muted, controls revealed cleanly without visual noise.

## Existing Dependencies & Component Reuse
- Reuse primitives in `components/ui/` (Radix UI + Tailwind) and `cn()` from `@/lib/utils` (`clsx` + `tailwind-merge`) with `class-variance-authority`.
- Primary icon library is `lucide-react` (configured in `components.json`).
- State & stores: use `components/settings-store.js` (`zustand`) for persisted UI/theme/player preferences.
- Do **not** install new UI, icon, or animation packages when existing dependencies (`lucide-react`, `@radix-ui/*`, `framer-motion`, `cmdk`, `swiper`, `tailwindcss-animate`) cover the need.

## Motion & Micro-Interactions
- Keep animations subtle and purposeful (state transitions, modal/drawer entry, focus feedback).
- The app wraps children in `<MotionConfig reducedMotion="user">` (`components/themewrappr.jsx`) and defines reduced-motion rules in `app/globals.css`; avoid JS-driven infinite loops or layout-thrashing animations.

## Responsive & Accessibility Checklist
- Verify mobile-first responsiveness (`sm:`, `md:`, `lg:`) and touch target sizing; avoid horizontal overflow.
- Use semantic HTML (`button`, `nav`, `main`, `dialog`), keyboard navigation, visible focus rings (`ring-ring`), and `aria-label` on icon-only controls.
- Confirm contrast and legibility across both dark and light themes in `SITE_THEMES`.
