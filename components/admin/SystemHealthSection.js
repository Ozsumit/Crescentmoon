"use client";

import React, { useState } from "react";
import {
  RefreshCw,
  Database,
  Globe,
  HardDrive,
  ShieldCheck,
  Clock,
  Activity,
} from "lucide-react";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  adminSelectCls,
  adminBtnSecondary,
} from "./ui";
import { getActivityLogs } from "@/app/abmin/action";

export default function SystemHealthSection({
  overview,
  logs,
  setLogs,
  onInvalidateCaches,
  isPending,
}) {
  const [entityFilter, setEntityFilter] = useState("all");
  const [loadingLogs, setLoadingLogs] = useState(false);

  const metrics = overview?.metrics || {};

  const refreshLogs = async (nextType = entityFilter) => {
    setLoadingLogs(true);
    const data = await getActivityLogs(nextType, 100);
    setLoadingLogs(false);
    setLogs(data || []);
  };

  return (
    <div className="space-y-4">
      {/* Diagnostics & Cache Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard
          title="Environment & Service Diagnostics"
          description="Runtime readiness without exposing sensitive credentials."
        >
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded border border-zinc-800 bg-zinc-950/60 px-3 py-2">
              <span className="flex items-center gap-2 text-zinc-300">
                <Database size={13} /> Neon PostgreSQL
              </span>
              <StatusBadge status={overview?.dbConnected ? "success" : "danger"}>
                {overview?.dbConnected ? "Connected" : "Offline"}
              </StatusBadge>
            </div>
            <div className="flex items-center justify-between rounded border border-zinc-800 bg-zinc-950/60 px-3 py-2">
              <span className="flex items-center gap-2 text-zinc-300">
                <Globe size={13} /> TMDB API Key
              </span>
              <StatusBadge
                status={overview?.tmdbConfigured ? "success" : "danger"}
              >
                {overview?.tmdbConfigured ? "Configured" : "Missing"}
              </StatusBadge>
            </div>
            <div className="flex items-center justify-between rounded border border-zinc-800 bg-zinc-950/60 px-3 py-2">
              <span className="flex items-center gap-2 text-zinc-300">
                <HardDrive size={13} /> Vercel Blob Storage
              </span>
              <StatusBadge
                status={overview?.blobConfigured ? "success" : "warning"}
              >
                {overview?.blobConfigured ? "Configured" : "Not Set"}
              </StatusBadge>
            </div>
            <div className="flex items-center justify-between rounded border border-zinc-800 bg-zinc-950/60 px-3 py-2">
              <span className="flex items-center gap-2 text-zinc-300">
                <ShieldCheck size={13} /> Admin Authentication
              </span>
              <StatusBadge
                status={overview?.adminConfigured ? "success" : "danger"}
              >
                {overview?.adminConfigured ? "HttpOnly Enforced" : "Missing"}
              </StatusBadge>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Cache & Isolate Telemetry"
          description="Inspect warm isolate metrics and purge Next.js data caches."
        >
          <div className="grid grid-cols-2 gap-2.5 text-xs mb-4">
            <div className="rounded border border-zinc-800 bg-zinc-950/60 p-2.5">
              <span className="text-zinc-500">Isolate Uptime</span>
              <p className="mt-1 font-semibold text-zinc-100 tabular-nums">
                {metrics.uptimeSeconds ?? 0}s
              </p>
            </div>
            <div className="rounded border border-zinc-800 bg-zinc-950/60 p-2.5">
              <span className="text-zinc-500">TMDB Dedupe Rate</span>
              <p className="mt-1 font-semibold text-zinc-100 tabular-nums">
                {metrics.tmdbCacheHitRate ?? 0}%
              </p>
            </div>
            <div className="rounded border border-zinc-800 bg-zinc-950/60 p-2.5">
              <span className="text-zinc-500">Config Cache Hits</span>
              <p className="mt-1 font-semibold text-zinc-100 tabular-nums">
                {metrics.configCacheHits ?? 0}
              </p>
            </div>
            <div className="rounded border border-zinc-800 bg-zinc-950/60 p-2.5">
              <span className="text-zinc-500">TMDB Errors</span>
              <p className="mt-1 font-semibold text-zinc-100 tabular-nums">
                {metrics.tmdbErrors ?? 0}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onInvalidateCaches("site-config")}
              disabled={isPending}
              className={adminBtnSecondary}
            >
              <RefreshCw size={12} /> Purge Site Config
            </button>
            <button
              type="button"
              onClick={() => onInvalidateCaches("video-sources")}
              disabled={isPending}
              className={adminBtnSecondary}
            >
              <RefreshCw size={12} /> Purge Video Sources
            </button>
            <button
              type="button"
              onClick={() => onInvalidateCaches("all")}
              disabled={isPending}
              className={adminBtnSecondary}
            >
              <RefreshCw size={12} /> Purge All Caches
            </button>
          </div>
        </SectionCard>
      </div>

      {/* Activity Log */}
      <SectionCard
        title="Administrative Activity Log"
        description="Audit trail of content imports, configuration updates, source changes, and cache purges."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                refreshLogs(e.target.value);
              }}
              className={`${adminSelectCls} w-36`}
            >
              <option value="all">All Entities</option>
              <option value="site_config">Site Config</option>
              <option value="content">Content</option>
              <option value="video_source">Video Sources</option>
              <option value="media">Media</option>
              <option value="feedback">Feedback</option>
              <option value="system">System</option>
            </select>
            <button
              type="button"
              onClick={() => refreshLogs(entityFilter)}
              disabled={loadingLogs}
              className={adminBtnSecondary}
            >
              <RefreshCw
                size={12}
                className={loadingLogs ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        }
      >
        {logs.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No activity logs yet"
            description="Administrative mutations will be recorded here automatically."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <th className="py-2.5 pr-4">Action</th>
                  <th className="py-2.5 pr-4">Entity</th>
                  <th className="py-2.5 pr-4">Summary</th>
                  <th className="py-2.5 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-xs">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-900/60">
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-zinc-400">
                      {log.action}
                    </td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge status="neutral">
                        {log.entityType}
                      </StatusBadge>
                    </td>
                    <td className="py-2.5 pr-4 text-zinc-200">{log.summary}</td>
                    <td className="py-2.5 text-right text-zinc-500 tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} />
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
