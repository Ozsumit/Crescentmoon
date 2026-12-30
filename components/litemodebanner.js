"use client";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";

export default function LiteModeBanner() {
  const [isVisible, setIsVisible] = useState(false);
  const pathname = usePathname();
  const [liteUrl, setLiteUrl] = useState("https://cmoonlite.sumit.info.np");

  useEffect(() => {
    // Dynamically capture the pathname and query parameters on the client
    const currentPath = window.location.pathname + window.location.search;
    setLiteUrl(`https://cmoonlite.sumit.info.np${currentPath}`);
  }, [pathname]);

  useEffect(() => {
    // Check if the user has previously dismissed the banner
    const isDismissed = localStorage.getItem("lite-banner-dismissed");
    if (!isDismissed) {
      setIsVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem("lite-banner-dismissed", "true");
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="bg-primary/10 border-primary/20 sticky top-0 left-0 right-0 z-[101] border-b transition-all duration-300 text-primary text-xs md:text-sm py-1.5 sm:py-2 pl-4 pr-1 sm:pr-4 flex justify-between items-center gap-2 backdrop-blur-md">
      <div className="w-full text-center">
        <span className="opacity-80">Page lagging too much? </span>
        <a
          href={liteUrl}
          className="underline font-bold hover:opacity-80 transition-colors ml-1"
        >
          Switch to Lite Mode
        </a>
      </div>
      <button
        onClick={handleDismiss}
        className="flex items-center justify-center w-11 h-11 sm:inline-flex sm:w-auto sm:h-auto sm:px-1 shrink-0 text-primary hover:opacity-70 focus:outline-none font-bold"
        aria-label="Dismiss banner"
      >
        ✕
      </button>
    </div>
  );
}
