"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { useUser } from "@clerk/nextjs";
import {
  Search,
  Upload,
  LayoutGrid,
  List,
  Film,
  HardDrive,
  TrendingDown,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import VideoCard from "@/components/VideoCard";
import VideoPlayerModal from "@/components/VideoPlayerModal";
import { Video } from "@/types";
import {
  calcSavingsPercent,
  formatBytes,
  getOptimizedVideoUrl,
} from "@/lib/format";

type SortKey = "newest" | "oldest" | "savings" | "duration";

export default function HomePage() {
  const { user } = useUser();
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("newest");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [mineOnly, setMineOnly] = useState(false);
  const [activeVideo, setActiveVideo] = useState<Video | null>(null);

  const fetchVideos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get<Video[]>("/api/videos", {
        params: mineOnly ? { mine: "true" } : undefined,
      });
      if (Array.isArray(response.data)) {
        setVideos(response.data);
      } else {
        throw new Error("Unexpected response format");
      }
    } catch (err) {
      console.error(err);
      setError("Could not load videos. Verify your database connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [mineOnly]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? videos.filter(
          (v) =>
            v.title.toLowerCase().includes(q) ||
            (v.description ?? "").toLowerCase().includes(q)
        )
      : [...videos];

    list.sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === "savings") {
        return (
          calcSavingsPercent(b.originalSize, b.compressedSize) -
          calcSavingsPercent(a.originalSize, a.compressedSize)
        );
      }
      if (sortBy === "duration") {
        return b.duration - a.duration;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return list;
  }, [videos, search, sortBy]);

  const stats = useMemo(() => {
    let totalOriginal = 0;
    let totalCompressed = 0;
    for (const v of videos) {
      totalOriginal += Number(v.originalSize) || 0;
      totalCompressed += Number(v.compressedSize) || 0;
    }
    const avgSavings = calcSavingsPercent(totalOriginal, totalCompressed);
    return {
      count: videos.length,
      totalOriginal,
      totalCompressed,
      avgSavings,
    };
  }, [videos]);

  const handleDownload = useCallback(async (video: Video) => {
    const url = getOptimizedVideoUrl(video.publicId, video.url);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `${video.title.replace(/[^a-z0-9-_]+/gi, "_") || "video"}.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }, []);

  const handleDelete = useCallback(async (video: Video) => {
    await axios.delete(`/api/videos/${video.id}`);
    setVideos((prev) => prev.filter((item) => item.id !== video.id));
    setActiveVideo((prev) => (prev?.id === video.id ? null : prev));
  }, []);

  return (
    <div className="space-y-6">
      {/* KPI Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Total Assets</span>
            <Film className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono tracking-tight">
            {stats.count}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Indexed cloud videos ready to stream
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Storage Footprint</span>
            <HardDrive className="w-4 h-4 text-zinc-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono tracking-tight">
            {formatBytes(stats.totalCompressed)}
          </p>
          <p className="mt-1 text-xs text-zinc-500 font-mono">
            Down from {formatBytes(stats.totalOriginal)} raw
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Bandwidth Saved</span>
            <TrendingDown className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono tracking-tight text-emerald-600 dark:text-emerald-400">
            {stats.avgSavings}%
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Average Cloudinary auto-quality compression
          </p>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter videos by title or description..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user && (
            <button
              onClick={() => setMineOnly((v) => !v)}
              className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                mineOnly
                  ? "border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#11114] text-zinc-600 dark:text-zinc-300"
              }`}
            >
              {mineOnly ? "My Uploads" : "All Uploads"}
            </button>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs font-medium text-zinc-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            aria-label="Sort videos"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="savings">Highest savings</option>
            <option value="duration">Longest duration</option>
          </select>

          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-0.5">
            <button
              onClick={() => setLayout("grid")}
              className={`p-1.5 rounded-md transition-colors ${
                layout === "grid"
                  ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setLayout("list")}
              className={`p-1.5 rounded-md transition-colors ${
                layout === "list"
                  ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              }`}
              aria-label="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <Link
            href="/video-upload"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Video
          </Link>
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden animate-pulse"
            >
              <div className="aspect-video bg-zinc-200 dark:bg-zinc-800/70" />
              <div className="p-4 space-y-3">
                <div className="h-4 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-3 w-1/2 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800/60" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                Unable to load media library
              </p>
              <p className="text-xs text-zinc-500 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={fetchVideos}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 bg-white dark:bg-[#111114] py-16 px-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto">
            <Film className="w-6 h-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold">
            {search ? "No matching videos" : "Your media library is empty"}
          </h2>
          <p className="mt-1.5 text-sm text-zinc-500 max-w-sm mx-auto">
            {search
              ? "Try a different search keyword or clear your active filter."
              : "Upload your first video to compress it automatically on Cloudinary and generate a shareable link."}
          </p>
          {!search && (
            <Link
              href="/video-upload"
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
            >
              <Upload className="w-4 h-4" />
              Upload Video
            </Link>
          )}
        </div>
      ) : layout === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredVideos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              layout="grid"
              canDelete={Boolean(user && user.id === video.userId)}
              onPlay={setActiveVideo}
              onDownload={handleDownload}
              onDelete={handleDelete}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredVideos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              layout="list"
              canDelete={Boolean(user && user.id === video.userId)}
              onPlay={setActiveVideo}
              onDownload={handleDownload}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <VideoPlayerModal
        video={activeVideo}
        onClose={() => setActiveVideo(null)}
        onDownload={handleDownload}
      />
    </div>
  );
}
