"use client";

import React, { useState } from "react";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Save,
  Loader2,
  Share2,
} from "lucide-react";
import {
  SOCIAL_PLATFORMS,
  CMS_ICON_OPTIONS,
  getCmsIcon,
} from "@/lib/cms-icons";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  ConfirmDialog,
  FieldRow,
  adminInputCls,
  adminSelectCls,
  adminBtnPrimary,
  adminBtnSecondary,
} from "./ui";

export default function SocialMediaSection({
  config,
  setConfig,
  onSave,
  isPending,
}) {
  const [deleteTarget, setDeleteTarget] = useState(null);
  const profiles = config?.socialProfiles?.items || [];

  const setProfiles = (next) => {
    const normalized = next.map((p, idx) => ({ ...p, order: idx }));
    setConfig((prev) => ({
      ...prev,
      socialProfiles: { ...(prev.socialProfiles || {}), items: normalized },
    }));
  };

  const addProfile = (platformId = "discord") => {
    const meta =
      SOCIAL_PLATFORMS.find((p) => p.id === platformId) ||
      SOCIAL_PLATFORMS[SOCIAL_PLATFORMS.length - 1];
    setProfiles([
      ...profiles,
      {
        id: `soc-${Date.now()}`,
        platform: meta.id,
        label: meta.label,
        url: "",
        icon: meta.defaultIcon,
        placement: "footer",
        order: profiles.length,
        enabled: true,
      },
    ]);
  };

  const updateProfile = (id, patch) => {
    setProfiles(
      profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    );
  };

  const moveProfile = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= profiles.length) return;
    const next = [...profiles];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setProfiles(next);
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="Social Media Profiles"
        description="Configure your official social accounts. Enabled profiles with valid URLs automatically appear in the footer and anywhere social links are rendered."
        actions={
          <>
            <button
              type="button"
              onClick={() => addProfile("discord")}
              className={adminBtnSecondary}
            >
              <Plus size={13} /> Add Profile
            </button>
            <button
              type="button"
              onClick={() => onSave(config, "Updated social media profiles")}
              disabled={isPending}
              className={adminBtnPrimary}
            >
              {isPending ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              Save Socials
            </button>
          </>
        }
      >
        {/* Quick add chips */}
        <div className="mb-4">
          <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-2">
            Quick Add Platform
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SOCIAL_PLATFORMS.map((p) => {
              const Icon = getCmsIcon(p.defaultIcon);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addProfile(p.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-2.5 py-1 text-[11px] text-muted-foreground hover:text-foreground hover:border-primary/50 hover:bg-accent/40 transition-colors"
                >
                  <Icon size={12} />
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {profiles.length === 0 ? (
          <EmptyState
            icon={Share2}
            title="No social profiles configured"
            description="Pick a platform above to add your first social media link."
          />
        ) : (
          <div className="space-y-3">
            {profiles.map((profile, idx) => {
              const meta =
                SOCIAL_PLATFORMS.find((p) => p.id === profile.platform) ||
                SOCIAL_PLATFORMS[SOCIAL_PLATFORMS.length - 1];
              const Icon = getCmsIcon(profile.icon || meta.defaultIcon);
              const hasUrl = Boolean(profile.url && profile.url.trim());

              return (
                <div
                  key={profile.id}
                  className={`rounded-lg border p-3.5 transition-colors ${
                    profile.enabled
                      ? "border-border bg-background/60"
                      : "border-border/50 bg-background/30 opacity-65"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-foreground">
                        <Icon size={14} />
                      </div>
                      <span className="text-xs font-semibold text-foreground">
                        {profile.label}
                      </span>
                      <StatusBadge
                        status={
                          !profile.enabled
                            ? "neutral"
                            : hasUrl
                              ? "success"
                              : "warning"
                        }
                      >
                        {!profile.enabled
                          ? "Hidden"
                          : hasUrl
                            ? "Live"
                            : "Needs URL"}
                      </StatusBadge>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveProfile(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                        aria-label="Move up"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveProfile(idx, 1)}
                        disabled={idx === profiles.length - 1}
                        className="p-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                        aria-label="Move down"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateProfile(profile.id, {
                            enabled: !profile.enabled,
                          })
                        }
                        className={`p-1.5 rounded-md border ${
                          profile.enabled
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                            : "border-border text-muted-foreground"
                        }`}
                        aria-label="Toggle visibility"
                      >
                        {profile.enabled ? (
                          <Eye size={12} />
                        ) : (
                          <EyeOff size={12} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(profile)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10"
                        aria-label="Delete social profile"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <FieldRow label="Platform">
                      <select
                        className={adminSelectCls}
                        value={profile.platform}
                        onChange={(e) => {
                          const nextMeta = SOCIAL_PLATFORMS.find(
                            (p) => p.id === e.target.value,
                          );
                          updateProfile(profile.id, {
                            platform: e.target.value,
                            icon: nextMeta?.defaultIcon || profile.icon,
                            label:
                              profile.label === meta.label && nextMeta
                                ? nextMeta.label
                                : profile.label,
                          });
                        }}
                      >
                        {SOCIAL_PLATFORMS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </FieldRow>
                    <FieldRow label="Display Name">
                      <input
                        className={adminInputCls}
                        value={profile.label}
                        onChange={(e) =>
                          updateProfile(profile.id, { label: e.target.value })
                        }
                      />
                    </FieldRow>
                    <FieldRow label="URL / Link">
                      <input
                        className={`${adminInputCls} font-mono`}
                        placeholder={meta.placeholder}
                        value={profile.url || ""}
                        onChange={(e) =>
                          updateProfile(profile.id, { url: e.target.value })
                        }
                      />
                    </FieldRow>
                    <FieldRow label="Icon">
                      <select
                        className={adminSelectCls}
                        value={profile.icon || meta.defaultIcon}
                        onChange={(e) =>
                          updateProfile(profile.id, { icon: e.target.value })
                        }
                      >
                        {CMS_ICON_OPTIONS.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </FieldRow>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove social profile?"
        description={`Delete "${deleteTarget?.label}" from your social profiles list?`}
        confirmLabel="Remove"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          setProfiles(profiles.filter((p) => p.id !== deleteTarget.id));
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
