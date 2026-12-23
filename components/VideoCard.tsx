"use client";

import React, { useState } from "react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import {
  Play,
  Download,
  Share2,
  Check,
  Trash2,
  Clock,
  FileUp,
  FileDown,
  Loader2,
  Film,
} from "lucide-react";
import { Video } from "@/types";
import {
  calcSavingsPercent,
  formatBytes,
  formatDuration,
  getVideoThumbnailUrl,
} from "@/lib/format";

dayjs.extend(relativeTime);

interface VideoCardProps {
  video: Video;
  layout?: "grid" | "list";
  canDelete?: boolean;
  onPlay: (video: Video) => void;
  onDownload: (video: Video) => Promise<void> | void;
  onDelete?: (video: Video) => Promise<void>;
}

export default function VideoCard({
  video,
  layout = "grid",
  canDelete = false,
  onPlay,
  onDownload,
  onDelete,
}: VideoCardProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [imgError, setImgError] = useState(false);

  const thumbnailUrl = getVideoThumbnailUrl(video.publicId);
  const savings = calcSavingsPercent(video.originalSize, video.compressedSize);

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/video/${video.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Clipboard copy failed:", err);
    }
  };

  const handleDownloadClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    try {
      await onDownload(video);
    } finally {
      setDownloading(false);
    }
  };

  const handleDeleteClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onDelete || deleting) return;
    const confirmed = window.confirm(
      `Delete "${video.title}" permanently from Nebula Vault and Cloudinary?`
    );
    if (!confirmed) return;
    setDeleting(true);
    try {
      await onDelete(video);
    } finally {
      setDeleting(false);
    }
  };

  if (layout === "list") {
    return (
      <div className="group flex flex-col sm:flex-row items-stretch sm:items-center gap-4 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
        <button
          onClick={() => onPlay(video)}
          className="relative w-full sm:w-44 aspect-video rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-900 shrink-0 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          aria-label={`Play ${video.title}`}
        >
          {thumbnailUrl && !imgError ? (
            <img
              src={thumbnailUrl}
              alt={video.title}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-400">
              <Film className="w-7 h-7" />
            </div>
          )}
          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="w-9 h-9 rounded-full bg-white text-zinc-900 flex items-center justify-center shadow-lg">
              <Play className="w-4 h-4 fill-current ml-0.5" />
            </span>
          </div>
          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white font-mono text-[10px]">
            {formatDuration(video.duration)}
          </span>
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3
              onClick={() => onPlay(video)}
              className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 truncate cursor-pointer hover:text-indigo-500"
            >
              {video.title}
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
              -{savings}%
            </span>
          </div>
          {video.description && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-1">
              {video.description}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-zinc-500 dark:text-zinc-400 font-mono">
            <span>{dayjs(video.createdAt).fromNow()}</span>
            <span>
              {formatBytes(video.originalSize)} → {formatBytes(video.compressedSize)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleShare}
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title="Copy share link"
            aria-label="Copy share link"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-500" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={handleDownloadClick}
            disabled={downloading}
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
            title="Download MP4"
            aria-label="Download MP4"
          >
            {downloading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
          </button>
          {canDelete && onDelete && (
            <button
              onClick={handleDeleteClick}
              disabled={deleting}
              className="p-2 rounded-lg text-zinc-500 hover:text-red-500 hover:bg-red-500/10 transition-colors disabled:opacity-50"
              title="Delete video"
              aria-label="Delete video"
            >
              {deleting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </button>
          )}
          <button
            onClick={() => onPlay(video)}
            className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Play
          </button>
        </div>
      </div>
    );
  }

  return (
    <article className="group flex flex-col rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden hover:border-zinc-300 dark:hover:border-zinc-700 transition-all">
      <button
        onClick={() => onPlay(video)}
        className="relative aspect-video w-full bg-zinc-100 dark:bg-zinc-900 overflow-hidden focus:outline-none"
        aria-label={`Play ${video.title}`}
      >
        {thumbnailUrl && !imgError ? (
          <img
            src={thumbnailUrl}
            alt={video.title}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-zinc-400">
            <Film className="w-9 h-9" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <span className="w-11 h-11 rounded-full bg-white text-zinc-950 flex items-center justify-center shadow-xl">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </span>
        </div>
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/80 text-white font-mono text-[11px] backdrop-blur-xs">
          <Clock className="w-3 h-3 text-zinc-300" />
          {formatDuration(video.duration)}
        </span>
      </button>

      <div className="flex-1 flex flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3
            onClick={() => onPlay(video)}
            className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 line-clamp-1 cursor-pointer hover:text-indigo-500 transition-colors"
          >
            {video.title}
          </h3>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
            -{savings}%
          </span>
        </div>

        <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-1 min-h-[1rem]">
          {video.description || "No description provided"}
        </p>

        <div className="mt-3 p-2.5 rounded-lg bg-zinc-50 dark:bg-[#18181B] border border-zinc-200/70 dark:border-zinc-800/80">
          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <FileUp className="w-3 h-3 text-zinc-400" />
              {formatBytes(video.originalSize)}
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
              <FileDown className="w-3 h-3" />
              {formatBytes(video.compressedSize)}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 mt-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${Math.max(4, savings)}%` }}
            />
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {dayjs(video.createdAt).fromNow()}
          </span>

          <div className="flex items-center gap-1">
            <button
              onClick={handleShare}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title="Copy share link"
              aria-label="Copy share link"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              onClick={handleDownloadClick}
              disabled={downloading}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
              title="Download MP4"
              aria-label="Download MP4"
            >
              {downloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
            </button>
            {canDelete && onDelete && (
              <button
                onClick={handleDeleteClick}
                disabled={deleting}
                className="p-1.5 rounded-md text-zinc-500 hover:text-red-500 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                title="Delete video"
                aria-label="Delete video"
              >
                {deleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
