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
  Users,
  Upload,
} from "lucide-react";
import { uploadBlobMedia } from "@/app/abmin/action";
import TeamShowcase from "@/components/TeamShowcase";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  ConfirmDialog,
  FieldRow,
  ToggleSwitch,
  adminInputCls,
  adminSelectCls,
  adminBtnPrimary,
  adminBtnSecondary,
} from "./ui";

export default function TeamSection({
  config,
  setConfig,
  onSave,
  onNotify,
  isPending,
  blobConfigured = false,
}) {
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [uploadingId, setUploadingId] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  const team = config?.team || {
    enabled: false,
    eyebrow: "The Team",
    title: "One mind. Many hats.",
    subtitle: "",
    description: "",
    layout: "cards",
    columns: 2,
    members: [],
  };
  const members = team.members || [];

  const updateTeam = (patch) => {
    setConfig((prev) => ({
      ...prev,
      team: { ...(prev.team || team), ...patch },
    }));
  };

  const setMembers = (next) => {
    updateTeam({
      members: next.map((m, idx) => ({ ...m, order: idx })),
    });
  };

  const addMember = () => {
    const id = `member-${Date.now()}`;
    setMembers([
      ...members,
      {
        id,
        name: "New Team Member",
        role: "Role / Designation",
        bio: "",
        imageUrl: "",
        website: "",
        badge: "",
        active: true,
        order: members.length,
        socials: { github: "", x: "", instagram: "", email: "" },
      },
    ]);
    setEditingId(id);
  };

  const updateMember = (id, patch) => {
    setMembers(
      members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    );
  };

  const moveMember = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= members.length) return;
    const next = [...members];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setMembers(next);
  };

  const handleUpload = async (memberId, file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onNotify?.("Please select a valid image file.", "error");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      onNotify?.("Image must be 10 MB or smaller.", "error");
      return;
    }
    setUploadingId(memberId);
    const fd = new FormData();
    fd.append("file", file);
    const res = await uploadBlobMedia(fd);
    setUploadingId(null);
    if (res.success && res.blob?.url) {
      updateMember(memberId, { imageUrl: res.blob.url });
      onNotify?.("Profile image uploaded.");
    } else {
      onNotify?.(res.error || "Upload failed.", "error");
    }
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="Team Section Settings"
        description="Manage the /team page and optional homepage team showcase section."
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className={adminBtnSecondary}
            >
              <Eye size={13} /> {showPreview ? "Hide Preview" : "Preview"}
            </button>
            <button
              type="button"
              onClick={() => onSave(config, "Updated team configuration")}
              disabled={isPending}
              className={adminBtnPrimary}
            >
              {isPending ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              Save Team
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <ToggleSwitch
            id="team-enabled"
            checked={Boolean(team.enabled)}
            onChange={(val) => updateTeam({ enabled: val })}
            label="Enable Team Section on Homepage"
            description="When enabled, also toggle the Team row in Homepage Builder to control placement."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <FieldRow label="Eyebrow Label">
              <input
                className={adminInputCls}
                value={team.eyebrow || ""}
                onChange={(e) => updateTeam({ eyebrow: e.target.value })}
              />
            </FieldRow>
            <FieldRow label="Section Title">
              <input
                className={adminInputCls}
                value={team.title || ""}
                onChange={(e) => updateTeam({ title: e.target.value })}
              />
            </FieldRow>
            <FieldRow label="Subtitle">
              <input
                className={adminInputCls}
                value={team.subtitle || ""}
                onChange={(e) => updateTeam({ subtitle: e.target.value })}
              />
            </FieldRow>
            <FieldRow label="Layout">
              <select
                className={adminSelectCls}
                value={team.layout || "cards"}
                onChange={(e) => updateTeam({ layout: e.target.value })}
              >
                <option value="cards">Cards</option>
                <option value="minimal">Minimal</option>
                <option value="spotlight">Spotlight (Featured)</option>
              </select>
            </FieldRow>
            <FieldRow label="Columns (Desktop)">
              <select
                className={adminSelectCls}
                value={String(team.columns || 2)}
                onChange={(e) =>
                  updateTeam({ columns: Number(e.target.value) || 2 })
                }
              >
                <option value="1">1 Column</option>
                <option value="2">2 Columns</option>
                <option value="3">3 Columns</option>
              </select>
            </FieldRow>
            <FieldRow label="Description (optional)">
              <input
                className={adminInputCls}
                value={team.description || ""}
                onChange={(e) => updateTeam({ description: e.target.value })}
              />
            </FieldRow>
          </div>
        </div>
      </SectionCard>

      {showPreview && (
        <SectionCard title="Live Preview">
          <div className="rounded-lg border border-border bg-background p-4 sm:p-6">
            <TeamShowcase team={team} compact />
          </div>
        </SectionCard>
      )}

      <SectionCard
        title={`Team Members (${members.length})`}
        description="Add, reorder, edit, or hide individual profiles."
        actions={
          <button
            type="button"
            onClick={addMember}
            className={adminBtnSecondary}
          >
            <Plus size={13} /> Add Member
          </button>
        }
      >
        {members.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No team members yet"
            description="Add your first team profile to showcase on the /team page."
            action={
              <button
                type="button"
                onClick={addMember}
                className={adminBtnPrimary}
              >
                <Plus size={13} /> Add Member
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {members.map((member, idx) => {
              const isEditing = editingId === member.id;
              return (
                <div
                  key={member.id}
                  className={`rounded-lg border transition-colors ${
                    member.active
                      ? "border-border bg-background/60"
                      : "border-border/50 bg-background/30 opacity-65"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-3 p-3">
                    {member.imageUrl ? (
                      <img
                        src={member.imageUrl}
                        alt={member.name}
                        className="h-10 w-10 rounded-full object-cover border border-border bg-muted shrink-0"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-muted border border-border flex items-center justify-center text-xs font-bold text-muted-foreground shrink-0">
                        {(member.name || "?").charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-foreground">
                          {member.name}
                        </span>
                        {member.badge && (
                          <StatusBadge status="info">{member.badge}</StatusBadge>
                        )}
                        {!member.active && (
                          <StatusBadge status="neutral">Inactive</StatusBadge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {member.role || "No role set"}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveMember(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                        aria-label="Move up"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveMember(idx, 1)}
                        disabled={idx === members.length - 1}
                        className="p-1.5 rounded-md border border-border text-muted-foreground hover:text-foreground disabled:opacity-30"
                        aria-label="Move down"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateMember(member.id, { active: !member.active })
                        }
                        className={`p-1.5 rounded-md border ${
                          member.active
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                            : "border-border text-muted-foreground"
                        }`}
                        aria-label="Toggle visibility"
                      >
                        {member.active ? <Eye size={12} /> : <EyeOff size={12} />}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingId(isEditing ? null : member.id)
                        }
                        className={adminBtnSecondary}
                      >
                        {isEditing ? "Done" : "Edit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(member)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10"
                        aria-label="Delete member"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="border-t border-border/70 p-4 space-y-3 bg-card/40">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <FieldRow label="Name">
                          <input
                            className={adminInputCls}
                            value={member.name}
                            onChange={(e) =>
                              updateMember(member.id, { name: e.target.value })
                            }
                          />
                        </FieldRow>
                        <FieldRow label="Role / Designation">
                          <input
                            className={adminInputCls}
                            value={member.role || ""}
                            onChange={(e) =>
                              updateMember(member.id, { role: e.target.value })
                            }
                          />
                        </FieldRow>
                        <FieldRow label="Badge (optional)">
                          <input
                            className={adminInputCls}
                            placeholder="e.g. Founder"
                            value={member.badge || ""}
                            onChange={(e) =>
                              updateMember(member.id, { badge: e.target.value })
                            }
                          />
                        </FieldRow>
                        <FieldRow label="Profile Image URL" className="lg:col-span-2">
                          <div className="flex gap-2">
                            <input
                              className={`${adminInputCls} font-mono`}
                              placeholder="https://..."
                              value={member.imageUrl || ""}
                              onChange={(e) =>
                                updateMember(member.id, {
                                  imageUrl: e.target.value,
                                })
                              }
                            />
                            {blobConfigured && (
                              <label className={`${adminBtnSecondary} cursor-pointer shrink-0`}>
                                {uploadingId === member.id ? (
                                  <Loader2 size={13} className="animate-spin" />
                                ) : (
                                  <Upload size={13} />
                                )}
                                Upload
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="sr-only"
                                  onChange={(e) =>
                                    handleUpload(member.id, e.target.files?.[0])
                                  }
                                />
                              </label>
                            )}
                          </div>
                        </FieldRow>
                        <FieldRow label="Personal Website">
                          <input
                            className={`${adminInputCls} font-mono`}
                            placeholder="https://..."
                            value={member.website || ""}
                            onChange={(e) =>
                              updateMember(member.id, {
                                website: e.target.value,
                              })
                            }
                          />
                        </FieldRow>
                      </div>

                      <FieldRow label="Short Biography">
                        <textarea
                          rows={2}
                          className={adminInputCls}
                          value={member.bio || ""}
                          onChange={(e) =>
                            updateMember(member.id, { bio: e.target.value })
                          }
                        />
                      </FieldRow>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-border/60">
                        {["github", "x", "instagram", "email"].map((key) => (
                          <FieldRow
                            key={key}
                            label={key === "x" ? "X / Twitter" : key.charAt(0).toUpperCase() + key.slice(1)}
                          >
                            <input
                              className={`${adminInputCls} font-mono`}
                              placeholder={
                                key === "email" ? "mailto:..." : "https://..."
                              }
                              value={member.socials?.[key] || ""}
                              onChange={(e) =>
                                updateMember(member.id, {
                                  socials: {
                                    ...(member.socials || {}),
                                    [key]: e.target.value,
                                  },
                                })
                              }
                            />
                          </FieldRow>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove team member?"
        description={`Delete "${deleteTarget?.name}" from the team list?`}
        confirmLabel="Remove"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          setMembers(members.filter((m) => m.id !== deleteTarget.id));
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
