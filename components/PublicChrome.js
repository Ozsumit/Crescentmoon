"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Header from "@/components/navbar/Header";
import Footer from "@/components/footer/Footer";
import CookieConsent from "@/components/cookies";
import AnnouncementDisplay from "@/components/AnnouncementDisplay";
import ChangelogDialog from "@/components/ChangelogDialog";
import PwaManager from "@/components/PwaManager";
import { Wrench } from "lucide-react";

export default function PublicChrome({
  siteConfig,
  feedbackSlot,
  children,
}) {
  const pathname = usePathname() || "";
  const isAdminRoute =
    pathname.startsWith("/abmin") || pathname.startsWith("/login");

  if (isAdminRoute) {
    return <>{children}</>;
  }

  const maintenanceMode = Boolean(siteConfig?.general?.maintenanceMode);
  const maintenanceMessage =
    siteConfig?.general?.maintenanceMessage ||
    "Crescent Moon is undergoing scheduled maintenance. Please check back shortly.";

  if (maintenanceMode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground px-4">
        <div className="max-w-md w-full rounded-xl border border-border bg-card p-5 sm:p-8 text-center shadow-lg">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-border bg-muted text-primary">
            <Wrench size={20} />
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            {siteConfig?.general?.siteName || "Crescent Moon"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed break-words">
            {maintenanceMessage}
          </p>
        </div>
      </div>
    );
  }

  const announcement = siteConfig?.general?.announcement || {
    enabled: siteConfig?.general?.announcementEnabled,
    text: siteConfig?.general?.announcementText,
    link: siteConfig?.general?.announcementLink,
  };

  return (
    <>
      <AnnouncementDisplay announcement={announcement} />
      <ChangelogDialog changelog={siteConfig?.general?.changelog} />
      <PwaManager />
      <Header siteConfig={siteConfig} />
      <main
        style={{ paddingTop: "var(--announcement-height, 0px)" }}
        className="transition-[padding-top] duration-300 ease-out"
      >
        {children}
      </main>
      <CookieConsent />
      {feedbackSlot}
      <Footer siteConfig={siteConfig} />
    </>
  );
}
