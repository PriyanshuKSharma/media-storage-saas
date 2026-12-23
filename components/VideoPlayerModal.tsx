"use client";

import React, { useEffect, useState } from "react";
import { X, Download, Share2, Check, ExternalLink, Clock, HardDrive } from "lucide-react";
import Link from "next/link";
import { Video } from "@/types";
import {
  calcSavingsPercent,
  formatBytes,
  formatDuration,
  getOptimizedVideoUrl,
} from "@/lib/format";

interface VideoPlayerModalProps {
  video: Video | null;
  onClose: () => void;
  onDownload: (video: Video) => void;
}

export default function VideoPlayerModal({
  video,
  onClose,
  onDownload,
}: VideoPlayerModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!video) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [video, onClose]);

  if (!video) return null;

  const streamUrl = getOptimizedVideoUrl(video.publicId, video.url);
  const savings = calcSavingsPercent(video.originalSize, video.compressedSize);

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/video/${video.id}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={video.title}
    >
      <div
        className="w-full max-w-4xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
          <div className="min-w-0 pr-4">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              {video.title}
            </h2>
            {video.description && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                {video.description}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label="Close player"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-black aspect-video w-full">
          <video
            src={streamUrl}
            controls
            autoPlay
            playsInline
            className="w-full h-full object-contain"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 bg-zinc-50 dark:bg-[#18181B]/60 border-t border-zinc-200 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-600 dark:text-zinc-400 font-mono">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-zinc-400" />
              {formatDuration(video.duration)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-zinc-400" />
              {formatBytes(video.originalSize)} → {formatBytes(video.compressedSize)}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold">
              -{savings}% saved
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/video/${video.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Watch Page
            </Link>
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  Share
                </>
              )}
            </button>
            <button
              onClick={() => onDownload(video)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download MP4
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
