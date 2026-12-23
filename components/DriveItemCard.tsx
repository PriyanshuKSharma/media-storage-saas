"use client";

import React, { useState } from "react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import {
  Film,
  Image as ImageIcon,
  FileText,
  Music,
  Archive,
  File as FileIcon,
  Star,
  Share2,
  Check,
  Download,
  Trash2,
  RotateCcw,
  Globe,
  Lock,
  Play,
  Loader2,
  Copy,
} from "lucide-react";
import { VaultItem } from "@/types";
import {
  calcSavingsPercent,
  formatBytes,
  formatDuration,
  getImageThumbnailUrl,
  getVideoThumbnailUrl,
} from "@/lib/format";

dayjs.extend(relativeTime);

interface DriveItemCardProps {
  item: VaultItem;
  layout: "grid" | "list";
  isOwner: boolean;
  onOpen: (item: VaultItem) => void;
  onDownload: (item: VaultItem) => Promise<void> | void;
  onToggleStar: (item: VaultItem) => Promise<void>;
  onTrashToggle: (item: VaultItem) => Promise<void>;
  onDeleteForever?: (item: VaultItem) => Promise<void>;
  selected?: boolean;
  onToggleSelect?: (item: VaultItem) => void;
  onDuplicate?: (item: VaultItem) => Promise<void>;
  onTogglePublic?: (item: VaultItem) => Promise<void>;
  onShare?: (item: VaultItem) => void;
}

function CategoryIcon({
  category,
  className = "w-5 h-5",
}: {
  category: string;
  className?: string;
}) {
  if (category === "video") return <Film className={className} />;
  if (category === "image") return <ImageIcon className={className} />;
  if (category === "audio") return <Music className={className} />;
  if (category === "archive") return <Archive className={className} />;
  if (category === "document") return <FileText className={className} />;
  return <FileIcon className={className} />;
}

export default function DriveItemCard({
  item,
  layout,
  isOwner,
  onOpen,
  onDownload,
  onToggleStar,
  onTrashToggle,
  onDeleteForever,
  selected = false,
  onToggleSelect,
  onDuplicate,
  onTogglePublic,
  onShare,
}: DriveItemCardProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [imgError, setImgError] = useState(false);

  const savings = calcSavingsPercent(item.originalSize, item.compressedSize);
  const thumbUrl =
    item.category === "video"
      ? getVideoThumbnailUrl(item.publicId)
      : item.category === "image"
      ? getImageThumbnailUrl(item.publicId, item.url)
      : "";

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onShare) {
      onShare(item);
      return;
    }
    const url = `${window.location.origin}/f/${item.id}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    try {
      await onDownload(item);
    } finally {
      setDownloading(false);
    }
  };

  if (layout === "list") {
    return (
      <div
        onClick={() => onOpen(item)}
        className={`group cursor-pointer grid grid-cols-12 items-center gap-3 px-4 py-2.5 rounded-xl border transition-colors ${selected ? "border-indigo-500 bg-indigo-500/10" : "border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-[#111114] hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50/70 dark:hover:bg-[#16161A]"}`}
      >
        <div className="col-span-6 sm:col-span-5 flex items-center gap-2.5 min-w-0">
          {onToggleSelect && (
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggleSelect(item)}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Select ${item.name}`}
              className="h-3.5 w-3.5 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 focus:ring-indigo-500 shrink-0"
            />
          )}
          <div className="w-9 h-9 rounded-lg overflow-hidden bg-zinc-100 dark:bg-[#18181B] border border-zinc-200/70 dark:border-zinc-800 flex items-center justify-center shrink-0 text-zinc-500">
            {thumbUrl && !imgError ? (
              <img
                src={thumbUrl}
                alt={item.name}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <CategoryIcon category={item.category} className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {item.name}
            </p>
            <p className="text-[11px] font-mono text-zinc-500 capitalize">
              {item.category}
              {item.duration > 0 ? ` · ${formatDuration(item.duration)}` : ""}
            </p>
          </div>
        </div>

        <div className="hidden sm:flex col-span-2 items-center gap-1.5 text-xs text-zinc-500">
          {item.isPublic ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              <Globe className="w-3 h-3" />
              Global
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-500">
              <Lock className="w-3 h-3" />
              Private
            </span>
          )}
        </div>

        <div className="col-span-3 sm:col-span-2 text-xs font-mono tabular-nums text-zinc-600 dark:text-zinc-400">
          {formatBytes(item.compressedSize)}
          {savings > 0 && (
            <span className="ml-1.5 text-[10px] text-emerald-600 dark:text-emerald-400">
              -{savings}%
            </span>
          )}
        </div>

        <div className="hidden md:block col-span-1 text-[11px] text-zinc-500 truncate">
          {dayjs(item.createdAt).fromNow()}
        </div>

        <div
          className="col-span-3 sm:col-span-2 flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          {isOwner && !item.isTrashed && (
            <button
              onClick={() => onToggleStar(item)}
              className={`p-1.5 rounded-md transition-colors ${
                item.isStarred
                  ? "text-amber-500"
                  : "text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
              }`}
              title={item.isStarred ? "Unstar" : "Star"}
            >
              <Star
                className={`w-3.5 h-3.5 ${item.isStarred ? "fill-current" : ""}`}
              />
            </button>
          )}
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            title="Share & permissions"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
          </button>
          {isOwner && !item.isTrashed && onDuplicate && (
            <button
              onClick={() => onDuplicate(item)}
              className="p-1.5 rounded-md text-zinc-400 hover:text-indigo-500 hover:bg-indigo-500/10"
              title="Make a copy"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}
          {isOwner && !item.isTrashed && onTogglePublic && (
            <button
              onClick={() => onTogglePublic(item)}
              className="p-1.5 rounded-md text-zinc-400 hover:text-emerald-500 hover:bg-emerald-500/10"
              title={item.isPublic ? "Switch to Private" : "Share to Global Drive"}
            >
              {item.isPublic ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            </button>
          )}
          <button
            onClick={handleDownloadClick}
            disabled={downloading}
            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            title="Download"
          >
            {downloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
          </button>
          {isOwner &&
            (item.isTrashed ? (
              <>
                <button
                  onClick={() => onTrashToggle(item)}
                  className="p-1.5 rounded-md text-emerald-500 hover:bg-emerald-500/10"
                  title="Restore"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                {onDeleteForever && (
                  <button
                    onClick={() => onDeleteForever(item)}
                    className="p-1.5 rounded-md text-red-500 hover:bg-red-500/10"
                    title="Delete permanently"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            ) : (
              <button
                onClick={() => onTrashToggle(item)}
                className="p-1.5 rounded-md text-zinc-400 hover:text-red-500 hover:bg-red-500/10"
                title="Move to trash"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            ))}
        </div>
      </div>
    );
  }

  return (
    <article
      onClick={() => onOpen(item)}
      className={`group cursor-pointer flex flex-col rounded-xl border bg-white dark:bg-[#111114] overflow-hidden transition-all ${selected ? "border-indigo-500 ring-2 ring-indigo-500/25" : "border-zinc-200/90 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"}`}
    >
      {/* Visual Preview Surface */}
      <div className="relative aspect-[16/10] w-full bg-zinc-100 dark:bg-[#18181B] overflow-hidden flex items-center justify-center">
        {thumbUrl && !imgError ? (
          <img
            src={thumbUrl}
            alt={item.name}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-zinc-400">
            <div className="w-12 h-12 rounded-xl border border-zinc-200 dark:border-zinc-700/80 bg-white dark:bg-[#111114] flex items-center justify-center">
              <CategoryIcon category={item.category} className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider">
              {item.category}
            </span>
          </div>
        )}

        {item.category === "video" && (
          <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="w-10 h-10 rounded-full bg-white text-zinc-950 flex items-center justify-center shadow-lg">
              <Play className="w-4 h-4 fill-current ml-0.5" />
            </span>
          </div>
        )}

        {/* Top Left Visibility Badge */}
        {onToggleSelect && (
          <label
            onClick={(e) => e.stopPropagation()}
            className={`absolute top-2 right-2 z-20 inline-flex items-center justify-center w-6 h-6 rounded-md bg-black/65 backdrop-blur-xs cursor-pointer transition-opacity ${
              selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          >
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggleSelect(item)}
              aria-label={`Select ${item.name}`}
              className="h-3.5 w-3.5 rounded border-white/40 text-indigo-500 focus:ring-0"
            />
          </label>
        )}
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-mono backdrop-blur-xs">
          {item.isPublic ? (
            <>
              <Globe className="w-2.5 h-2.5 text-emerald-400" />
              Global
            </>
          ) : (
            <>
              <Lock className="w-2.5 h-2.5 text-zinc-300" />
              Private
            </>
          )}
        </span>

        {/* Top Right Star */}
        {isOwner && !item.isTrashed && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleStar(item);
            }}
            className={`absolute top-2 right-2 p-1.5 rounded-md bg-black/55 backdrop-blur-xs transition-opacity ${
              item.isStarred
                ? "text-amber-400 opacity-100"
                : "text-white/75 opacity-0 group-hover:opacity-100 hover:text-white"
            }`}
            title={item.isStarred ? "Unstar" : "Star"}
          >
            <Star
              className={`w-3.5 h-3.5 ${item.isStarred ? "fill-current" : ""}`}
            />
          </button>
        )}

        {/* Bottom Right Duration or Savings */}
        {item.duration > 0 ? (
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-white font-mono text-[10px]">
            {formatDuration(item.duration)}
          </span>
        ) : savings > 0 ? (
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-emerald-600/90 text-white font-mono text-[10px]">
            -{savings}%
          </span>
        ) : null}
      </div>

      {/* Card Footer */}
      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {item.name}
            </h3>
            {savings > 0 && item.duration > 0 && (
              <span className="text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                -{savings}%
              </span>
            )}
          </div>
          <p className="text-[11px] font-mono text-zinc-500 mt-0.5 tabular-nums">
            {formatBytes(item.compressedSize)} · {dayjs(item.createdAt).fromNow()}
          </p>
        </div>

        <div
          className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
            {item.category}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={handleCopy}
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              title="Share & permissions"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
            </button>
            {isOwner && !item.isTrashed && onDuplicate && (
              <button
                onClick={() => onDuplicate(item)}
                className="p-1.5 rounded-md text-zinc-400 hover:text-indigo-500 hover:bg-indigo-500/10"
                title="Make a copy"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            )}
            {isOwner && !item.isTrashed && onTogglePublic && (
              <button
                onClick={() => onTogglePublic(item)}
                className="p-1.5 rounded-md text-zinc-400 hover:text-emerald-500 hover:bg-emerald-500/10"
                title={item.isPublic ? "Switch to Private" : "Share to Global Drive"}
              >
                {item.isPublic ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              onClick={handleDownloadClick}
              disabled={downloading}
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              title="Download"
            >
              {downloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
            </button>
            {isOwner &&
              (item.isTrashed ? (
                <>
                  <button
                    onClick={() => onTrashToggle(item)}
                    className="p-1.5 rounded-md text-emerald-500 hover:bg-emerald-500/10"
                    title="Restore"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  {onDeleteForever && (
                    <button
                      onClick={() => onDeleteForever(item)}
                      className="p-1.5 rounded-md text-red-500 hover:bg-red-500/10"
                      title="Delete permanently"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              ) : (
                <button
                  onClick={() => onTrashToggle(item)}
                  className="p-1.5 rounded-md text-zinc-400 hover:text-red-500 hover:bg-red-500/10"
                  title="Move to trash"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              ))}
          </div>
        </div>
      </div>
    </article>
  );
}
