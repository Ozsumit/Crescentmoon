"use client";
import { useState, useEffect, createContext, useContext } from "react";
import { motion, MotionConfig } from "framer-motion";
import useSettingsStore from "@/components/settings-store";
import { SITE_THEMES } from "@/lib/themes";
import { RADIUS_PRESETS } from "@/lib/cms-constants";

const CardStyleContext = createContext("overlay");
export const useCardStyle = () => useContext(CardStyleContext);

export default function ThemeWrapper({ children, defaultSiteConfig = null }) {
  const {
    accentColor,
    customCursor: showCustomCursor,
    siteTheme,
    customTheme,
    borderRadiusPreset,
    cardStyle: userCardStyle,
    gridDensity: userGridDensity,
    homepageLayout,
    fontScale,
    reducedMotion,
    cachedSiteConfig,
  } = useSettingsStore();
  const [isHovering, setIsHovering] = useState(false);

  const activeLayout =
    homepageLayout ||
    cachedSiteConfig?.homepage?.defaultLayout ||
    defaultSiteConfig?.homepage?.defaultLayout ||
    "default";
  const adminCardStyle =
    cachedSiteConfig?.homepage?.cardStyle ||
    defaultSiteConfig?.homepage?.cardStyle ||
    "overlay";
  // When user chooses editorial layout and hasn't explicitly picked a card style, default to editorial card
  const resolvedCardStyle =
    userCardStyle ||
    (activeLayout === "editorial" && adminCardStyle === "overlay"
      ? "editorial"
      : adminCardStyle);
  const resolvedGridDensity =
    userGridDensity ||
    cachedSiteConfig?.homepage?.gridDensity ||
    defaultSiteConfig?.homepage?.gridDensity ||
    "comfortable";
  const effectiveRadiusKey =
    borderRadiusPreset || defaultSiteConfig?.visual?.borderRadius;
  const radiusPreset =
    RADIUS_PRESETS[effectiveRadiusKey] || RADIUS_PRESETS.default;
  const rootFontSize =
    fontScale === "small" ? "15px" : fontScale === "large" ? "17px" : "16px";

  const currentTheme =
    siteTheme === "custom"
      ? {
          name: "Custom",
          type: "dark",
          colors: {
            ...customTheme,
            primaryForeground: "0 0% 100%",
            secondary: customTheme.card,
            secondaryForeground: customTheme.foreground,
            muted: customTheme.card,
            mutedForeground: customTheme.foreground,
            accentForeground: customTheme.foreground,
            destructive: "0 84% 60%",
            destructiveForeground: "0 0% 100%",
            popover: customTheme.background,
            popoverForeground: customTheme.foreground,
            input: customTheme.border,
            ring: customTheme.primary,
          },
        }
      : SITE_THEMES[siteTheme] || SITE_THEMES.midnight;

  // Track hover states for interactive targets
  useEffect(() => {
    if (!showCustomCursor) return;

    const handleMouseOver = (e) => {
      const target = e.target;
      if (
        target.closest(
          "a, button, .interactive-card, select, input, textarea, [role='button'], [type='submit']",
        )
      ) {
        setIsHovering(true);
      } else {
        setIsHovering(false);
      }
    };

    window.addEventListener("mouseover", handleMouseOver);
    return () => window.removeEventListener("mouseover", handleMouseOver);
  }, [showCustomCursor]);

  // Clean fallback mapping for colors inside raw SVG strings
  const primaryColor = `hsl(${currentTheme.colors.primary})`;
  const bgContrast = `hsl(${currentTheme.colors.background})`;
  const accentColorValue = accentColor || `hsl(${currentTheme.colors.accent})`;

  // 1. Redesigned Crescent-inspired precision SVG cursors (same 16x16 hardware-level hotspot)
  const rawNormalSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="10.5" stroke="${bgContrast}" stroke-opacity="0.45" stroke-width="2.5"/>
      <circle cx="16" cy="16" r="10.5" stroke="${primaryColor}" stroke-opacity="0.7" stroke-width="1.2"/>
      <path d="M16 6.5A9.5 9.5 0 0 1 25.5 16" stroke="${accentColorValue}" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="16" cy="16" r="2.8" fill="${primaryColor}" stroke="${bgContrast}" stroke-width="1"/>
    </svg>
  `.trim();

  const rawHoverSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="13" fill="${primaryColor}" fill-opacity="0.14"/>
      <circle cx="16" cy="16" r="13" stroke="${bgContrast}" stroke-opacity="0.5" stroke-width="2.4"/>
      <circle cx="16" cy="16" r="13" stroke="${primaryColor}" stroke-width="1.4"/>
      <path d="M16 2v4M16 26v4M2 16h4M26 16h4" stroke="${primaryColor}" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="16" cy="16" r="3.4" fill="${primaryColor}" stroke="${bgContrast}" stroke-width="1.2"/>
    </svg>
  `.trim();

  // 2. Strict URL Encoding to prevent browser parsing rejections
  const normalCursorDataUri = `data:image/svg+xml,${encodeURIComponent(rawNormalSvg)}`;
  const hoverCursorDataUri = `data:image/svg+xml,${encodeURIComponent(rawHoverSvg)}`;

  return (
    <div
      data-card-style={resolvedCardStyle}
      data-grid-density={resolvedGridDensity}
      className={`relative flow-root min-h-screen transition-colors duration-700 ${currentTheme.type === "dark" ? "dark" : ""}`}
      style={{
        "--accent-color": accentColor,
        background: `hsl(${currentTheme.colors.background})`,
        color: `hsl(${currentTheme.colors.foreground})`,
      }}
    >
      <style jsx global>{`
        html {
          font-size: ${rootFontSize};
        }
        ${reducedMotion
          ? `
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
            scroll-behavior: auto !important;
          }
        `
          : ""}
        :root {
          --background: ${currentTheme.colors.background};
          --foreground: ${currentTheme.colors.foreground};
          --card: ${currentTheme.colors.card};
          --card-foreground: ${currentTheme.colors.cardForeground};
          --popover: ${currentTheme.colors.popover};
          --popover-foreground: ${currentTheme.colors.popoverForeground};
          --primary: ${currentTheme.colors.primary};
          --primary-foreground: ${currentTheme.colors.primaryForeground};
          --secondary: ${currentTheme.colors.secondary};
          --secondary-foreground: ${currentTheme.colors.secondaryForeground};
          --muted: ${currentTheme.colors.muted};
          --muted-foreground: ${currentTheme.colors.mutedForeground};
          --accent: ${currentTheme.colors.accent};
          --accent-foreground: ${currentTheme.colors.accentForeground};
          --destructive: ${currentTheme.colors.destructive};
          --destructive-foreground: ${currentTheme.colors
            .destructiveForeground};
          --border: ${currentTheme.colors.border};
          --input: ${currentTheme.colors.input};
          --ring: ${currentTheme.colors.ring};
          --accent-custom: ${accentColor};
          --radius: ${radiusPreset.value};
        }

        /* 3. HARDWARE-LEVEL CURSOR REPLACEMENT OVERRIDES */
        ${showCustomCursor
          ? `
          @media (min-width: 768px) {
            /* Force replacement on the root document level down to all children */
            html, body, #__next, main, div, p, span, section, h1, h2, h3, h4, h5, h6 {
              cursor: url("${normalCursorDataUri}") 16 16, auto !important;
            }
            
            /* Handle Interactive states comprehensively */
            a, button, select, input, textarea, [role='button'], .interactive-card,
            a *, button *, select *, input *, textarea *, [role='button'] *, .interactive-card * {
              cursor: url("${hoverCursorDataUri}") 16 16, pointer !important;
            }
          }
        `
          : ""}

        body {
          background-color: hsl(${currentTheme.colors.background}) !important;
          color: hsl(${currentTheme.colors.foreground}) !important;
          transition:
            background-color 0.5s ease,
            color 0.5s ease;
        }

        .text-indigo-400,
        .text-indigo-500,
        .text-indigo-600 {
          color: var(--accent-custom) !important;
        }
        .bg-indigo-400,
        .bg-indigo-500,
        .bg-indigo-600 {
          background-color: var(--accent-custom) !important;
        }
        .border-indigo-400,
        .border-indigo-500,
        .border-indigo-600 {
          border-color: var(--accent-custom) !important;
        }
        .ring-indigo-500 {
          --tw-ring-color: var(--accent-custom) !important;
        }

        .shadow-indigo-600\/20 {
          --tw-shadow-color: color-mix(
            in srgb,
            var(--accent-custom),
            transparent 80%
          ) !important;
        }

        .bg-card {
          background-color: hsl(var(--card)) !important;
        }
        .text-card-foreground {
          color: hsl(var(--card-foreground)) !important;
        }
        .border-theme {
          border-color: hsl(var(--border)) !important;
        }

        body,
        .bg-card,
        .text-card-foreground,
        .border-theme,
        .text-foreground,
        .bg-background {
          transition:
            background-color 0.3s ease,
            border-color 0.3s ease,
            color 0.3s ease,
            box-shadow 0.3s ease;
        }
      `}</style>

      <CardStyleContext.Provider value={resolvedCardStyle}>
        <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
          {children}
        </MotionConfig>
      </CardStyleContext.Provider>
    </div>
  );
}

export function PageContainer({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className="container mx-auto px-4 sm:px-6 py-20 sm:py-24 relative z-10"
    >
      {children}
    </motion.div>
  );
}
