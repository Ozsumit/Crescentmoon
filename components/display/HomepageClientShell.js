"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import useSettingsStore from "@/components/settings-store";

const EditorialHome = dynamic(() => import("./EditorialHome"));

export default function HomepageClientShell({
  defaultLayout = "default",
  allowLayoutSwitch = true,
  defaultBrowseMode = "pagination",
  allowBrowseModeSwitch = true,
  editorialProps,
  defaultBeforeTrending = null,
  defaultTrendingSection = null,
  defaultAfterTrending = null,
}) {
  const { homepageLayout, homepageBrowseMode } = useSettingsStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const rawLayout =
    mounted && allowLayoutSwitch && homepageLayout
      ? homepageLayout
      : defaultLayout;

  const isEditorial = rawLayout === "editorial" || rawLayout === "netflix";

  const resolvedBrowseMode =
    mounted && allowBrowseModeSwitch && homepageBrowseMode
      ? homepageBrowseMode
      : defaultBrowseMode;
  const isInfinite = resolvedBrowseMode === "infinite";

  if (isEditorial) {
    return <EditorialHome {...editorialProps} />;
  }

  // When infinite scroll is active, move the trending/discover section last
  // so the user can scroll infinitely without hitting static sections below it.
  if (isInfinite) {
    return (
      <>
        {defaultBeforeTrending}
        {defaultAfterTrending}
        {defaultTrendingSection}
      </>
    );
  }

  return (
    <>
      {defaultBeforeTrending}
      {defaultTrendingSection}
      {defaultAfterTrending}
    </>
  );
}
