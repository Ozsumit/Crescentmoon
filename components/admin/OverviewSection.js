"use client";

import React from "react";
import {
  Database,
  Globe,
  HardDrive,
  PlayCircle,
  MessageSquare,
  Film,
  LayoutGrid,
  RefreshCw,
  ArrowRight,
  Clock,
  AlertTriangle,
} from "lucide-react";
import {
  SectionCard,
  StatusBadge,
  adminBtnSecondary,
} from "./ui";

export default function OverviewSection({
  overview,
  config,
  sources = [],
  feedbacks = [],
  logs = [],
  onNavigate,
  onInvalidateCaches,
  isPending,
}) {
  const activeSources = sources.filter((s) => s.active).length;
  const movieSources = sources.filter((s) => s.type === "movie").length;
  const tvSources = sources.filter((s) => s.type === "tv").length;

  const overrides = Object.values(config?.homepage?.contentOverrides || {});
  const featuredCount =
    (config?.homepage?.featuredMovieIds?.length || 0) +
    (config?.homepage?.featuredTvIds?.length || 0) +
    (config?.homepage?.featuredAnimeIds?.length || 0) +
    (config?.homepage?.spotlightIds?.length || 0);
  const hiddenCount = config?.homepage?.hiddenTmdbIds?.length || 0;
  const draftCount = overrides.filter((o) => o.status === "draft").length;

  const metrics = overview?.metrics || {};

  return (
    <div className="space-y-4">
      {/* Maintenance Banner Alert if active */}
      {config?.general?.maintenanceMode && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={15} className="text-amber-400 shrink-0" />
            <span>
              <strong>Maintenance Mode is active.</strong> Public visitors see
              the maintenance screen.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("settings")}
            className="text-amber-300 underline underline-offset-2 hover:text-white shrink-0"
          >
            Configure
          </button>
        </div>
      )}

      {/* System Connectivity Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-zinc-800/90 bg-zinc-900/50 p-3.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="flex items-center gap-1.5">
              <Database size={13} /> Neon PostgreSQL
            </span>
            <StatusBadge status={overview?.dbConnected ? "success" : "danger"}>
              {overview?.dbConnected ? "Connected" : "Offline"}
            </StatusBadge>
          </div>
          <p className="mt-2 text-xs text-zinc-500">
            {overview?.runtime?.platform || "Serverless"} •{" "}
            <span className="tabular-nums">{metrics.dbQueries ?? 0}</span> queries
          </p>
        </div>

        <div className="rounded-lg border border-zinc-800/90 bg-zinc-900/50 p-3.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="flex items-center gap-1.5">
              <Globe size={13} /> TMDB API
            </span>
            <StatusBadge status={overview?.tmdbConfigured ? "success" : "danger"}>
              {overview?.tmdbConfigured ? "Configured" : "Missing Key"}
            </StatusBadge>
          </div>
          <p className="mt-2 text-xs text-zinc-500 tabular-nums">
            {metrics.tmdbCacheHitRate ?? 0}% dedupe rate ({metrics.tmdbRequests ?? 0} req)
          </p>
        </div>

        <div className="rounded-lg border border-zinc-800/90 bg-zinc-900/50 p-3.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="flex items-center gap-1.5">
              <HardDrive size={13} /> Vercel Blob
            </span>
            <StatusBadge status={overview?.blobConfigured ? "success" : "warning"}>
              {overview?.blobConfigured ? "Connected" : "Not Configured"}
            </StatusBadge>
          </div>
          <p className="mt-2 text-xs text-zinc-500">
            {overview?.blobConfigured
              ? "Media uploads enabled"
              : "Set BLOB_READ_WRITE_TOKEN"}
          </p>
        </div>

        <div className="rounded-lg border border-zinc-800/90 bg-zinc-900/50 p-3.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="flex items-center gap-1.5">
              <PlayCircle size={13} /> Video Sources
            </span>
            <StatusBadge status={activeSources > 0 ? "info" : "warning"}>
              {activeSources}/{sources.length} active
            </StatusBadge>
          </div>
          <p className="mt-2 text-xs text-zinc-500 tabular-nums">
            {movieSources} Movie • {tvSources} TV providers
          </p>
        </div>
      </div>

      {/* Operational Counters & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard
          title="Catalog & Curation"
          description="Live TMDB-backed curation and overrides"
          className="lg:col-span-2"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-md border border-zinc-800/80 bg-zinc-950/60 p-3">
              <span className="text-[11px] text-zinc-500">Curated Slots</span>
              <p className="mt-1 text-xl font-semibold text-zinc-100 tabular-nums">
                {featuredCount}
              </p>
              <span className="text-[11px] text-zinc-500">Spotlight & Featured</span>
            </div>
            <div className="rounded-md border border-zinc-800/80 bg-zinc-950/60 p-3">
              <span className="text-[11px] text-zinc-500">Metadata Overrides</span>
              <p className="mt-1 text-xl font-semibold text-zinc-100 tabular-nums">
                {overrides.length}
              </p>
              <span className="text-[11px] text-zinc-500">
                {draftCount} draft(s)
              </span>
            </div>
            <div className="rounded-md border border-zinc-800/80 bg-zinc-950/60 p-3">
              <span className="text-[11px] text-zinc-500">Hidden Titles</span>
              <p className="mt-1 text-xl font-semibold text-zinc-100 tabular-nums">
                {hiddenCount}
              </p>
              <span className="text-[11px] text-zinc-500">Filtered from Home</span>
            </div>
            <div className="rounded-md border border-zinc-800/80 bg-zinc-950/60 p-3">
              <span className="text-[11px] text-zinc-500">User Feedback</span>
              <p className="mt-1 text-xl font-semibold text-zinc-100 tabular-nums">
                {feedbacks.length}
              </p>
              <span className="text-[11px] text-zinc-500">Submitted entries</span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate("content")}
              className={adminBtnSecondary}
            >
              <Film size={13} /> Search & Import TMDB
            </button>
            <button
              type="button"
              onClick={() => onNavigate("homepage")}
              className={adminBtnSecondary}
            >
              <LayoutGrid size={13} /> Edit Homepage Layout
            </button>
            <button
              type="button"
              onClick={() => onNavigate("sources")}
              className={adminBtnSecondary}
            >
              <PlayCircle size={13} /> Manage Video Sources
            </button>
            <button
              type="button"
              onClick={() => onInvalidateCaches("all")}
              disabled={isPending}
              className={adminBtnSecondary}
            >
              <RefreshCw size={13} className={isPending ? "animate-spin" : ""} />
              Purge Caches
            </button>
          </div>
        </SectionCard>

        <SectionCard
          title="Recent Feedback"
          actions={
            <button
              type="button"
              onClick={() => onNavigate("feedback")}
              className="text-xs text-zinc-400 hover:text-zinc-100 inline-flex items-center gap-1"
            >
              View all <ArrowRight size={12} />
            </button>
          }
        >
          {feedbacks.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4 text-center">
              No feedback entries recorded.
            </p>
          ) : (
            <div className="divide-y divide-zinc-800/70">
              {feedbacks.slice(0, 4).map((fb) => (
                <div key={fb.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge
                      status={
                        fb.type === "bug"
                          ? "danger"
                          : fb.type === "feature"
                            ? "info"
                            : "neutral"
                      }
                    >
                      {fb.type}
                    </StatusBadge>
                    {fb.rating && (
                      <span className="text-[11px] text-zinc-400 tabular-nums">
                        {fb.rating}/5
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-zinc-300 line-clamp-2">
                    {fb.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Recent Activity */}
      <SectionCard
        title="Recent Admin Activity"
        actions={
          <button
            type="button"
            onClick={() => onNavigate("health")}
            className="text-xs text-zinc-400 hover:text-zinc-100 inline-flex items-center gap-1"
          >
            Full log <ArrowRight size={12} />
          </button>
        }
      >
        {logs.length === 0 ? (
          <p className="text-xs text-zinc-500 py-4 text-center">
            No administrative actions recorded yet. Changes you make will appear
            here.
          </p>
        ) : (
          <div className="divide-y divide-zinc-800/70">
            {logs.slice(0, 6).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <StatusBadge status="neutral">{log.entityType}</StatusBadge>
                  <span className="text-zinc-200 truncate">{log.summary}</span>
                </div>
                <span className="text-[11px] text-zinc-500 shrink-0 flex items-center gap-1 tabular-nums">
                  <Clock size={11} />
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
