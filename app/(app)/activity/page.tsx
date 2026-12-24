"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import axios from "axios";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import {
  Activity as ActivityIcon,
  Upload,
  Globe,
  Lock,
  Star,
  Download,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Music,
  Archive,
  File as FileIcon,
} from "lucide-react";
import { VaultItem } from "@/types";
import { formatBytes } from "@/lib/format";

dayjs.extend(relativeTime);

function getCategoryIcon(category: string) {
  switch (category) {
    case "video":
      return <Film className="w-4 h-4 text-indigo-400" />;
    case "image":
      return <ImageIcon className="w-4 h-4 text-emerald-400" />;
    case "document":
      return <FileText className="w-4 h-4 text-amber-400" />;
    case "audio":
      return <Music className="w-4 h-4 text-sky-400" />;
    case "archive":
      return <Archive className="w-4 h-4 text-zinc-400" />;
    default:
      return <FileIcon className="w-4 h-4 text-indigo-400" />;
  }
}

export default function ActivityPage() {
  const [items, setItems] = useState<VaultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "public" | "private" | "starred">("all");

  useEffect(() => {
    axios
      .get<{ items: VaultItem[] }>("/api/drive", {
        params: { view: "recent", sort: "newest" },
      })
      .then((res) => setItems(res.data.items || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (filter === "public") return it.isPublic;
      if (filter === "private") return !it.isPublic;
      if (filter === "starred") return it.isStarred;
      return true;
    });
  }, [items, filter]);

  const metrics = useMemo(() => {
    const publicCount = items.filter((i) => i.isPublic).length;
    const privateCount = items.length - publicCount;
    const totalDownloads = items.reduce((sum, i) => sum + (Number(i.downloads) || 0), 0);
    return { total: items.length, publicCount, privateCount, totalDownloads };
  }, [items]);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
            Audit &amp; Telemetry
          </p>
          <h2 className="text-2xl font-semibold tracking-tight mt-0.5">
            Vault Activity Log
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Chronological feed of asset uploads, privacy states, shares, and
            download activity across Nebula Vault.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-1 self-start sm:self-auto shadow-xs">
          {(["all", "public", "private", "starred"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                filter === tab
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Recent Events
            </p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums">
              {metrics.total}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 flex items-center justify-center">
            <Upload className="w-4 h-4" />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Private Assets
            </p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums">
              {metrics.privateCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-500 dark:text-amber-400 flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Public Shared
            </p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums">
              {metrics.publicCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 flex items-center justify-center">
            <Globe className="w-4 h-4" />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Total Downloads
            </p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums">
              {metrics.totalDownloads}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-sky-500/10 text-sky-500 dark:text-sky-400 flex items-center justify-center">
            <Download className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Activity Feed */}
      <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between">
          <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Activity Stream
          </span>
          <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
            {filtered.length} {filtered.length === 1 ? "item" : "items"}
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-zinc-500 dark:text-zinc-400">
            Loading activity telemetry...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ActivityIcon className="w-7 h-7 text-zinc-400 mx-auto" />
            <p className="text-sm font-medium">No matching activity</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Upload or import files into Nebula Vault to populate your audit
              feed.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50/70 dark:hover:bg-[#16161A] transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/15 flex items-center justify-center shrink-0 mt-0.5">
                    {getCategoryIcon(item.category)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate text-zinc-900 dark:text-zinc-100">
                      {item.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5 mt-1.5 text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                      <span className="capitalize">{item.category}</span>
                      <span className="text-zinc-400 dark:text-zinc-600">·</span>
                      <span>{formatBytes(item.compressedSize)}</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          item.isPublic
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                            : "bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800"
                        }`}
                      >
                        {item.isPublic ? (
                          <>
                            <Globe className="w-2.5 h-2.5" />
                            Global
                          </>
                        ) : (
                          <>
                            <Lock className="w-2.5 h-2.5" />
                            Private
                          </>
                        )}
                      </span>
                      {item.isStarred && (
                        <span className="inline-flex items-center gap-1 text-amber-500">
                          <Star className="w-3 h-3 fill-current" />
                          Starred
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Download className="w-3 h-3" />
                        {item.downloads}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0 text-xs sm:pl-4">
                  <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    {dayjs(item.createdAt).fromNow()}
                  </span>
                  <Link
                    href={item.isPublic ? `/f/${item.id}` : "/home?view=my-drive"}
                    target={item.isPublic ? "_blank" : undefined}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 font-medium transition-colors"
                  >
                    {item.isPublic ? "Open" : "View in Drive"}
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
