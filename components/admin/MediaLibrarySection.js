"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Upload,
  Trash2,
  Copy,
  RefreshCw,
  HardDrive,
  Search,
  Image as ImageIcon,
  Loader2,
  Check,
} from "lucide-react";
import {
  SectionCard,
  StatusBadge,
  EmptyState,
  ConfirmDialog,
  adminInputCls,
  adminBtnPrimary,
  adminBtnSecondary,
} from "./ui";
import {
  listBlobMedia,
  uploadBlobMedia,
  deleteBlobMedia,
} from "@/app/abmin/action";

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val.toFixed(1)} ${units[idx]}`;
}

export default function MediaLibrarySection({ blobConfigured, onNotify }) {
  const [blobs, setBlobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [copiedUrl, setCopiedUrl] = useState(null);
  const [deleteUrl, setDeleteUrl] = useState(null);
  const [configured, setConfigured] = useState(blobConfigured);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    const res = await listBlobMedia();
    setLoading(false);
    setConfigured(res.configured !== false);
    if (res.success) {
      setBlobs(res.blobs || []);
    } else if (res.configured) {
      onNotify(res.error || "Failed to load media.", "error");
    }
  }, [onNotify]);

  useEffect(() => {
    if (blobConfigured) {
      loadMedia();
    }
  }, [blobConfigured, loadMedia]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await uploadBlobMedia(fd);
    setUploading(false);
    e.target.value = "";
    if (res.success) {
      onNotify(`Uploaded "${file.name}" to Vercel Blob.`);
      loadMedia();
    } else {
      onNotify(res.error || "Upload failed.", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteUrl) return;
    setLoading(true);
    const res = await deleteBlobMedia(deleteUrl);
    setLoading(false);
    if (res.success) {
      setBlobs((prev) => prev.filter((b) => b.url !== deleteUrl));
      onNotify("Media asset deleted.");
      setDeleteUrl(null);
    } else {
      onNotify(res.error || "Delete failed.", "error");
    }
  };

  const copyUrl = async (url) => {
    await navigator.clipboard?.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 1500);
  };

  const totalBytes = blobs.reduce((acc, b) => acc + (b.size || 0), 0);
  const filtered = blobs.filter((b) =>
    b.pathname.toLowerCase().includes(search.trim().toLowerCase()),
  );

  if (!configured) {
    return (
      <SectionCard
        title="Media Library (Vercel Blob)"
        description="Centralized asset storage for logos, banners, and custom posters."
      >
        <EmptyState
          icon={HardDrive}
          title="Vercel Blob is not configured"
          description="Set BLOB_READ_WRITE_TOKEN in your environment variables to enable media uploads, previews, and asset management."
        />
      </SectionCard>
    );
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title="Media Library"
        description={`${blobs.length} asset(s) • ${formatBytes(totalBytes)} used in Vercel Blob`}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadMedia}
              disabled={loading}
              className={adminBtnSecondary}
            >
              <RefreshCw
                size={13}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
            <label className={`${adminBtnPrimary} cursor-pointer`}>
              {uploading ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Upload size={13} />
              )}
              {uploading ? "Uploading..." : "Upload File"}
              <input
                type="file"
                accept="image/*,video/*,.svg,.ico"
                className="hidden"
                onChange={handleUpload}
                disabled={uploading}
              />
            </label>
          </div>
        }
      >
        <div className="relative mb-4">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter assets by filename..."
            className={`${adminInputCls} pl-9`}
          />
        </div>

        {loading && blobs.length === 0 ? (
          <div className="py-12 text-center text-xs text-zinc-500 flex items-center justify-center gap-2">
            <Loader2 size={14} className="animate-spin" /> Loading Blob assets...
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ImageIcon}
            title="No media assets found"
            description="Upload logos, favicons, OG banners, or custom posters up to 10 MB."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filtered.map((b) => {
              const isImage = /\.(png|jpe?g|webp|gif|svg|ico)$/i.test(
                b.pathname,
              );
              return (
                <div
                  key={b.url}
                  className="rounded-md border border-zinc-800 bg-zinc-950/70 overflow-hidden flex flex-col"
                >
                  <div className="h-32 bg-zinc-900 flex items-center justify-center overflow-hidden">
                    {isImage ? (
                      <img
                        src={b.url}
                        alt={b.pathname}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <StatusBadge status="neutral">Asset</StatusBadge>
                    )}
                  </div>
                  <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-zinc-200 truncate">
                        {b.pathname.split("/").pop()}
                      </p>
                      <p className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                        {formatBytes(b.size)} •{" "}
                        {new Date(b.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-zinc-800/70">
                      <button
                        type="button"
                        onClick={() => copyUrl(b.url)}
                        className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-100"
                      >
                        {copiedUrl === b.url ? (
                          <>
                            <Check size={12} className="text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy size={12} /> Copy URL
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteUrl(b.url)}
                        className="p-1 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
                        title="Delete asset"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <ConfirmDialog
        open={Boolean(deleteUrl)}
        title="Delete Media Asset"
        description="This permanently removes the file from Vercel Blob storage. Any references to its URL will break."
        confirmLabel="Delete Asset"
        loading={loading}
        onConfirm={handleDelete}
        onCancel={() => setDeleteUrl(null)}
      />
    </div>
  );
}
