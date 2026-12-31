"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Trash2,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Github,
  Database,
} from "lucide-react";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  ConfirmDialog,
  adminInputCls,
  adminSelectCls,
  adminBtnSecondary,
} from "./ui";
import {
  deleteFeedback,
  refreshFeedbackFromGitHub,
  toggleFeedbackIssueState,
} from "@/app/abmin/action";

const PAGE_SIZE = 15;

export default function FeedbackSection({ feedbacks, setFeedbacks, onNotify }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const githubCount = useMemo(
    () => (feedbacks || []).filter((f) => f.source === "github").length,
    [feedbacks],
  );
  const openCount = useMemo(
    () =>
      (feedbacks || []).filter(
        (f) => f.source === "github" && f.state === "open",
      ).length,
    [feedbacks],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (feedbacks || []).filter((f) => {
      if (typeFilter !== "all" && f.type !== typeFilter) return false;
      if (stateFilter !== "all" && (f.state || "open") !== stateFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (f.message || "").toLowerCase().includes(q) ||
        (f.title || "").toLowerCase().includes(q) ||
        (f.email || "").toLowerCase().includes(q) ||
        String(f.issueNumber || "").includes(q)
      );
    });
  }, [feedbacks, search, typeFilter, stateFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleRefresh = async () => {
    setRefreshing(true);
    const res = await refreshFeedbackFromGitHub(100);
    setRefreshing(false);
    if (res.success) {
      setFeedbacks(res.items || []);
      setPage(1);
      onNotify?.(
        res.githubConfigured
          ? "Synced feedback from private GitHub repo."
          : "Refreshed feedback (GitHub repo not configured).",
      );
    } else {
      onNotify?.(res.error || "Failed to refresh feedback.", "error");
    }
  };

  const handleToggleState = async (item) => {
    if (!item?.issueNumber) return;
    const nextState = item.state === "closed" ? "open" : "closed";
    setTogglingId(item.id);
    const res = await toggleFeedbackIssueState(item.issueNumber, nextState);
    setTogglingId(null);
    if (res.success) {
      setFeedbacks((prev) =>
        prev.map((f) =>
          f.id === item.id ? { ...f, state: nextState } : f,
        ),
      );
      onNotify?.(
        `Issue #${item.issueNumber} ${nextState === "closed" ? "closed" : "reopened"}.`,
      );
    } else {
      onNotify?.(res.error || "Failed to update issue state.", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    const res = await deleteFeedback(deleteId);
    setDeleting(false);
    if (res.success) {
      setFeedbacks((prev) => prev.filter((f) => f.id !== deleteId));
      onNotify?.("Feedback entry deleted.");
      setDeleteId(null);
    } else {
      onNotify?.(res.error || "Failed to delete feedback.", "error");
    }
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="User Feedback"
        description={`${filtered.length} shown • ${githubCount} from GitHub Issues (${openCount} open)`}
        actions={
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className={adminBtnSecondary}
          >
            <RefreshCw
              size={13}
              className={refreshing ? "animate-spin" : ""}
            />
            Sync GitHub Issues
          </button>
        }
      >
        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search message, email, title, or #issue..."
              className={`${adminInputCls} pl-9`}
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className={`${adminSelectCls} sm:w-36`}
            aria-label="Filter by type"
          >
            <option value="all">All Types</option>
            <option value="bug">Bug</option>
            <option value="feature">Feature</option>
            <option value="review">Feedback</option>
            <option value="other">Other</option>
          </select>
          <select
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setPage(1);
            }}
            className={`${adminSelectCls} sm:w-32`}
            aria-label="Filter by status"
          >
            <option value="all">All States</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        {paginated.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No feedback found"
            description="Feedback submitted via the site creates GitHub issues in your private repo and will appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {paginated.map((f) => {
              const isGitHub = f.source === "github";
              const isExpanded = expandedId === f.id;
              const isClosed = f.state === "closed";

              return (
                <div
                  key={f.id}
                  className={`rounded-lg border transition-colors ${
                    isClosed
                      ? "border-border/50 bg-background/30 opacity-75"
                      : "border-border bg-background/60"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 p-3.5">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge
                          status={
                            f.type === "bug"
                              ? "danger"
                              : f.type === "feature"
                                ? "info"
                                : "neutral"
                          }
                        >
                          {f.type}
                        </StatusBadge>
                        {isGitHub ? (
                          <StatusBadge
                            status={isClosed ? "neutral" : "success"}
                          >
                            <Github size={10} />#{f.issueNumber} •{" "}
                            {isClosed ? "closed" : "open"}
                          </StatusBadge>
                        ) : (
                          <StatusBadge status="neutral">
                            <Database size={10} /> legacy db
                          </StatusBadge>
                        )}
                        {f.rating ? (
                          <span className="text-[11px] font-medium text-amber-400 tabular-nums">
                            {f.rating}/5 ★
                          </span>
                        ) : null}
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {f.createdAt
                            ? new Date(f.createdAt).toLocaleString()
                            : "—"}
                        </span>
                      </div>

                      {f.title && (
                        <p className="text-xs font-semibold text-foreground">
                          {f.title}
                        </p>
                      )}
                      <p
                        className={`text-xs text-foreground/85 whitespace-pre-wrap break-words ${
                          isExpanded ? "" : "line-clamp-2"
                        }`}
                      >
                        {f.message}
                      </p>

                      {isExpanded && (
                        <div className="pt-2 mt-2 border-t border-border/60 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-muted-foreground">
                          <span>
                            <strong className="text-foreground/80">
                              Email:
                            </strong>{" "}
                            {f.email || "Not provided"}
                          </span>
                          {f.pageUrl && (
                            <span className="font-mono break-all">
                              <strong className="text-foreground/80 font-sans">
                                Page:
                              </strong>{" "}
                              {f.pageUrl}
                            </span>
                          )}
                          {f.browserOs && (
                            <span>
                              <strong className="text-foreground/80">
                                Env:
                              </strong>{" "}
                              {f.browserOs}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : f.id)
                        }
                        className="p-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground"
                        aria-label={isExpanded ? "Collapse" : "Expand"}
                      >
                        {isExpanded ? (
                          <ChevronUp size={13} />
                        ) : (
                          <ChevronDown size={13} />
                        )}
                      </button>

                      {isGitHub && f.issueUrl && (
                        <a
                          href={f.issueUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground"
                          title="Open issue on GitHub"
                          aria-label="Open issue on GitHub"
                        >
                          <ExternalLink size={13} />
                        </a>
                      )}

                      {isGitHub ? (
                        <button
                          type="button"
                          onClick={() => handleToggleState(f)}
                          disabled={togglingId === f.id}
                          className="p-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground disabled:opacity-40"
                          title={
                            isClosed ? "Reopen GitHub issue" : "Close GitHub issue"
                          }
                          aria-label={
                            isClosed ? "Reopen issue" : "Close issue"
                          }
                        >
                          {isClosed ? (
                            <RotateCcw size={13} />
                          ) : (
                            <CheckCircle2 size={13} />
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteId(f.id)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10"
                          title="Delete legacy feedback entry"
                          aria-label="Delete feedback"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-border/80 pt-3 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className={adminBtnSecondary}
              >
                <ChevronLeft size={13} /> Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className={adminBtnSecondary}
              >
                Next <ChevronRight size={13} />
              </button>
            </div>
          </div>
        )}
      </SectionCard>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Feedback Entry"
        description="This permanently removes the legacy feedback entry from the database."
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
