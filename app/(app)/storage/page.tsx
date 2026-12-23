"use client";

import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  HardDrive,
  TrendingDown,
  DollarSign,
  Sliders,
  Check,
  Film,
  Image as ImageIcon,
  FileText,
  Music,
  Archive,
  File as FileIcon,
  Trash2,
} from "lucide-react";
import { useUser } from "@clerk/nextjs";
import { DriveStats, VaultItem } from "@/types";
import { formatBytes } from "@/lib/format";

const USD_TO_INR = 84;

const plans = [
  {
    name: "Personal Vault",
    quota: "25 GB",
    usdMonth: 0,
    tagline: "Free global drive for creators and students",
    features: [
      "25 GB edge cloud storage",
      "Direct signed uploads up to 100 MB",
      "Public /f/[id] shareable watch & file links",
      "AI-cropped Social Share Studio (8 presets)",
    ],
    current: true,
  },
  {
    name: "Pro Vault",
    quota: "500 GB",
    usdMonth: 6,
    tagline: "High-efficiency media archive for power users",
    features: [
      "500 GB optimized storage + auto-MP4 transcoding",
      "Priority CDN egress & custom folder permissions",
      "Advanced FinOps cost & compression telemetry",
      "30-day trash recovery & version retention",
    ],
    current: false,
  },
  {
    name: "Global Team",
    quota: "5 TB",
    usdMonth: 24,
    tagline: "Shared organization drive with FinOps guardrails",
    features: [
      "5 TB pooled storage across global workspaces",
      "Role-based access controls & audit trails",
      "Zero-egress-fee optimization alerts",
      "Dedicated SLA & API webhook automation",
    ],
    current: false,
  },
];

export default function StorageFinOpsPage() {
  const { user } = useUser();
  const [items, setItems] = useState<VaultItem[]>([]);
  const [stats, setStats] = useState<DriveStats>({
    totalFiles: 0,
    totalFolders: 0,
    totalOriginalBytes: 0,
    totalCompressedBytes: 0,
    averageSavings: 0,
    quotaBytes: 25 * 1024 * 1024 * 1024,
  });
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");

  // Interactive FinOps Simulator (inspired by Nebula Command Centre)
  const [simStorageGb, setSimStorageGb] = useState(250);
  const [simBandwidthGb, setSimBandwidthGb] = useState(500);
  const [simCompressionPct, setSimCompressionPct] = useState(65);

  const loadStorage = async () => {
    setLoading(true);
    try {
      const res = await axios.get<{ items: VaultItem[]; stats: DriveStats }>(
        "/api/drive",
        { params: { view: "global", sort: "size" } }
      );
      setItems(res.data.items || []);
      if (res.data.stats) setStats(res.data.stats);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStorage();
  }, []);

  const formatMoney = (usd: number) => {
    if (currency === "INR") {
      return `₹${Math.round(usd * USD_TO_INR).toLocaleString("en-IN")}`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const breakdown = useMemo(() => {
    const map: Record<string, { label: string; bytes: number; count: number }> = {
      video: { label: "Videos", bytes: 0, count: 0 },
      image: { label: "Images", bytes: 0, count: 0 },
      document: { label: "Documents & PDFs", bytes: 0, count: 0 },
      audio: { label: "Audio", bytes: 0, count: 0 },
      archive: { label: "Archives", bytes: 0, count: 0 },
      other: { label: "Other", bytes: 0, count: 0 },
    };
    for (const item of items) {
      const key = map[item.category] ? item.category : "other";
      map[key].bytes += Number(item.compressedSize) || 0;
      map[key].count += 1;
    }
    return Object.entries(map).map(([key, val]) => ({ key, ...val }));
  }, [items]);

  // Simulated FinOps math ($0.023/GB storage + $0.08/GB egress typical cloud baseline)
  const rawMonthlyCost = simStorageGb * 0.023 + simBandwidthGb * 0.08;
  const effectiveFactor = 1 - simCompressionPct / 100;
  const optimizedMonthlyCost = rawMonthlyCost * effectiveFactor;
  const monthlySavings = Math.max(0, rawMonthlyCost - optimizedMonthlyCost);

  const handleTrashLargeItem = async (item: VaultItem) => {
    await axios.patch(`/api/drive/${item.id}`, { isTrashed: true });
    await loadStorage();
  };

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Storage & FinOps Costing
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Live cloud storage footprint, compression savings telemetry, and
            capacity cost modeling for Nebula Vault.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-0.5 self-start sm:self-auto">
          {(["USD", "INR"] as const).map((curr) => (
            <button
              key={curr}
              onClick={() => setCurrency(curr)}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium transition-colors ${
                currency === curr
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              }`}
            >
              {curr}
            </button>
          ))}
        </div>
      </div>

      {/* Live Storage Usage + Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-500">
              Current Vault Footprint
            </span>
            <HardDrive className="w-4 h-4 text-indigo-500" />
          </div>

          <div>
            <p className="text-3xl font-semibold font-mono tabular-nums tracking-tight">
              {formatBytes(stats.totalCompressedBytes)}
            </p>
            <p className="text-xs text-zinc-500 mt-1 font-mono tabular-nums">
              of {formatBytes(stats.quotaBytes)} quota · Raw input{" "}
              {formatBytes(stats.totalOriginalBytes)}
            </p>
          </div>

          <div className="space-y-3 pt-2 border-t border-zinc-200/80 dark:border-zinc-800">
            {breakdown.map((row) => {
              const pct =
                stats.totalCompressedBytes > 0
                  ? Math.round((row.bytes / stats.totalCompressedBytes) * 100)
                  : 0;
              return (
                <div key={row.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                      {row.key === "video" && <Film className="w-3.5 h-3.5 text-indigo-500" />}
                      {row.key === "image" && <ImageIcon className="w-3.5 h-3.5 text-emerald-500" />}
                      {row.key === "document" && <FileText className="w-3.5 h-3.5 text-amber-500" />}
                      {row.key === "audio" && <Music className="w-3.5 h-3.5 text-sky-500" />}
                      {row.key === "archive" && <Archive className="w-3.5 h-3.5 text-zinc-400" />}
                      {row.key === "other" && <FileIcon className="w-3.5 h-3.5 text-zinc-400" />}
                      {row.label}
                      <span className="text-[11px] font-mono text-zinc-400">
                        ({row.count})
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-zinc-500">
                      {formatBytes(row.bytes)}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* FinOps Cost Simulator */}
        <div className="lg:col-span-7 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-500" />
                FinOps Storage & Egress Cost Simulator
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Model monthly cloud object storage + CDN egress costs with
                automatic media compression.
              </p>
            </div>
            <DollarSign className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] p-3.5">
              <p className="text-[11px] font-mono text-zinc-500">
                UNCOMPRESSED
              </p>
              <p className="mt-1 text-xl font-semibold font-mono tabular-nums line-through text-zinc-400">
                {formatMoney(rawMonthlyCost)}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] p-3.5">
              <p className="text-[11px] font-mono text-zinc-500">
                NEBULA OPTIMIZED
              </p>
              <p className="mt-1 text-xl font-semibold font-mono tabular-nums">
                {formatMoney(optimizedMonthlyCost)}
                <span className="text-xs font-normal text-zinc-500">/mo</span>
              </p>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
              <p className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <TrendingDown className="w-3 h-3" />
                MONTHLY SAVINGS
              </p>
              <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatMoney(monthlySavings)}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-zinc-600 dark:text-zinc-400">
                  Raw Storage Volume
                </span>
                <span className="font-mono font-medium tabular-nums">
                  {simStorageGb} GB
                </span>
              </div>
              <input
                type="range"
                min={25}
                max={5000}
                step={25}
                value={simStorageGb}
                onChange={(e) => setSimStorageGb(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-zinc-600 dark:text-zinc-400">
                  Monthly Global CDN Bandwidth
                </span>
                <span className="font-mono font-medium tabular-nums">
                  {simBandwidthGb} GB
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={10000}
                step={50}
                value={simBandwidthGb}
                onChange={(e) => setSimBandwidthGb(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-zinc-600 dark:text-zinc-400">
                  Average Media Compression Ratio
                </span>
                <span className="font-mono font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                  {simCompressionPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={85}
                step={5}
                value={simCompressionPct}
                onChange={(e) => setSimCompressionPct(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Transparent Storage Tiers */}
      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold">Nebula Vault Storage Plans</h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Predictable personal and global team capacity tiers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl border p-6 flex flex-col justify-between ${
                plan.current
                  ? "border-indigo-500/60 bg-white dark:bg-[#111114]"
                  : "border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{plan.name}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                    {plan.quota}
                  </span>
                </div>
                <p className="mt-3 text-3xl font-semibold font-mono tabular-nums">
                  {plan.usdMonth === 0 ? "Free" : formatMoney(plan.usdMonth)}
                  {plan.usdMonth > 0 && (
                    <span className="text-xs font-normal text-zinc-500">
                      /mo
                    </span>
                  )}
                </p>
                <p className="mt-1.5 text-xs text-zinc-500">{plan.tagline}</p>

                <ul className="mt-5 space-y-2.5 text-xs text-zinc-600 dark:text-zinc-300">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <span
                  className={`block w-full text-center py-2 rounded-lg text-xs font-medium ${
                    plan.current
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                      : "border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
                  }`}
                >
                  {plan.current ? "Active Workspace Tier" : "Enterprise Ready"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Largest Files Cleanup Manager */}
      <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Largest Files</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Review heavy assets consuming the most cloud storage.
            </p>
          </div>
          <span className="text-xs font-mono text-zinc-500">
            Top {Math.min(8, items.length)}
          </span>
        </div>

        {loading ? (
          <div className="p-6 text-xs text-zinc-500">Calculating storage...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500">
            No files in Nebula Vault yet. Upload assets in Global Drive to see
            live storage analytics.
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {items.slice(0, 8).map((item) => {
              const isOwner = Boolean(user && user.id === item.userId);
              return (
                <div
                  key={item.id}
                  className="px-6 py-3 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{item.name}</p>
                    <p className="text-[11px] font-mono text-zinc-500 capitalize">
                      {item.category} · Raw {formatBytes(item.originalSize)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono tabular-nums font-medium">
                      {formatBytes(item.compressedSize)}
                    </span>
                    {isOwner && (
                      <button
                        onClick={() => handleTrashLargeItem(item)}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-red-500 hover:bg-red-500/10"
                        title="Move to trash"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
