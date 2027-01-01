"use client";

import React from "react";
import {
  Database,
  Globe,
  HardDrive,
  PlayCircle,
  Film,
  LayoutGrid,
  RefreshCw,
  ArrowRight,
  Clock,
  AlertTriangle,
  Link2,
  Share2,
  Users,
  PanelBottom,
} from "lucide-react";
import { SectionCard, StatusBadge, adminBtnSecondary } from "./ui";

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
    (config?.homepage?.spotlightIds?.length || 0);
  const linkCount = (config?.links?.items || []).filter((l) => l.enabled).length;
  const socialCount = (config?.socialProfiles?.items || []).filter(
    (s) => s.enabled && s.url,
  ).length;
  const teamCount = (config?.team?.members || []).filter((m) => m.active).length;
  const footerColCount = (config?.footer?.columns || []).length;

  const metrics = overview?.metrics || {};

  return (
    <div className="space-y-4">
      {config?.general?.maintenanceMode && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300">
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
            className="text-amber-300 underline underline-offset-2 hover:text-foreground shrink-0"
          >
            Configure
          </button>
        </div>
      )}

      {/* Friendly Quick-Start Shortcuts */}
      <SectionCard
        title="What would you like to change?"
        description="Jump straight into the most common tasks. Changes are saved when you click Save Changes in the top bar."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {[
            {
              id: "homepage",
              title: "Homepage & Card Style",
              desc: "Pick layout, card design, grid spacing, and section order.",
            },
            {
              id: "spotlight",
              title: "Top Hero Banner",
              desc: "Choose which movies or shows appear first on the homepage.",
            },
            {
              id: "settings",
              title: "Announcement, Changelog & Theme",
              desc: "Edit top banner notices, release notes, logo, SEO, and password.",
            },
            {
              id: "sources",
              title: "Video Streaming Servers",
              desc: "Add, reorder, disable, or change the default player server.",
            },
            {
              id: "social",
              title: "Social Links & Footer",
              desc: "Update Discord, Instagram, GitHub, and other site links.",
            },
            {
              id: "feedback",
              title: "User Feedback Issues",
              desc: "Read and close bug reports sent from the website.",
            },
          ].map((task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => onNavigate(task.id)}
              className="group text-left rounded-xl border border-border/60 bg-background/60 hover:bg-accent/40 hover:border-primary/40 p-3.5 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                  {task.title}
                </span>
                <ArrowRight
                  size={13}
                  className="text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-transform shrink-0"
                />
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                {task.desc}
              </p>
            </button>
          ))}
        </div>
      </SectionCard>

      {/* System Connectivity Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card/70 p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Database size={13} /> Neon PostgreSQL
            </span>
            <StatusBadge status={overview?.dbConnected ? "success" : "danger"}>
              {overview?.dbConnected ? "Connected" : "Offline"}
            </StatusBadge>
          </div>
          <p className="mt-2.5 text-xs text-muted-foreground">
            {overview?.runtime?.platform || "Serverless"} •{" "}
            <span className="tabular-nums text-foreground font-medium">
              {metrics.dbQueries ?? 0}
            </span>{" "}
            queries
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/70 p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Globe size={13} /> TMDB API
            </span>
            <StatusBadge
              status={overview?.tmdbConfigured ? "success" : "danger"}
            >
              {overview?.tmdbConfigured ? "Configured" : "Missing Key"}
            </StatusBadge>
          </div>
          <p className="mt-2.5 text-xs text-muted-foreground tabular-nums">
            <span className="text-foreground font-medium">
              {metrics.tmdbCacheHitRate ?? 0}%
            </span>{" "}
            dedupe rate ({metrics.tmdbRequests ?? 0} req)
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/70 p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <HardDrive size={13} /> Media Storage
            </span>
            <StatusBadge
              status={overview?.blobConfigured ? "success" : "warning"}
            >
              {overview?.blobConfigured ? "Connected" : "Not Set"}
            </StatusBadge>
          </div>
          <p className="mt-2.5 text-xs text-muted-foreground">
            {overview?.blobConfigured
              ? "Blob uploads enabled"
              : "Set BLOB_READ_WRITE_TOKEN"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card/70 p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <PlayCircle size={13} /> Video Sources
            </span>
            <StatusBadge status={activeSources > 0 ? "info" : "warning"}>
              {activeSources}/{sources.length} active
            </StatusBadge>
          </div>
          <p className="mt-2.5 text-xs text-muted-foreground tabular-nums">
            {movieSources} Movie • {tvSources} TV providers
          </p>
        </div>
      </div>

      {/* CMS Summary & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard
          title="Site Content & Curation"
          description="Live snapshot of CMS-managed site configuration"
          className="lg:col-span-2"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => onNavigate("links")}
              className="text-left rounded-lg border border-border bg-background/60 p-3 hover:border-primary/40 hover:bg-accent/30 transition-colors"
            >
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Link2 size={12} /> Links
              </span>
              <p className="mt-1 font-display text-xl font-bold text-foreground tabular-nums">
                {linkCount}
              </p>
              <span className="text-[11px] text-muted-foreground">active</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("social")}
              className="text-left rounded-lg border border-border bg-background/60 p-3 hover:border-primary/40 hover:bg-accent/30 transition-colors"
            >
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Share2 size={12} /> Socials
              </span>
              <p className="mt-1 font-display text-xl font-bold text-foreground tabular-nums">
                {socialCount}
              </p>
              <span className="text-[11px] text-muted-foreground">live</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("team")}
              className="text-left rounded-lg border border-border bg-background/60 p-3 hover:border-primary/40 hover:bg-accent/30 transition-colors"
            >
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Users size={12} /> Team
              </span>
              <p className="mt-1 font-display text-xl font-bold text-foreground tabular-nums">
                {teamCount}
              </p>
              <span className="text-[11px] text-muted-foreground">members</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("footer")}
              className="text-left rounded-lg border border-border bg-background/60 p-3 hover:border-primary/40 hover:bg-accent/30 transition-colors"
            >
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <PanelBottom size={12} /> Footer
              </span>
              <p className="mt-1 font-display text-xl font-bold text-foreground tabular-nums">
                {footerColCount}
              </p>
              <span className="text-[11px] text-muted-foreground">
                columns • {featuredCount} curated
              </span>
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate("homepage")}
              className={adminBtnSecondary}
            >
              <LayoutGrid size={13} /> Homepage Builder
            </button>
            <button
              type="button"
              onClick={() => onNavigate("content")}
              className={adminBtnSecondary}
            >
              <Film size={13} /> TMDB Content ({overrides.length})
            </button>
            <button
              type="button"
              onClick={() => onNavigate("sources")}
              className={adminBtnSecondary}
            >
              <PlayCircle size={13} /> Video Sources
            </button>
            <button
              type="button"
              onClick={() => onInvalidateCaches("all")}
              disabled={isPending}
              className={adminBtnSecondary}
            >
              <RefreshCw
                size={13}
                className={isPending ? "animate-spin" : ""}
              />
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
              className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors"
            >
              View all <ArrowRight size={12} />
            </button>
          }
        >
          {feedbacks.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">
              No feedback entries recorded.
            </p>
          ) : (
            <div className="divide-y divide-border/70">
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
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {fb.rating}/5
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-foreground/85 line-clamp-2">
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
            className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors"
          >
            Full log <ArrowRight size={12} />
          </button>
        }
      >
        {logs.length === 0 ? (
          <p className="text-xs text-muted-foreground py-6 text-center">
            No administrative actions recorded yet. Changes you make will appear
            here.
          </p>
        ) : (
          <div className="divide-y divide-border/70">
            {logs.slice(0, 6).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <StatusBadge status="neutral">{log.entityType}</StatusBadge>
                  <span className="text-foreground/90 truncate">
                    {log.summary}
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground shrink-0 flex items-center gap-1 tabular-nums">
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
