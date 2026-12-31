"use client";
import React from "react";
import Image from "next/image";
import useGenreStore from "@/components/zustand";
import { DEFAULT_SITE_CONFIG } from "@/lib/config-schema";

const DEFAULT_PROVIDERS = (
  DEFAULT_SITE_CONFIG?.homepage?.discovery?.services?.items || []
)
  .filter((item) => item && item.visible !== false && item.providerId)
  .map((item) => ({
    id: Number(item.providerId) || item.providerId,
    name: item.name,
    logo: item.imageUrl || "",
  }));

const ProviderFilter = ({ providers = null }) => {
  const { activeProviders, toggleProvider, clearProviders } = useGenreStore();
  const list =
    Array.isArray(providers) && providers.length > 0
      ? providers
          .filter((item) => item && item.visible !== false && (item.providerId || item.id))
          .map((item) => ({
            id: Number(item.providerId || item.id) || item.providerId || item.id,
            name: item.name,
            logo: item.imageUrl || item.logo || "",
          }))
      : DEFAULT_PROVIDERS;

  return (
    <div className="mb-10 w-full overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground">
          Streaming Services
        </h4>
        {activeProviders?.length > 0 && (
          <button
            type="button"
            onClick={clearProviders}
            className="text-[10px] font-bold text-primary hover:underline"
          >
            Reset Filters
          </button>
        )}
      </div>
      <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none">
        {list.map((provider) => {
          const isActive = activeProviders?.includes(provider.id);
          return (
            <button
              type="button"
              key={provider.id}
              onClick={() => toggleProvider(provider.id)}
              className={`relative flex-shrink-0 inline-flex items-center gap-2 px-3.5 h-10 rounded-full border text-xs font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-out active:scale-95 ${
                isActive
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-accent"
              }`}
            >
              {provider.logo && (
                <span className="relative w-5 h-5 rounded-full overflow-hidden shrink-0">
                  <Image
                    src={provider.logo}
                    alt={provider.name}
                    fill
                    sizes="20px"
                    className="object-cover"
                  />
                </span>
              )}
              <span>{provider.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ProviderFilter;
