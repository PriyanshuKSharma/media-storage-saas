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
import Link from "next/link";
import { formatBytes } from "@/lib/format";
import {
  SubscriptionPlanId,
  formatPlanPrice,
  isSubscriptionPlanId,
  subscriptionPlans,
} from "@/lib/subscriptionPlans";

const USD_TO_INR = 84;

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
  const [currency, setCurrency] = useState<"USD" | "INR">("INR");
  const [activePlanId, setActivePlanId] = useState<SubscriptionPlanId>("basic");

  useEffect(() => {
    const saved = window.localStorage.getItem("nv-subscription-plan");
    if (isSubscriptionPlanId(saved)) setActivePlanId(saved);
  }, []);

  const handlePlanSwitch = (id: SubscriptionPlanId) => {
    setActivePlanId(id);
    window.localStorage.setItem("nv-subscription-plan", id);
    window.dispatchEvent(new Event("nv-plan-updated"));
    if (user) {
      fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: id }),
      }).catch(() => {});
    }
  };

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
          {subscriptionPlans.map((plan) => {
            const isCurrent = plan.id === activePlanId;
            return (
              <div
                key={plan.id}
                className={`rounded-2xl border p-6 flex flex-col ${
                  isCurrent
                    ? "border-emerald-500/60 bg-white dark:bg-[#111116]"
                    : plan.popular
                    ? "border-indigo-500/60 bg-white dark:bg-[#111116]"
                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold">{plan.name}</h3>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300">
                    {plan.quotaLabel}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  {plan.description}
                </p>
                <div className="mt-4 pb-4 border-b border-zinc-200 dark:border-zinc-800 flex items-baseline gap-1">
                  <span className="text-2xl font-bold font-mono">
                    {formatPlanPrice(plan, currency === "INR" ? "inr" : "usd")}
                  </span>
                  <span className="text-xs text-zinc-500">/ month</span>
                </div>
                <ul className="mt-4 space-y-2 flex-1">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => handlePlanSwitch(plan.id)}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                      isCurrent
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 cursor-default"
                        : "bg-indigo-600 hover:bg-indigo-500 text-white"
                    }`}
                  >
                    {isCurrent ? "Current Plan" : `Switch to ${plan.name}`}
                  </button>
                  <Link
                    href="/pricing"
                    className="py-2 px-3 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                  >
                    Details
                  </Link>
                </div>
              </div>
            );
          })}</div>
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
