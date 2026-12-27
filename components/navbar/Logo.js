"use client";

import Link from "next/link";
import Image from "next/image";
import useSettingsStore from "@/components/settings-store";
import { SITE_THEMES } from "@/lib/themes";

const Logo = () => {
  const { siteTheme } = useSettingsStore();
  const currentTheme = SITE_THEMES[siteTheme] || SITE_THEMES.midnight;

  return (
    <Link
      href="/"
      className="group flex items-center gap-2 select-none"
      aria-label="Crescent Moon Home"
    >
      {/* Logo Icon */}
      <div className="relative flex items-center justify-center w-12 h-12 sm:w-8 sm:h-8 md:w-10 md:h-10 rounded-full bg-transparent text-foreground transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
        {" "}
        <Image
          src={currentTheme.type === "light" ? "/logo-dark.svg" : "/logo.svg"}
          alt="Crescent Moon"
          width={70}
          height={70}
          priority
          className="w-full h-full object-contain"
        />
        <div className="absolute inset-0 rounded-full bg-primary blur-lg opacity-20 group-hover:opacity-30 transition-opacity pointer-events-none" />
      </div>

      {/* Hidden on Mobile */}
      <div className="hidden sm:flex flex-col justify-center leading-none font-display">
        <span className="text-lg md:text-2xl font-bold tracking-tighter text-foreground uppercase group-hover:tracking-normal transition-all duration-500">
          Crescent
        </span>

        <span className="text-[10px] md:text-xs font-light tracking-[0.2em] text-muted-foreground uppercase group-hover:text-foreground transition-colors duration-300">
          Moon
        </span>
      </div>
    </Link>
  );
};

export default Logo;
