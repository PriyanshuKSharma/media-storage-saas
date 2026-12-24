"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import axios from "axios";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import {
  ShieldCheck,
  Users,
  HardDrive,
  FileText,
  IndianRupee,
  DollarSign,
  Search,
  RefreshCw,
  Loader2,
  Ban,
  CheckCircle2,
  Sliders,
  Trash2,
  Lock,
  Globe,
  ExternalLink,
  AlertTriangle,
  Crown,
  X,
} from "lucide-react";
import { formatBytes } from "@/lib/format";
import { subscriptionPlans } from "@/lib/subscriptionPlans";

dayjs.extend(relativeTime);

interface AdminUserRow {
  userId: string;
  email: string | null;
  displayName: string | null;
  role: string;
  planId: string;
  customQuotaBytes: number | null;
  effectiveQuotaBytes: number;
  isSuspended: boolean;
  notes: string | null;
  usedBytes: number;
  originalBytes: number;
  trashedBytes: number;
  fileCount: number;
  folderCount: number;
  publicCount: number;
  privateCount: number;
  downloads: number;
  createdAt: string;
  lastActivityAt: string | null;
}

interface AdminFileRow {
  id: string;
  name: string;
  category: string;
  mimeType: string;
  compressedSize: number;
  originalSize: number;
  isPublic: boolean;
  shareRole: string;
  downloads: number;
  userId: string;
  ownerEmail: string | null;
  ownerName: string | null;
  createdAt: string;
}

interface AdminOverviewData {
  isAdmin: boolean;
  currentAdminId: string;
  summary: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    adminCount: number;
    totalFiles: number;
    totalFolders: number;
    totalPublicFiles: number;
    totalPrivateFiles: number;
    totalDownloads: number;
    totalUsedBytes: number;
    totalOriginalBytes: number;
    totalTrashedBytes: number;
    averageSavings: number;
    estimatedMrrInr: number;
    estimatedMrrUsd: number;
    estimatedInfraInr: number;
    estimatedInfraUsd: number;
  };
  categoryBreakdown: Record<string, { count: number; bytes: number }>;
  users: AdminUserRow[];
  files: AdminFileRow[];
}

const GB = 1024 * 1024 * 1024;

export default function AdminConsolePage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessState, setAccessState] = useState<
    "ok" | "can_bootstrap" | "forbidden" | "unauth"
  >("ok");
  const [bootstrapping, setBootstrapping] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [activeTab, setActiveTab] = useState<"users" | "files">("users");
  const [userSearch, setUserSearch] = useState("");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [fileSearch, setFileSearch] = useState("");
  const [fileVisFilter, setFileVisFilter] = useState<"all" | "public" | "private">("all");

  // Custom quota edit modal
  const [quotaModalUser, setQuotaModalUser] = useState<AdminUserRow | null>(null);
  const [quotaInputGb, setQuotaInputGb] = useState("");
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [busyFileId, setBusyFileId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const loadOverview = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await axios.get<AdminOverviewData>("/api/admin/overview");
      setData(res.data);
      setAccessState("ok");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;
        const payload = err.response?.data as
          | { canBootstrapAdmin?: boolean; error?: string }
          | undefined;
        if (status === 401) {
          setAccessState("unauth");
        } else if (status === 403 && payload?.canBootstrapAdmin) {
          setAccessState("can_bootstrap");
        } else if (status === 403) {
          setAccessState("forbidden");
        } else {
          setErrorMsg(payload?.error || "Failed to load Admin Control Center.");
        }
      } else {
        setErrorMsg("Failed to load Admin Control Center.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleBootstrapAdmin = async () => {
    setBootstrapping(true);
    setErrorMsg(null);
    try {
      await axios.post("/api/admin/bootstrap");
      window.dispatchEvent(new Event("nv-plan-updated"));
      await loadOverview();
      showToast("Founder Admin access activated.");
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.error
          ? String(err.response.data.error)
          : "Could not claim admin access.";
      setErrorMsg(msg);
    } finally {
      setBootstrapping(false);
    }
  };

  const handleUpdateUser = async (
    targetUserId: string,
    payload: {
      planId?: string;
      customQuotaGb?: number | null;
      isSuspended?: boolean;
      role?: "admin" | "user";
    },
    successLabel: string
  ) => {
    setSavingUserId(targetUserId);
    setErrorMsg(null);
    try {
      await axios.patch(`/api/admin/users/${targetUserId}`, payload);
      await loadOverview();
      showToast(successLabel);
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.error
          ? String(err.response.data.error)
          : "Failed to update user.";
      setErrorMsg(msg);
    } finally {
      setSavingUserId(null);
    }
  };

  const handleOpenQuotaModal = (u: AdminUserRow) => {
    setQuotaModalUser(u);
    const currentGb = Number((u.effectiveQuotaBytes / GB).toFixed(2));
    setQuotaInputGb(String(currentGb));
  };

  const handleSaveCustomQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quotaModalUser) return;
    const parsed = Number(quotaInputGb);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setErrorMsg("Please enter a valid storage quota in GB (greater than 0).");
      return;
    }
    await handleUpdateUser(
      quotaModalUser.userId,
      { customQuotaGb: parsed },
      `Updated custom quota to ${parsed} GB.`
    );
    setQuotaModalUser(null);
  };

  const handleResetQuota = async () => {
    if (!quotaModalUser) return;
    await handleUpdateUser(
      quotaModalUser.userId,
      { customQuotaGb: null },
      "Reset storage quota to plan default."
    );
    setQuotaModalUser(null);
  };

  const handleToggleFilePublic = async (file: AdminFileRow) => {
    setBusyFileId(file.id);
    try {
      await axios.patch(`/api/admin/files/${file.id}`, {
        isPublic: !file.isPublic,
      });
      await loadOverview();
      showToast(
        file.isPublic
          ? `"${file.name}" switched to Private.`
          : `"${file.name}" set to Public.`
      );
    } catch {
      setErrorMsg("Failed to update file visibility.");
    } finally {
      setBusyFileId(null);
    }
  };

  const handleDeleteFile = async (file: AdminFileRow) => {
    if (
      !window.confirm(
        `Permanently delete "${file.name}" from Cloudinary and Neon DB? This frees ${formatBytes(
          file.compressedSize
        )} immediately and cannot be undone.`
      )
    ) {
      return;
    }
    setBusyFileId(file.id);
    try {
      await axios.delete(`/api/admin/files/${file.id}`);
      await loadOverview();
      showToast(`Permanently deleted "${file.name}".`);
    } catch {
      setErrorMsg("Failed to delete file.");
    } finally {
      setBusyFileId(null);
    }
  };

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = userSearch.trim().toLowerCase();
    return data.users.filter((u) => {
      if (planFilter === "suspended" && !u.isSuspended) return false;
      if (
        planFilter !== "all" &&
        planFilter !== "suspended" &&
        u.planId !== planFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (u.displayName || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        u.userId.toLowerCase().includes(q)
      );
    });
  }, [data, userSearch, planFilter]);

  const filteredFiles = useMemo(() => {
    if (!data) return [];
    const q = fileSearch.trim().toLowerCase();
    return data.files.filter((f) => {
      if (fileVisFilter === "public" && !f.isPublic) return false;
      if (fileVisFilter === "private" && f.isPublic) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        (f.ownerEmail || "").toLowerCase().includes(q) ||
        (f.ownerName || "").toLowerCase().includes(q) ||
        f.userId.toLowerCase().includes(q)
      );
    });
  }, [data, fileSearch, fileVisFilter]);

  if (loading) {
    return (
      <div className="w-full max-w-6xl mx-auto py-16 flex flex-col items-center justify-center gap-3 text-zinc-500">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
        <p className="text-xs font-mono">Loading Admin Control Center...</p>
      </div>
    );
  }

  if (accessState === "unauth") {
    return (
      <div className="w-full max-w-xl mx-auto py-14">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-8 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-indigo-500 mx-auto" />
          <h2 className="text-lg font-semibold">Sign in for Admin Access</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Please sign in with your administrator Clerk account to manage user
            storage quotas, plans, and platform telemetry.
          </p>
          <Link
            href="/sign-in?redirect_url=/admin"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
          >
            Sign in to Admin Console
          </Link>
        </div>
      </div>
    );
  }

  if (accessState === "can_bootstrap") {
    return (
      <div className="w-full max-w-xl mx-auto py-12">
        <div className="rounded-2xl border border-indigo-500/30 bg-white dark:bg-[#111114] p-8 space-y-5 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
            <Crown className="w-6 h-6 text-indigo-500 dark:text-indigo-400" />
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
              First-Time Startup Setup
            </p>
            <h2 className="text-xl font-semibold mt-1">
              Claim Founder Admin Access
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
              No administrator is configured for this Nebula Vault workspace yet.
              Activate Founder Admin on your current account to view every
              user&apos;s storage usage, override quotas, switch plans, suspend
              accounts, and moderate files.
            </p>
          </div>
          {errorMsg && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-500">
              {errorMsg}
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={handleBootstrapAdmin}
              disabled={bootstrapping}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {bootstrapping ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              {bootstrapping ? "Activating..." : "Activate Founder Admin"}
            </button>
            <Link
              href="/home"
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-[#16161A]"
            >
              Back to Drive
            </Link>
          </div>
          <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 pt-3 border-t border-zinc-200/80 dark:border-zinc-800">
            Tip: You can also lock admin access via Vercel Environment Variable{" "}
            <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-[#18181B]">
              ADMIN_EMAILS
            </code>{" "}
            or{" "}
            <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-[#18181B]">
              ADMIN_USER_IDS
            </code>
            .
          </p>
        </div>
      </div>
    );
  }

  if (accessState === "forbidden" || !data) {
    return (
      <div className="w-full max-w-xl mx-auto py-14">
        <div className="rounded-2xl border border-red-500/30 bg-white dark:bg-[#111114] p-8 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-red-500 mx-auto" />
          <h2 className="text-lg font-semibold">Admin Access Restricted</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Your account does not have administrator permissions for Nebula
            Vault. Ask your workspace founder to grant admin access or add your
            email to <code className="font-mono">ADMIN_EMAILS</code>.
          </p>
          <Link
            href="/home"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
          >
            Return to My Drive
          </Link>
        </div>
      </div>
    );
  }

  const { summary } = data;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-7">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
            Founder &amp; Tenant Operations
          </p>
          <h2 className="text-2xl font-semibold tracking-tight mt-0.5 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-indigo-500" />
            Admin Control Center
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Monitor per-user storage consumption, assign custom quotas, manage
            plans, suspend accounts, and moderate shared vault assets.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-1">
            {(["INR", "USD"] as const).map((curr) => (
              <button
                key={curr}
                onClick={() => setCurrency(curr)}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-all ${
                  currency === curr
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                {curr === "INR" ? "₹ INR" : "$ USD"}
              </button>
            ))}
          </div>

          <button
            onClick={loadOverview}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs font-medium hover:bg-zinc-50 dark:hover:bg-[#16161A] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Executive SaaS KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Total Users
            </span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums">
            {summary.totalUsers}
          </p>
          <p className="mt-1 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            {summary.activeUsers} active · {summary.suspendedUsers} suspended ·{" "}
            {summary.adminCount} admin
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Platform Storage
            </span>
            <HardDrive className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums">
            {formatBytes(summary.totalUsedBytes)}
          </p>
          <p className="mt-1 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            Raw {formatBytes(summary.totalOriginalBytes)} ·{" "}
            {summary.averageSavings}% saved
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Vault Assets
            </span>
            <FileText className="w-4 h-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums">
            {summary.totalFiles}
          </p>
          <p className="mt-1 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            {summary.totalPrivateFiles} private · {summary.totalPublicFiles}{" "}
            public · {summary.totalDownloads} dl
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Est. MRR / Infra
            </span>
            {currency === "INR" ? (
              <IndianRupee className="w-4 h-4 text-sky-500" />
            ) : (
              <DollarSign className="w-4 h-4 text-sky-500" />
            )}
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {currency === "INR"
              ? `₹${summary.estimatedMrrInr.toLocaleString("en-IN")}`
              : `$${summary.estimatedMrrUsd.toLocaleString("en-US")}`}
            <span className="text-xs font-normal text-zinc-500">/mo</span>
          </p>
          <p className="mt-1 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            Infra est.{" "}
            {currency === "INR"
              ? `₹${summary.estimatedInfraInr.toLocaleString("en-IN")}/mo`
              : `$${summary.estimatedInfraUsd}/mo`}
          </p>
        </div>
      </div>

      {/* Main Switch Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <button
          onClick={() => setActiveTab("users")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
            activeTab === "users"
              ? "bg-indigo-600 text-white"
              : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#16161A]"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Users &amp; Storage Quotas ({data.users.length})
        </button>
        <button
          onClick={() => setActiveTab("files")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
            activeTab === "files"
              ? "bg-indigo-600 text-white"
              : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#16161A]"
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Platform Files &amp; Moderation ({data.files.length})
        </button>
      </div>

      {/* TAB 1: USERS & QUOTA CONTROLS */}
      {activeTab === "users" && (
        <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden shadow-xs">
          <div className="p-4 border-b border-zinc-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search user by name, email, or ID..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "basic", "pro", "enterprise", "suspended"] as const).map(
                (f) => (
                  <button
                    key={f}
                    onClick={() => setPlanFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-mono capitalize transition-colors ${
                      planFilter === f
                        ? "bg-indigo-600 text-white"
                        : "bg-zinc-100 dark:bg-[#18181B] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                    }`}
                  >
                    {f}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200/80 dark:border-zinc-800 text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Storage Used / Quota</th>
                  <th className="py-3 px-4">Assets</th>
                  <th className="py-3 px-4">Plan Tier</th>
                  <th className="py-3 px-4">Status &amp; Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-zinc-500 dark:text-zinc-400"
                    >
                      No users match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const pct = Math.min(
                      100,
                      u.effectiveQuotaBytes > 0
                        ? (u.usedBytes / u.effectiveQuotaBytes) * 100
                        : 0
                    );
                    const isSelf = u.userId === data.currentAdminId;
                    const busy = savingUserId === u.userId;

                    return (
                      <tr
                        key={u.userId}
                        className="hover:bg-zinc-50/70 dark:hover:bg-[#16161A] transition-colors"
                      >
                        <td className="py-3.5 px-4 align-top">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {u.displayName || "Nebula User"}
                            </p>
                            {u.role === "admin" && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[10px] font-mono">
                                ADMIN
                              </span>
                            )}
                            {u.isSuspended && (
                              <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-600 dark:text-red-400 text-[10px] font-mono">
                                SUSPENDED
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {u.email || u.userId}
                          </p>
                          <p className="text-[10px] font-mono text-zinc-400 mt-0.5">
                            Active{" "}
                            {u.lastActivityAt
                              ? dayjs(u.lastActivityAt).fromNow()
                              : "—"}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 align-top min-w-[200px]">
                          <div className="flex items-center justify-between font-mono text-[11px]">
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {formatBytes(u.usedBytes)}
                            </span>
                            <span className="text-zinc-500 dark:text-zinc-400">
                              / {formatBytes(u.effectiveQuotaBytes)}
                            </span>
                          </div>
                          <div className="mt-1.5 w-full h-1.5 rounded-full bg-zinc-100 dark:bg-[#18181B] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                pct > 90
                                  ? "bg-red-500"
                                  : pct > 70
                                  ? "bg-amber-500"
                                  : "bg-indigo-500"
                              }`}
                              style={{
                                width: `${Math.max(
                                  pct,
                                  u.usedBytes > 0 ? 2 : 0
                                )}%`,
                              }}
                            />
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-zinc-500">
                            <span>{pct.toFixed(1)}% used</span>
                            {u.customQuotaBytes ? (
                              <span className="text-amber-500">
                                Custom Override
                              </span>
                            ) : (
                              <span>Plan Default</span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                          <p>
                            {u.fileCount} files · {u.folderCount} folders
                          </p>
                          <p className="text-[10px] text-zinc-500 mt-0.5">
                            {u.privateCount} priv · {u.publicCount} pub ·{" "}
                            {u.downloads} dl
                          </p>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <select
                            value={u.planId}
                            disabled={busy}
                            onChange={(e) =>
                              handleUpdateUser(
                                u.userId,
                                { planId: e.target.value },
                                `Changed plan for ${
                                  u.displayName || u.email || "user"
                                } to ${e.target.value}.`
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                          >
                            {subscriptionPlans.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.quotaLabel})
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleOpenQuotaModal(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-[#18181B] text-[11px] font-medium transition-colors"
                              title="Set custom storage limit in GB"
                            >
                              <Sliders className="w-3 h-3 text-indigo-500" />
                              Quota
                            </button>

                            <button
                              type="button"
                              disabled={busy || isSelf}
                              onClick={() =>
                                handleUpdateUser(
                                  u.userId,
                                  { isSuspended: !u.isSuspended },
                                  u.isSuspended
                                    ? `Reactivated ${
                                        u.displayName || u.email || "user"
                                      }.`
                                    : `Suspended ${
                                        u.displayName || u.email || "user"
                                      }.`
                                )
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                                u.isSuspended
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
                              }`}
                            >
                              <Ban className="w-3 h-3" />
                              {u.isSuspended ? "Unsuspend" : "Suspend"}
                            </button>

                            <button
                              type="button"
                              disabled={busy || isSelf}
                              onClick={() =>
                                handleUpdateUser(
                                  u.userId,
                                  {
                                    role: u.role === "admin" ? "user" : "admin",
                                  },
                                  u.role === "admin"
                                    ? "Removed admin role."
                                    : "Promoted user to Admin."
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-[#18181B] text-[11px] font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                              title="Toggle Admin role"
                            >
                              <Crown className="w-3 h-3 text-amber-500" />
                              {u.role === "admin" ? "Demote" : "Make Admin"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: PLATFORM FILES & MODERATION */}
      {activeTab === "files" && (
        <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden shadow-xs">
          <div className="p-4 border-b border-zinc-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={fileSearch}
                onChange={(e) => setFileSearch(e.target.value)}
                placeholder="Search any file or owner email..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(["all", "public", "private"] as const).map((vis) => (
                <button
                  key={vis}
                  onClick={() => setFileVisFilter(vis)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-mono capitalize transition-colors ${
                    fileVisFilter === vis
                      ? "bg-indigo-600 text-white"
                      : "bg-zinc-100 dark:bg-[#18181B] text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  {vis}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {filteredFiles.length === 0 ? (
              <div className="p-10 text-center text-xs text-zinc-500">
                No files match your filter.
              </div>
            ) : (
              filteredFiles.map((file) => {
                const busy = busyFileId === file.id;
                return (
                  <div
                    key={file.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50/70 dark:hover:bg-[#16161A] transition-colors text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate text-zinc-900 dark:text-zinc-100">
                        {file.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                        <span>
                          Owner: {file.ownerName || file.ownerEmail || file.userId}
                        </span>
                        <span>·</span>
                        <span>{formatBytes(file.compressedSize)}</span>
                        <span>·</span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] ${
                            file.isPublic
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : "bg-zinc-100 dark:bg-[#18181B] text-zinc-500"
                          }`}
                        >
                          {file.isPublic ? (
                            <>
                              <Globe className="w-2.5 h-2.5" />
                              Public ({file.shareRole})
                            </>
                          ) : (
                            <>
                              <Lock className="w-2.5 h-2.5" />
                              Private
                            </>
                          )}
                        </span>
                        <span>· {dayjs(file.createdAt).fromNow()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {file.isPublic && (
                        <Link
                          href={`/f/${file.id}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 font-medium"
                        >
                          View
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleFilePublic(file)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-[#18181B] font-medium disabled:opacity-40"
                      >
                        {file.isPublic ? (
                          <>
                            <Lock className="w-3 h-3 text-amber-500" />
                            Force Private
                          </>
                        ) : (
                          <>
                            <Globe className="w-3 h-3 text-emerald-500" />
                            Make Public
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteFile(file)}
                        className="p-1.5 rounded-lg border border-red-500/25 text-red-500 hover:bg-red-500/10 disabled:opacity-40"
                        title="Permanently delete file"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* Custom Storage Quota Modal */}
      {quotaModalUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                Custom Storage Quota Override
              </h3>
              <button
                onClick={() => setQuotaModalUser(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Set a custom hard storage limit for{" "}
              <strong className="text-zinc-900 dark:text-zinc-100">
                {quotaModalUser.displayName ||
                  quotaModalUser.email ||
                  quotaModalUser.userId}
              </strong>
              . Currently using{" "}
              <span className="font-mono">
                {formatBytes(quotaModalUser.usedBytes)}
              </span>
              .
            </p>
            <form onSubmit={handleSaveCustomQuota} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">
                  Storage Quota (GB)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="10000"
                  required
                  value={quotaInputGb}
                  onChange={(e) => setQuotaInputGb(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetQuota}
                  className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-[#16161A]"
                >
                  Reset to Plan Default
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  Save Quota
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
