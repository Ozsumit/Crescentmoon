"use client";

import React from "react";
import { CheckCircle2, AlertTriangle, X, Loader2 } from "lucide-react";

export const adminInputCls =
  "w-full rounded-md border border-border bg-background/80 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary/60 transition-colors disabled:opacity-50";

export const adminSelectCls =
  "w-full rounded-md border border-border bg-background/80 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary/60 transition-colors disabled:opacity-50";

export const adminBtnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 active:scale-[0.98] px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 shadow-[0_6px_20px_-8px_hsl(var(--primary)/0.55)] transition-[opacity,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:cursor-not-allowed";

export const adminBtnSecondary =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-muted/70 text-foreground hover:bg-accent active:scale-[0.98] px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 border border-border/50 transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:cursor-not-allowed";

export const adminBtnDanger =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-500/12 text-rose-400 hover:bg-rose-500/20 active:scale-[0.98] px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 border border-rose-500/20 transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60 disabled:opacity-50 disabled:cursor-not-allowed";

export function SectionCard({
  title,
  description,
  actions,
  children,
  className = "",
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl bg-card/80 shadow-[0_12px_36px_-20px_hsl(var(--primary)/0.16)] border border-border/45 ${className}`}
    >
      {(title || description || actions) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-3">
          <div className="min-w-0">
            {title && (
              <h2 className="font-display text-sm font-semibold text-foreground tracking-tight">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed break-words">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {actions}
            </div>
          )}
        </div>
      )}
      <div className="px-4 sm:px-5 pb-4 sm:pb-5 min-w-0">{children}</div>
    </section>
  );
}

export function StatusBadge({ status = "neutral", children }) {
  const styles = {
    success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
    warning: "border-amber-500/30 bg-amber-500/10 text-amber-400",
    danger: "border-rose-500/30 bg-rose-500/10 text-rose-400",
    info: "border-primary/30 bg-primary/10 text-primary",
    neutral: "border-border bg-muted/70 text-muted-foreground",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${styles[status] || styles.neutral}`}
    >
      {children}
    </span>
  );
}

export function FieldRow({ label, hint, children, className = "" }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-medium text-foreground/90">
          {label}
        </label>
        {hint && (
          <span className="text-[11px] text-muted-foreground">{hint}</span>
        )}
      </div>
      {children}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/40 px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 rounded-lg border border-border bg-card p-2.5 text-muted-foreground">
          <Icon size={18} />
        </div>
      )}
      <p className="font-display text-sm font-semibold text-foreground">
        {title}
      </p>
      {description && (
        <p className="mt-1 max-w-sm text-xs text-muted-foreground leading-relaxed">
          {description}
        </p>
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-sm font-semibold text-foreground">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            className="text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        {description && (
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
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
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs font-medium shadow-xl backdrop-blur-md ${
        isError
          ? "border-rose-500/40 bg-card text-rose-300"
          : "border-emerald-500/40 bg-card text-foreground"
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
          className="ml-1 text-muted-foreground hover:text-foreground"
          aria-label="Dismiss"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}

export function ToggleSwitch({ checked, onChange, label, description, id }) {
  return (
    <label
      htmlFor={id}
      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/50 px-3 py-2.5 cursor-pointer hover:bg-accent/40 transition-colors"
    >
      <div className="min-w-0">
        {label && (
          <p className="text-xs font-medium text-foreground truncate">{label}</p>
        )}
        {description && (
          <p className="text-[11px] text-muted-foreground truncate">
            {description}
          </p>
        )}
      </div>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
          checked
            ? "bg-primary border-primary"
            : "bg-muted border-border"
        }`}
      >
        <input
          id={id}
          type="checkbox"
          checked={Boolean(checked)}
          onChange={(e) => onChange?.(e.target.checked)}
          className="sr-only"
        />
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-background shadow-sm transition-transform ${
            checked ? "translate-x-4" : "translate-x-0.5"
          }`}
        />
      </span>
    </label>
  );
}
