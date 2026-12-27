"use client";

import React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  X,
  Loader2,
} from "lucide-react";

export const adminInputCls =
  "w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/60 transition-colors disabled:opacity-50";

export const adminSelectCls =
  "w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/60 transition-colors disabled:opacity-50";

export const adminBtnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-md bg-zinc-100 text-zinc-950 hover:bg-white px-3.5 py-2 text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

export const adminBtnSecondary =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white px-3 py-2 text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

export const adminBtnDanger =
  "inline-flex items-center justify-center gap-1.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 px-3 py-2 text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

export function SectionCard({ title, description, actions, children, className = "" }) {
  return (
    <section
      className={`rounded-lg border border-zinc-800/90 bg-zinc-900/50 ${className}`}
    >
      {(title || description || actions) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/80 px-4 py-3.5">
          <div>
            {title && (
              <h2 className="text-sm font-semibold text-zinc-100 tracking-tight">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-xs text-zinc-400 mt-0.5">{description}</p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function StatusBadge({ status = "neutral", children }) {
  const styles = {
    success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    warning: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    danger: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    info: "border-indigo-500/30 bg-indigo-500/10 text-indigo-300",
    neutral: "border-zinc-700 bg-zinc-800/80 text-zinc-300",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${styles[status] || styles.neutral}`}
    >
      {children}
    </span>
  );
}

export function FieldRow({ label, hint, children, className = "" }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-medium text-zinc-300">
          {label}
        </label>
        {hint && <span className="text-[11px] text-zinc-500">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 rounded-md border border-zinc-800 bg-zinc-900 p-2.5 text-zinc-400">
          <Icon size={18} />
        </div>
      )}
      <p className="text-sm font-medium text-zinc-200">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-xs text-zinc-500">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-lg border border-zinc-800 bg-zinc-900 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
          <button
            type="button"
            onClick={onCancel}
            className="text-zinc-500 hover:text-zinc-200"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        {description && (
          <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
            {description}
          </p>
        )}
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className={adminBtnSecondary}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={danger ? adminBtnDanger : adminBtnPrimary}
          >
            {loading && <Loader2 size={13} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null;
  const isError = toast.type === "error";

  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-xs font-medium shadow-xl ${
        isError
          ? "border-rose-500/40 bg-zinc-900 text-rose-200"
          : "border-emerald-500/40 bg-zinc-900 text-zinc-100"
      }`}
    >
      {isError ? (
        <AlertTriangle size={14} className="text-rose-400 shrink-0" />
      ) : (
        <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
      )}
      <span>{toast.message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="ml-1 text-zinc-500 hover:text-zinc-200"
          aria-label="Dismiss"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}
