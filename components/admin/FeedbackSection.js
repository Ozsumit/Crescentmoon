"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Trash2,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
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
import { deleteFeedback } from "@/app/abmin/action";

const PAGE_SIZE = 15;

export default function FeedbackSection({ feedbacks, setFeedbacks, onNotify }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (feedbacks || []).filter((f) => {
      if (typeFilter !== "all" && f.type !== typeFilter) return false;
      if (!q) return true;
      return (
        (f.message || "").toLowerCase().includes(q) ||
        (f.email || "").toLowerCase().includes(q)
      );
    });
  }, [feedbacks, search, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    const res = await deleteFeedback(deleteId);
    setDeleting(false);
    if (res.success) {
      setFeedbacks((prev) => prev.filter((f) => f.id !== deleteId));
      onNotify("Feedback entry deleted.");
      setDeleteId(null);
    } else {
      onNotify(res.error || "Failed to delete feedback.", "error");
    }
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="User Feedback"
        description={`${filtered.length} feedback submission(s)`}
      >
        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search feedback messages or emails..."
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
          >
            <option value="all">All Types</option>
            <option value="review">Review</option>
            <option value="bug">Bug</option>
            <option value="feature">Feature</option>
          </select>
        </div>

        {paginated.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No feedback found"
            description="User-submitted reviews, bug reports, and feature requests will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Rating</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Message</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-xs">
                {paginated.map((f) => (
                  <tr key={f.id} className="hover:bg-zinc-900/60">
                    <td className="py-2.5 pr-4">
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
                    </td>
                    <td className="py-2.5 pr-4 tabular-nums text-zinc-300">
                      {f.rating ? `${f.rating}/5` : "—"}
                    </td>
                    <td className="py-2.5 pr-4 text-zinc-400">
                      {f.email || "—"}
                    </td>
                    <td className="py-2.5 pr-4 text-zinc-200 max-w-md">
                      {f.message}
                    </td>
                    <td className="py-2.5 pr-4 text-zinc-500 tabular-nums whitespace-nowrap">
                      {f.createdAt
                        ? new Date(f.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteId(f.id)}
                        className="p-1.5 rounded text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10"
                        title="Delete feedback"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-zinc-800/80 pt-3 text-xs text-zinc-400">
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
        description="This permanently removes the user feedback entry from the database."
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
