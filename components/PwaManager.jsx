"use client";

import React, { useEffect, useState } from "react";
import { WifiOff, Wifi } from "lucide-react";

export default function PwaManager() {
  const [status, setStatus] = useState(null); // null | "offline" | "online"

  // Register Service Worker in production
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }

    const onLoad = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {
          /* ignore registration errors in unsupported environments */
        });
    };

    if (document.readyState === "complete") {
      onLoad();
    } else {
      window.addEventListener("load", onLoad, { once: true });
      return () => window.removeEventListener("load", onLoad);
    }
  }, []);

  // Track connectivity changes subtly
  useEffect(() => {
    if (typeof window === "undefined") return;
    let timer;

    const handleOffline = () => {
      clearTimeout(timer);
      setStatus("offline");
    };

    const handleOnline = () => {
      setStatus("online");
      timer = setTimeout(() => setStatus(null), 2600);
    };

    if (navigator.onLine === false) {
      setStatus("offline");
    }

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  if (!status) return null;

  const isOffline = status === "offline";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-[calc(var(--announcement-height,0px)+4.5rem)] left-1/2 -translate-x-1/2 z-[115] pointer-events-none inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-md shadow-lg transition-[opacity,transform] duration-200 motion-reduce:transition-none animate-in fade-in slide-in-from-top-2 ${
        isOffline
          ? "bg-card/95 border-amber-500/40 text-amber-300"
          : "bg-card/95 border-emerald-500/40 text-emerald-300"
      }`}
    >
      {isOffline ? <WifiOff size={13} /> : <Wifi size={13} />}
      <span>{isOffline ? "You're offline" : "Back online"}</span>
    </div>
  );
}
