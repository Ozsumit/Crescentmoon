"use client";

import React, { useState, useRef } from "react";
import {
  Download,
  Star,
  Heart,
  Grid,
  List,
  Film,
  Tv,
  Sparkles,
  LayoutGrid,
  AlignJustify,
  Archive,
} from "lucide-react";
import html2canvas from "html2canvas";
import { motion, AnimatePresence } from "framer-motion";
import { useTabGlide, TabGlideIndicator } from "@/components/ui/tab-pill-glide";

// Assuming you have this component, or replace with your own
import FavoriteCard from "./favouritecARD";

const FavoriteDisplay = ({
  filteredFavorites,
  activeTab,
  onTabChange,
  toggleFavorite,
}) => {
  const [viewMode, setViewMode] = useState("grid");
  const [isSaving, setIsSaving] = useState(false);
  const favoriteContainerRef = useRef(null);

  // --- SAVE FUNCTIONALITY ---
  const handleSaveAsPicture = async () => {
    if (favoriteContainerRef.current) {
      setIsSaving(true);
      try {
        const canvas = await html2canvas(favoriteContainerRef.current, {
          scale: 2,
          useCORS: true,
          logging: false,
          backgroundColor: "#0a0a0a", // Matches the bg color
        });

        const link = document.createElement("a");
        link.download = `collection-${
          new Date().toISOString().split("T")[0]
        }.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
      } catch (error) {
        console.error("Error saving image:", error);
      } finally {
        setIsSaving(false);
      }
    }
  };

  // --- TABS CONFIG ---
  const tabs = [
    { id: "all", label: "All Items", icon: Star },
    { id: "movies", label: "Movies", icon: Film },
    { id: "series", label: "Series", icon: Tv },
  ];

  const {
    containerRef: favTabsRef,
    registerTab: registerFavTab,
    indicator: favTabIndicator,
  } = useTabGlide(activeTab, [filteredFavorites.length]);

  return (
    <div className="w-full max-w-[2000px] mx-auto">
      {/* --- SWISS HEADER / CONTROL DECK --- */}
      <div className="bg-card/50 backdrop-blur-xl border border-border rounded-t-3xl overflow-hidden mb-1">
        <div className="flex flex-col lg:flex-row items-stretch border-b border-border">
          {/* 1. TITLE BLOCK */}
          <div className="flex items-center gap-3 sm:gap-4 px-4 sm:px-8 py-4 sm:py-6 border-b lg:border-b-0 lg:border-r border-border bg-foreground/[0.02]">
            <div className="p-3 bg-primary/10 rounded-xl text-primary">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground tracking-tight">
                My Collection
              </h2>
              <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mt-0.5">
                {filteredFavorites.length} ITEMS SAVED
              </p>
            </div>
          </div>

          {/* 2. FILTER TABS (Material Motion) */}
          <div className="flex-1 flex items-center justify-center p-3 sm:p-4 lg:p-0 min-w-0">
            <div
              ref={favTabsRef}
              className="flex max-w-full overflow-x-auto scrollbar-none bg-background/50 p-1.5 rounded-full border border-border relative"
            >
              <TabGlideIndicator
                indicator={favTabIndicator}
                variant="pill"
                className="inset-y-1.5 bg-muted border border-border shadow-sm"
              />
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={registerFavTab(tab.id)}
                    onClick={() => onTabChange(tab.id)}
                    className={`relative min-h-[44px] sm:min-h-0 px-3 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors z-10 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap press-feedback ${
                      isActive
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <tab.icon size={14} className="relative z-10" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. ACTIONS (View Toggle & Export) */}
          <div className="flex items-center justify-end divide-x divide-border border-t lg:border-t-0 lg:border-l border-border">
            {/* View Switcher */}
            <div className="flex items-center gap-1 px-3 sm:px-6 py-2 sm:py-4">
              <span className="hidden sm:block text-[10px] font-mono text-muted-foreground uppercase tracking-widest mr-3">
                View_Mode
              </span>
              <div className="flex bg-background rounded-lg p-1 border border-border">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`flex items-center justify-center w-11 h-11 sm:w-auto sm:h-auto sm:p-2 rounded-md transition-all ${
                    viewMode === "grid"
                      ? "bg-foreground/10 text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  aria-label="Grid View"
                >
                  <LayoutGrid size={16} />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`flex items-center justify-center w-11 h-11 sm:w-auto sm:h-auto sm:p-2 rounded-md transition-all ${
                    viewMode === "list"
                      ? "bg-foreground/10 text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  aria-label="List View"
                >
                  <AlignJustify size={16} />
                </button>
              </div>
            </div>

            {/* Export Button */}
            <button
              onClick={handleSaveAsPicture}
              disabled={isSaving || filteredFavorites.length === 0}
              className="hidden sm:flex items-center justify-center gap-3 px-8 py-4 h-full text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              {isSaving ? (
                <div className="animate-spin w-4 h-4 border-2 border-border border-t-primary rounded-full" />
              ) : (
                <Download
                  size={18}
                  className="group-hover:-translate-y-0.5 transition-transform"
                />
              )}
              <span className="text-xs font-bold uppercase tracking-widest">
                {isSaving ? "Saving..." : "Export"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* --- CONTENT CONTAINER --- */}
      <div
        ref={favoriteContainerRef}
        className="bg-background min-h-[500px] border border-border rounded-b-3xl p-3 sm:p-6 md:p-8 relative"
      >
        {/* Decorative Grid Lines (Swiss Style) */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] pointer-events-none" />
        <div className="absolute top-0 left-8 bottom-0 w-px bg-border hidden md:block" />
        <div className="absolute top-0 right-8 bottom-0 w-px bg-border hidden md:block" />

        <AnimatePresence mode="wait">
          {filteredFavorites.length > 0 ? (
            <motion.div
              key={`${activeTab}-${viewMode}`} // Force re-render animation on change
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className={
                viewMode === "grid"
                  ? "grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-6"
                  : "flex flex-col space-y-4 max-w-4xl mx-auto"
              }
            >
              {filteredFavorites.map((favorite, index) => (
                <motion.div
                  key={favorite.id}
                  layout // Magic Motion for reordering
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <FavoriteCard
                    favoriteItem={favorite}
                    viewMode={viewMode}
                    toggleFavorite={() => toggleFavorite(favorite)}
                  />
                </motion.div>
              ))}
            </motion.div>
          ) : (
            // --- EMPTY STATE (Swiss Technical) ---
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="min-h-[320px] sm:h-[400px] flex flex-col items-center justify-center text-center relative z-10 px-4"
            >
              <div className="w-24 h-24 bg-muted rounded-3xl border border-border flex items-center justify-center mb-6 relative group">
                <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                <Archive
                  className="text-muted-foreground group-hover:text-primary transition-colors"
                  size={40}
                  strokeWidth={1.5}
                />
              </div>

              <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-2 tracking-tight">
                Collection Empty
              </h3>
              <p className="text-muted-foreground max-w-sm mx-auto mb-8">
                You haven't saved any{" "}
                {activeTab === "all" ? "items" : activeTab} to your collection
                yet.
              </p>

              <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground uppercase tracking-widest border border-border px-3 py-1.5 rounded bg-muted">
                <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                System_Status: Awaiting_Input
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default FavoriteDisplay;
