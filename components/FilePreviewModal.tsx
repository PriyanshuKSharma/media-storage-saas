"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import {
  X,
  Download,
  Share2,
  Check,
  ExternalLink,
  Star,
  Globe,
  Lock,
  Folder as FolderIcon,
  FileText,
  Music,
  Archive,
  File as FileIcon,
  Pencil,
  Trash2,
  RotateCcw,
} from "lucide-react";
import { Folder, VaultItem } from "@/types";
import {
  calcSavingsPercent,
  formatBytes,
  formatDuration,
  getOptimizedVideoUrl,
} from "@/lib/format";

interface FilePreviewModalProps {
  item: VaultItem | null;
  folders: Folder[];
  isOwner: boolean;
  onClose: () => void;
  onDownload: (item: VaultItem) => void;
  onUpdate: (
    id: string,
    patch: Partial<{
      name: string;
      isStarred: boolean;
      isPublic: boolean;
      isTrashed: boolean;
      folderId: string | null;
    }>
  ) => Promise<void>;
  onDeleteForever: (item: VaultItem) => Promise<void>;
}

export default function FilePreviewModal({
  item,
  folders,
  isOwner,
  onClose,
  onDownload,
  onUpdate,
  onDeleteForever,
}: FilePreviewModalProps) {
  const [copied, setCopied] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (item) {
      setDraftName(item.name);
      setEditingName(false);
    }
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const savings = calcSavingsPercent(item.originalSize, item.compressedSize);
  const isPdf = item.mimeType.toLowerCase().includes("pdf") || item.name.toLowerCase().endsWith(".pdf");
  const videoStream =
    item.category === "video"
      ? getOptimizedVideoUrl(item.publicId, item.url)
      : item.url;

  const handleCopyShare = async () => {
    const shareUrl = `${window.location.origin}/f/${item.id}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveRename = async () => {
    const trimmed = draftName.trim();
    if (!trimmed || trimmed === item.name) {
      setEditingName(false);
      return;
    }
    setSaving(true);
    try {
      await onUpdate(item.id, { name: trimmed });
      setEditingName(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
    >
      <div
        className="w-full max-w-6xl max-h-[90vh] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] shadow-2xl overflow-hidden flex flex-col lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Media Preview Stage */}
        <div className="flex-1 min-w-0 bg-zinc-950 flex flex-col">
          <div className="h-12 px-4 border-b border-zinc-800 flex items-center justify-between text-zinc-200">
            <span className="text-xs font-mono truncate pr-4">{item.name}</span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 lg:hidden"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-[280px] sm:min-h-[420px] flex items-center justify-center p-4 overflow-hidden">
            {item.category === "video" ? (
              <video
                src={videoStream}
                controls
                autoPlay
                playsInline
                className="max-h-[72vh] w-full object-contain rounded-lg"
              />
            ) : item.category === "image" ? (
              <img
                src={item.url}
                alt={item.name}
                className="max-h-[72vh] max-w-full object-contain rounded-lg"
              />
            ) : item.category === "audio" ? (
              <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center space-y-5">
                <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center mx-auto">
                  <Music className="w-8 h-8" />
                </div>
                <p className="text-sm font-medium text-zinc-100 truncate">
                  {item.name}
                </p>
                <audio src={item.url} controls className="w-full" />
              </div>
            ) : isPdf ? (
              <iframe
                src={item.url}
                title={item.name}
                className="w-full h-[72vh] rounded-lg bg-white"
              />
            ) : (
              <div className="text-center space-y-4 p-8">
                <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center justify-center mx-auto">
                  {item.category === "archive" ? (
                    <Archive className="w-8 h-8" />
                  ) : item.category === "document" ? (
                    <FileText className="w-8 h-8" />
                  ) : (
                    <FileIcon className="w-8 h-8" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-100">{item.name}</p>
                  <p className="text-xs font-mono text-zinc-400 mt-1">
                    {item.mimeType} · {formatBytes(item.compressedSize)}
                  </p>
                </div>
                <button
                  onClick={() => onDownload(item)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download File
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Google Drive-style Inspector Drawer */}
        <div className="w-full lg:w-80 xl:w-96 border-t lg:border-t-0 lg:border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] flex flex-col max-h-[45vh] lg:max-h-full overflow-y-auto">
          <div className="hidden lg:flex h-12 px-5 border-b border-zinc-200 dark:border-zinc-800 items-center justify-between shrink-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              File Details
            </span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Close inspector"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-5 flex-1">
            {/* Title + Inline Rename */}
            <div>
              {editingName ? (
                <div className="flex items-center gap-2">
                  <input
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveRename();
                      if (e.key === "Escape") setEditingName(false);
                    }}
                    autoFocus
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-indigo-500 bg-zinc-50 dark:bg-[#18181B] text-sm focus:outline-none"
                  />
                  <button
                    onClick={handleSaveRename}
                    disabled={saving}
                    className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold break-words leading-snug">
                    {item.name}
                  </h3>
                  {isOwner && !item.isTrashed && (
                    <button
                      onClick={() => setEditingName(true)}
                      className="p-1 rounded text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 shrink-0"
                      title="Rename file"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
              {item.description && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                  {item.description}
                </p>
              )}
            </div>

            {/* Quick Action Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onDownload(item)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
              <button
                onClick={handleCopyShare}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    Link Copied
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    Copy Link
                  </>
                )}
              </button>
            </div>

            {/* Owner Controls: Star, Visibility, Folder */}
            {isOwner && (
              <div className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-500">Starred</span>
                  <button
                    onClick={() =>
                      onUpdate(item.id, { isStarred: !item.isStarred })
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      item.isStarred
                        ? "border-amber-500/40 bg-amber-500/10 text-amber-500"
                        : "border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                    }`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        item.isStarred ? "fill-current" : ""
                      }`}
                    />
                    {item.isStarred ? "Starred" : "Add Star"}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-500">Access</span>
                  <button
                    onClick={() =>
                      onUpdate(item.id, { isPublic: !item.isPublic })
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      item.isPublic
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "border-zinc-200 dark:border-zinc-800 text-zinc-500"
                    }`}
                  >
                    {item.isPublic ? (
                      <>
                        <Globe className="w-3.5 h-3.5" />
                        Global Public
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        Private
                      </>
                    )}
                  </button>
                </div>

                {!item.isTrashed && (
                  <div className="space-y-1.5">
                    <label className="text-xs text-zinc-500 flex items-center gap-1.5">
                      <FolderIcon className="w-3.5 h-3.5" />
                      Location
                    </label>
                    <select
                      value={item.folderId ?? ""}
                      onChange={(e) =>
                        onUpdate(item.id, {
                          folderId: e.target.value || null,
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                    >
                      <option value="">Global Drive (Root)</option>
                      {folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Metadata Table */}
            <div className="space-y-2.5 pt-4 border-t border-zinc-200 dark:border-zinc-800 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-500">Type</span>
                <span className="font-mono capitalize">{item.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Size</span>
                <span className="font-mono tabular-nums">
                  {formatBytes(item.compressedSize)}
                  {savings > 0 && (
                    <span className="ml-1.5 text-emerald-500">(-{savings}%)</span>
                  )}
                </span>
              </div>
              {item.duration > 0 && (
                <div className="flex justify-between">
                  <span className="text-zinc-500">Duration</span>
                  <span className="font-mono tabular-nums">
                    {formatDuration(item.duration)}
                  </span>
                </div>
              )}
              {item.width && item.height && (
                <div className="flex justify-between">
                  <span className="text-zinc-500">Resolution</span>
                  <span className="font-mono tabular-nums">
                    {item.width} × {item.height}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-zinc-500">Downloads</span>
                <span className="font-mono tabular-nums">{item.downloads}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Uploaded</span>
                <span className="font-mono">
                  {dayjs(item.createdAt).format("MMM D, YYYY")}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
              <Link
                href={`/f/${item.id}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Public Page
              </Link>

              {isOwner &&
                (item.isTrashed ? (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onUpdate(item.id, { isTrashed: false })}
                      className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restore
                    </button>
                    <button
                      onClick={() => onDeleteForever(item)}
                      className="inline-flex items-center gap-1 text-xs text-red-500 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => onUpdate(item.id, { isTrashed: true })}
                    className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Move to Trash
                  </button>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
