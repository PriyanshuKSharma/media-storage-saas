"use client";

import React, { useEffect, useState } from "react";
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
} from "lucide-react";
import { VaultItem } from "@/types";
import { formatBytes } from "@/lib/format";

dayjs.extend(relativeTime);

export default function ActivityPage() {
  const [items, setItems] = useState<VaultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "public" | "starred">("all");

  useEffect(() => {
    axios
      .get<{ items: VaultItem[] }>("/api/drive", {
        params: { view: "recent", sort: "newest" },
      })
      .then((res) => setItems(res.data.items || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((it) => {
    if (filter === "public") return it.isPublic;
    if (filter === "starred") return it.isStarred;
    return true;
  });

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-indigo-500">
            Audit & Telemetry
          </p>
          <h2 className="text-xl font-semibold tracking-tight mt-0.5">
            Vault Activity Log
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Chronological feed of asset uploads, global shares, and download
            activity across Nebula Vault.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-0.5 self-start sm:self-auto">
          {(["all", "public", "starred"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                filter === tab
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
        {loading ? (
          <div className="p-8 text-xs text-zinc-500">Loading activity...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ActivityIcon className="w-7 h-7 text-zinc-400 mx-auto" />
            <p className="text-sm font-medium">No recent activity</p>
            <p className="text-xs text-zinc-500">
              Upload or import files into Global Drive to populate your audit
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
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0 mt-0.5">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium truncate">
                      {item.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] font-mono text-zinc-500">
                      <span className="capitalize">{item.category}</span>
                      <span>{formatBytes(item.compressedSize)}</span>
                      <span className="inline-flex items-center gap-1">
                        {item.isPublic ? (
                          <>
                            <Globe className="w-3 h-3 text-emerald-500" />
                            Global
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" />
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

                <div className="flex items-center gap-4 shrink-0 text-xs">
                  <span className="font-mono text-[11px] text-zinc-500">
                    {dayjs(item.createdAt).fromNow()}
                  </span>
                  {item.isPublic && (
                    <Link
                      href={`/f/${item.id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                    >
                      Open
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
