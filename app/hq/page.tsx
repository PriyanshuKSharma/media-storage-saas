"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Wallet,
  BarChart3,
  Megaphone,
  Briefcase,
  Building2,
  ShieldCheck,
  LogOut,
  RefreshCw,
  Loader2,
  Plus,
  Trash2,
  Sliders,
  Ban,
  Search,
  Download,
  Menu,
  X,
  Sun,
  Moon,
  TrendingUp,
  Globe,
  HardDrive,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import NebulaLogo from "@/components/hq/HqLogo";
import AdminAccessPanel from "@/components/hq/AdminAccessPanel";
import { AdminRole, Permission } from "@/lib/hq/rbac";
import { PLANS, formatBytes, formatMoney } from "@/lib/hq/plans";

type SectionId =
  | "overview"
  | "users"
  | "finance"
  | "analytics"
  | "marketing"
  | "sales"
  | "organization";

interface UserRow {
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
  fileCount: number;
  folderCount: number;
  publicCount: number;
  privateCount: number;
  downloads: number;
  createdAt: string;
  lastActivityAt: string | null;
}

interface TransactionRow {
  id: string;
  type: "revenue" | "expense";
  category: string;
  description: string;
  counterparty: string | null;
  amountInr: number;
  paymentMethod: string;
  status: string;
  invoiceRef: string | null;
  occurredAt: string;
}

interface CampaignRow {
  id: string;
  name: string;
  channel: string;
  status: string;
  budgetInr: number;
  spentInr: number;
  impressions: number;
  clicks: number;
  signups: number;
  revenueAttributedInr: number;
}

interface SalesLeadRow {
  id: string;
  company: string;
  contactName: string;
  contactEmail: string | null;
  stage: string;
  dealValueInr: number;
  probability: number;
  planInterest: string;
  owner: string;
  expectedClose: string | null;
}

interface OrgMemberRow {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  department: string;
  status: string;
  monthlyCompInr: number;
  joinedAt: string | null;
}

interface AuditLogRow {
  id: string;
  actorEmail: string;
  action: string;
  target: string | null;
  details: string | null;
  createdAt: string;
}

interface HqOverview {
  privacyMode: string;
  summary: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    paidUsers: number;
    conversionRatePct: number;
    totalUsedBytes: number;
    totalOriginalBytes: number;
    compressionSavingsPct: number;
    totalFiles: number;
    totalPublicFiles: number;
    totalPrivateFiles: number;
    totalDownloads: number;
    subscriptionMrrInr: number;
    estCloudInfraInr: number;
    ledgerRevenueInr: number;
    ledgerExpenseInr: number;
    netCashflowInr: number;
    totalAdSpendInr: number;
    totalAdClicks: number;
    totalAdImpressions: number;
    totalAdSignups: number;
    totalAdRevenueInr: number;
    openPipelineInr: number;
    weightedPipelineInr: number;
    closedWonInr: number;
    teamCount: number;
    monthlyPayrollInr: number;
  };
  traffic: {
    totalVisits: number;
    uniqueSessions: number;
    visits24h: number;
    visits7d: number;
    topPages: Array<{ path: string; visits: number }>;
    devices: Array<{ device: string; visits: number }>;
    referrers: Array<{ referrer: string; visits: number }>;
    daily: Array<{ day: string; visits: number }>;
  };
  categoryStorage: Array<{ category: string; count: number; bytes: number }>;
  users: UserRow[];
  transactions: TransactionRow[];
  campaigns: CampaignRow[];
  leads: SalesLeadRow[];
  orgMembers: OrgMemberRow[];
  auditLogs: AuditLogRow[];
}

const NAV_ITEMS: Array<{
  id: SectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Executive Overview", icon: LayoutDashboard },
  { id: "users", label: "Users & Quotas", icon: Users },
  { id: "finance", label: "Finance & Ledger", icon: Wallet },
  { id: "analytics", label: "Website Traffic", icon: BarChart3 },
  { id: "marketing", label: "Ads & Marketing", icon: Megaphone },
  { id: "sales", label: "Sales & Pipeline", icon: Briefcase },
  { id: "organization", label: "Organization & Audit", icon: Building2 },
];

const GB = 1024 * 1024 * 1024;

export default function NebulaHqConsole() {
  const router = useRouter();
  const [section, setSection] = useState<SectionId>("overview");
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [darkMode, setDarkMode] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [adminId, setAdminId] = useState<string>("");
  const [adminEmail, setAdminEmail] = useState<string>("");
  const [adminRole, setAdminRole] = useState<AdminRole>("founder");
  const [adminPermissions, setAdminPermissions] = useState<Permission[]>([]);
  const [defaultCredsWarning, setDefaultCredsWarning] = useState(false);
  const [data, setData] = useState<HqOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // User filter & quota modal
  const [userQuery, setUserQuery] = useState("");
  const [quotaUser, setQuotaUser] = useState<UserRow | null>(null);
  const [quotaGbInput, setQuotaGbInput] = useState("10");

  // Finance modal
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txForm, setTxForm] = useState({
    type: "revenue" as "revenue" | "expense",
    category: "Subscription",
    description: "",
    counterparty: "",
    amountInr: "",
    paymentMethod: "Razorpay / UPI",
    status: "paid" as "paid" | "pending" | "refunded" | "failed",
  });

  // Marketing modal
  const [campModalOpen, setCampModalOpen] = useState(false);
  const [campForm, setCampForm] = useState({
    name: "",
    channel: "Google Ads",
    budgetInr: "",
    spentInr: "",
    impressions: "",
    clicks: "",
    signups: "",
    revenueAttributedInr: "",
  });

  // Sales modal
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [dealForm, setDealForm] = useState({
    company: "",
    contactName: "",
    contactEmail: "",
    stage: "lead",
    dealValueInr: "",
    planInterest: "enterprise",
    owner: "Founder",
    expectedClose: "",
  });

  // Org modal
  const [orgModalOpen, setOrgModalOpen] = useState(false);
  const [orgForm, setOrgForm] = useState({
    name: "",
    email: "",
    roleTitle: "",
    department: "Engineering",
    monthlyCompInr: "",
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const toggleDark = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const meRes = await fetch("/api/hq/auth/me");
      if (meRes.status === 401) {
        router.replace("/hq/login");
        return;
      }
      const me = (await meRes.json()) as {
        id?: string;
        email: string;
        role?: AdminRole;
        permissions?: Permission[];
        defaultCredentialsWarning: boolean;
      };
      setAdminId(me.id || "");
      setAdminEmail(me.email);
      if (me.role) setAdminRole(me.role);
      if (me.permissions) setAdminPermissions(me.permissions);
      setDefaultCredsWarning(Boolean(me.defaultCredentialsWarning));

      const ovRes = await fetch("/api/hq/overview");
      if (ovRes.status === 401) {
        router.replace("/hq/login");
        return;
      }
      if (!ovRes.ok) {
        const errBody = (await ovRes.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(errBody.error || "Failed to load Nebula HQ database.");
        return;
      }
      const ov = (await ovRes.json()) as HqOverview;
      setData(ov);
    } catch {
      setError("Could not connect to Nebula HQ backend.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogout = async () => {
    await fetch("/api/hq/auth/logout", { method: "POST" });
    router.replace("/hq/login");
  };

  const updateUser = async (
    userId: string,
    payload: Record<string, unknown>,
    msg: string
  ) => {
    const res = await fetch(`/api/hq/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await loadAll();
      notify(msg);
    }
  };

  const submitTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/hq/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...txForm,
        amountInr: Number(txForm.amountInr) || 0,
      }),
    });
    if (res.ok) {
      setTxModalOpen(false);
      setTxForm({
        type: "revenue",
        category: "Subscription",
        description: "",
        counterparty: "",
        amountInr: "",
        paymentMethod: "Razorpay / UPI",
        status: "paid",
      });
      await loadAll();
      notify("Financial transaction recorded.");
    }
  };

  const submitCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/hq/marketing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...campForm,
        budgetInr: Number(campForm.budgetInr) || 0,
        spentInr: Number(campForm.spentInr) || 0,
        impressions: Number(campForm.impressions) || 0,
        clicks: Number(campForm.clicks) || 0,
        signups: Number(campForm.signups) || 0,
        revenueAttributedInr: Number(campForm.revenueAttributedInr) || 0,
      }),
    });
    if (res.ok) {
      setCampModalOpen(false);
      setCampForm({
        name: "",
        channel: "Google Ads",
        budgetInr: "",
        spentInr: "",
        impressions: "",
        clicks: "",
        signups: "",
        revenueAttributedInr: "",
      });
      await loadAll();
      notify("Marketing campaign created.");
    }
  };

  const submitDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/hq/sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...dealForm,
        dealValueInr: Number(dealForm.dealValueInr) || 0,
      }),
    });
    if (res.ok) {
      setDealModalOpen(false);
      setDealForm({
        company: "",
        contactName: "",
        contactEmail: "",
        stage: "lead",
        dealValueInr: "",
        planInterest: "enterprise",
        owner: "Founder",
        expectedClose: "",
      });
      await loadAll();
      notify("Sales deal added to pipeline.");
    }
  };

  const submitOrgMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/hq/organization", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...orgForm,
        monthlyCompInr: Number(orgForm.monthlyCompInr) || 0,
      }),
    });
    if (res.ok) {
      setOrgModalOpen(false);
      setOrgForm({
        name: "",
        email: "",
        roleTitle: "",
        department: "Engineering",
        monthlyCompInr: "",
      });
      await loadAll();
      notify("Team member added.");
    }
  };

  const exportTransactionsCsv = () => {
    if (!data) return;
    const rows = [
      ["Invoice", "Date", "Type", "Category", "Description", "Counterparty", "Amount (INR)", "Method", "Status"],
      ...data.transactions.map((t) => [
        t.invoiceRef || "",
        new Date(t.occurredAt).toISOString().slice(0, 10),
        t.type,
        t.category,
        `"${t.description.replace(/"/g, '""')}"`,
        `"${(t.counterparty || "").replace(/"/g, '""')}"`,
        String(t.amountInr),
        t.paymentMethod,
        t.status,
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nebula-hq-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = userQuery.trim().toLowerCase();
    if (!q) return data.users;
    return data.users.filter(
      (u) =>
        (u.displayName || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        u.userId.toLowerCase().includes(q)
    );
  }, [data, userQuery]);

  if (loading && !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#09090B] text-zinc-400">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
        <p className="text-xs font-mono">Loading Nebula HQ Console...</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      {mobileMenu && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 flex flex-col border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] transition-transform lg:static ${
          mobileMenu ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-15 px-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <NebulaLogo size={32} />
            <div>
              <p className="text-sm font-semibold tracking-tight">Nebula HQ</p>
              <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-indigo-500">
                Founder Console
              </p>
            </div>
          </div>
          <button
            onClick={() => setMobileMenu(false)}
            className="p-1.5 rounded-lg lg:hidden text-zinc-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setSection(item.id);
                  setMobileMenu(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                  active
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zero-Knowledge Privacy Shield */}
        <div className="mx-3 mb-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 space-y-1">
          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Zero-Knowledge Active
          </p>
          <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80 leading-relaxed">
            User filenames, links &amp; file contents are never queried or
            exposed in Nebula HQ.
          </p>
        </div>

        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium truncate">Founder Admin</p>
            <p className="text-[10px] font-mono text-zinc-500 truncate">
              {adminEmail}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg text-zinc-500 hover:text-red-500 hover:bg-red-500/10"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 shrink-0 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-[#111114]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenu(true)}
              className="p-1.5 rounded-lg lg:hidden text-zinc-500"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold truncate">
              {NAV_ITEMS.find((i) => i.id === section)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5 bg-zinc-50 dark:bg-[#18181B]">
              {(["INR", "USD"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCurrency(c)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-medium ${
                    currency === c
                      ? "bg-indigo-600 text-white"
                      : "text-zinc-500"
                  }`}
                >
                  {c === "INR" ? "₹ INR" : "$ USD"}
                </button>
              ))}
            </div>
            <button
              onClick={toggleDark}
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              title="Toggle theme"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-500" />
              )}
            </button>
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="w-full max-w-6xl mx-auto space-y-6">
            {defaultCredsWarning && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Set <code className="font-mono">ADMIN_PASSWORD</code> and{" "}
                  <code className="font-mono">ADMIN_SESSION_SECRET</code> in
                  Vercel Environment Variables before sharing this deployment.
                </span>
              </div>
            )}

            {toast && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-600 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{toast}</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-500">
                {error}
              </div>
            )}

            {/* 1. EXECUTIVE OVERVIEW */}
            {data && section === "overview" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span className="font-mono uppercase text-[10px]">
                        Monthly Recurring Rev
                      </span>
                      <TrendingUp className="w-4 h-4 text-emerald-500" />
                    </div>
                    <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatMoney(data.summary.subscriptionMrrInr, currency)}
                    </p>
                    <p className="mt-1 text-[11px] font-mono text-zinc-500">
                      {data.summary.paidUsers} paid ·{" "}
                      {data.summary.conversionRatePct}% conv.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span className="font-mono uppercase text-[10px]">
                        Website Visitors
                      </span>
                      <Globe className="w-4 h-4 text-sky-500" />
                    </div>
                    <p className="mt-2 text-2xl font-bold font-mono tabular-nums">
                      {data.traffic.totalVisits.toLocaleString()}
                    </p>
                    <p className="mt-1 text-[11px] font-mono text-zinc-500">
                      {data.traffic.uniqueSessions} sessions ·{" "}
                      {data.traffic.visits24h} last 24h
                    </p>
                  </div>

                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span className="font-mono uppercase text-[10px]">
                        Zero-Knowledge Storage
                      </span>
                      <HardDrive className="w-4 h-4 text-indigo-500" />
                    </div>
                    <p className="mt-2 text-2xl font-bold font-mono tabular-nums">
                      {formatBytes(data.summary.totalUsedBytes)}
                    </p>
                    <p className="mt-1 text-[11px] font-mono text-zinc-500">
                      {data.summary.totalUsers} users ·{" "}
                      {data.summary.compressionSavingsPct}% saved
                    </p>
                  </div>

                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span className="font-mono uppercase text-[10px]">
                        Sales Pipeline
                      </span>
                      <Briefcase className="w-4 h-4 text-amber-500" />
                    </div>
                    <p className="mt-2 text-2xl font-bold font-mono tabular-nums">
                      {formatMoney(data.summary.openPipelineInr, currency)}
                    </p>
                    <p className="mt-1 text-[11px] font-mono text-zinc-500">
                      Weighted{" "}
                      {formatMoney(data.summary.weightedPipelineInr, currency)}
                    </p>
                  </div>
                </div>

                {/* Company P&L + Storage Aggregates */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4">
                    <h2 className="text-sm font-semibold">
                      Company Financial Health &amp; Unit Economics
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="rounded-xl bg-zinc-50 dark:bg-[#18181B] p-3.5 border border-zinc-200/80 dark:border-zinc-800">
                        <p className="text-[10px] font-mono text-zinc-500">
                          LEDGER REVENUE
                        </p>
                        <p className="mt-1 text-base font-bold font-mono text-emerald-500">
                          {formatMoney(data.summary.ledgerRevenueInr, currency)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-zinc-50 dark:bg-[#18181B] p-3.5 border border-zinc-200/80 dark:border-zinc-800">
                        <p className="text-[10px] font-mono text-zinc-500">
                          TOTAL EXPENSES
                        </p>
                        <p className="mt-1 text-base font-bold font-mono text-red-400">
                          {formatMoney(data.summary.ledgerExpenseInr, currency)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-zinc-50 dark:bg-[#18181B] p-3.5 border border-zinc-200/80 dark:border-zinc-800">
                        <p className="text-[10px] font-mono text-zinc-500">
                          EST. CLOUD INFRA
                        </p>
                        <p className="mt-1 text-base font-bold font-mono">
                          {formatMoney(data.summary.estCloudInfraInr, currency)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-zinc-50 dark:bg-[#18181B] p-3.5 border border-zinc-200/80 dark:border-zinc-800">
                        <p className="text-[10px] font-mono text-zinc-500">
                          AD SPEND
                        </p>
                        <p className="mt-1 text-base font-bold font-mono text-amber-500">
                          {formatMoney(data.summary.totalAdSpendInr, currency)}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 space-y-2">
                      <p className="text-xs font-medium text-zinc-500">
                        Aggregate Storage Footprint by Media Category (Zero
                        Filenames)
                      </p>
                      {data.categoryStorage.length === 0 ? (
                        <p className="text-xs text-zinc-500">
                          No vault storage recorded yet.
                        </p>
                      ) : (
                        data.categoryStorage.map((c) => {
                          const pct =
                            data.summary.totalUsedBytes > 0
                              ? Math.round(
                                  (c.bytes / data.summary.totalUsedBytes) * 100
                                )
                              : 0;
                          return (
                            <div key={c.category} className="space-y-1">
                              <div className="flex justify-between text-xs font-mono">
                                <span className="capitalize">
                                  {c.category} ({c.count} encrypted objects)
                                </span>
                                <span>
                                  {formatBytes(c.bytes)} ({pct}%)
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-[#18181B] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-indigo-500"
                                  style={{ width: `${Math.max(pct, 2)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4">
                    <h2 className="text-sm font-semibold">
                      Recent Executive Audit Log
                    </h2>
                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {data.auditLogs.length === 0 ? (
                        <p className="text-xs text-zinc-500">
                          No audit events recorded yet.
                        </p>
                      ) : (
                        data.auditLogs.slice(0, 10).map((a) => (
                          <div
                            key={a.id}
                            className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] p-3 text-xs"
                          >
                            <div className="flex items-center justify-between font-mono text-[10px] text-indigo-500">
                              <span>{a.action}</span>
                              <span className="text-zinc-500">
                                {new Date(a.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <p className="mt-1 text-zinc-700 dark:text-zinc-300 truncate">
                              {a.details || a.target || a.actorEmail}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* 2. USERS & QUOTAS (STRICT ZERO-KNOWLEDGE) */}
            {data && section === "users" && (
              <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
                <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">
                      Customer Storage &amp; Quota Governance
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Only aggregate storage volume is visible—zero file names
                      or user content.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={userQuery}
                      onChange={(e) => setUserQuery(e.target.value)}
                      placeholder="Search user name, email, ID..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-mono uppercase text-zinc-500">
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Aggregate Storage</th>
                        <th className="py-3 px-4">Object Count</th>
                        <th className="py-3 px-4">Plan</th>
                        <th className="py-3 px-4">Controls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                      {filteredUsers.map((u) => {
                        const pct = Math.min(
                          100,
                          u.effectiveQuotaBytes > 0
                            ? (u.usedBytes / u.effectiveQuotaBytes) * 100
                            : 0
                        );
                        return (
                          <tr key={u.userId}>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">
                                  {u.displayName || "Nebula Customer"}
                                </span>
                                {u.isSuspended && (
                                  <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-500 text-[10px] font-mono">
                                    SUSPENDED
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-zinc-500">
                                {u.email || u.userId}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 min-w-[190px]">
                              <div className="flex justify-between font-mono text-[11px]">
                                <span className="font-semibold">
                                  {formatBytes(u.usedBytes)}
                                </span>
                                <span className="text-zinc-500">
                                  / {formatBytes(u.effectiveQuotaBytes)}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 rounded-full bg-zinc-100 dark:bg-[#18181B] overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    pct > 90 ? "bg-red-500" : "bg-indigo-500"
                                  }`}
                                  style={{
                                    width: `${Math.max(
                                      pct,
                                      u.usedBytes > 0 ? 2 : 0
                                    )}%`,
                                  }}
                                />
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[11px] text-zinc-500">
                              {u.fileCount} items · {u.folderCount} folders
                            </td>
                            <td className="py-3.5 px-4">
                              <select
                                value={u.planId}
                                onChange={(e) =>
                                  updateUser(
                                    u.userId,
                                    { planId: e.target.value },
                                    `Plan updated to ${e.target.value}.`
                                  )
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
                              >
                                {PLANS.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} ({p.quotaLabel})
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => {
                                    setQuotaUser(u);
                                    setQuotaGbInput(
                                      String(
                                        Number(
                                          (u.effectiveQuotaBytes / GB).toFixed(2)
                                        )
                                      )
                                    );
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px]"
                                >
                                  <Sliders className="w-3 h-3 text-indigo-500" />
                                  Quota
                                </button>
                                <button
                                  onClick={() =>
                                    updateUser(
                                      u.userId,
                                      { isSuspended: !u.isSuspended },
                                      u.isSuspended
                                        ? "Account reactivated."
                                        : "Account suspended."
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] ${
                                    u.isSuspended
                                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                                      : "border-red-500/30 bg-red-500/10 text-red-500"
                                  }`}
                                >
                                  <Ban className="w-3 h-3" />
                                  {u.isSuspended ? "Unsuspend" : "Suspend"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* 3. FINANCE & MONEY TRANSACTIONS */}
            {data && section === "finance" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Gross Revenue (Paid)
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono text-emerald-500">
                      {formatMoney(data.summary.ledgerRevenueInr, currency)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Cloud, Ads &amp; Ops Expenses
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono text-red-400">
                      {formatMoney(data.summary.ledgerExpenseInr, currency)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Net Cashflow
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono text-indigo-500">
                      {formatMoney(data.summary.netCashflowInr, currency)}
                    </p>
                  </div>
                </div>

                <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
                  <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-sm font-semibold">
                      Money Transactions &amp; Invoice Ledger
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={exportTransactionsCsv}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                      </button>
                      <button
                        onClick={() => setTxModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Record Transaction
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-mono uppercase text-zinc-500">
                          <th className="py-3 px-4">Invoice / Date</th>
                          <th className="py-3 px-4">Description</th>
                          <th className="py-3 px-4">Method</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Amount</th>
                          <th className="py-3 px-4" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                        {data.transactions.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-10 text-center text-zinc-500"
                            >
                              No transactions yet. Click &quot;Record
                              Transaction&quot; to log customer payments or
                              cloud bills.
                            </td>
                          </tr>
                        ) : (
                          data.transactions.map((tx) => (
                            <tr key={tx.id}>
                              <td className="py-3 px-4 font-mono text-[11px]">
                                <p>{tx.invoiceRef || tx.id.slice(0, 10)}</p>
                                <p className="text-zinc-500">
                                  {new Date(tx.occurredAt).toLocaleDateString()}
                                </p>
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-medium">{tx.description}</p>
                                <p className="text-[11px] text-zinc-500">
                                  {tx.category}
                                  {tx.counterparty
                                    ? ` · ${tx.counterparty}`
                                    : ""}
                                </p>
                              </td>
                              <td className="py-3 px-4 text-zinc-500">
                                {tx.paymentMethod}
                              </td>
                              <td className="py-3 px-4">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-emerald-500/10 text-emerald-500">
                                  {tx.status}
                                </span>
                              </td>
                              <td
                                className={`py-3 px-4 text-right font-mono font-semibold ${
                                  tx.type === "revenue"
                                    ? "text-emerald-500"
                                    : "text-red-400"
                                }`}
                              >
                                {tx.type === "revenue" ? "+" : "-"}
                                {formatMoney(tx.amountInr, currency)}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  onClick={async () => {
                                    await fetch(`/api/hq/finance?id=${tx.id}`, {
                                      method: "DELETE",
                                    });
                                    await loadAll();
                                  }}
                                  className="p-1.5 text-zinc-400 hover:text-red-500"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {/* 4. WEBSITE TRAFFIC & VISITOR ANALYTICS */}
            {data && section === "analytics" && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Total Pageviews
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono">
                      {data.traffic.totalVisits.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Unique Sessions
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono">
                      {data.traffic.uniqueSessions.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Last 24 Hours
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono text-indigo-500">
                      {data.traffic.visits24h.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Last 7 Days
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono text-emerald-500">
                      {data.traffic.visits7d.toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* 14-Day Traffic Chart */}
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4">
                  <h2 className="text-sm font-semibold">
                    Daily Website Traffic (Last 14 Days)
                  </h2>
                  {data.traffic.daily.length === 0 ? (
                    <p className="text-xs text-zinc-500">
                      Waiting for live visits from Nebula Vault...
                    </p>
                  ) : (
                    <div className="flex items-end gap-2 h-44 pt-4">
                      {data.traffic.daily.map((d) => {
                        const max = Math.max(
                          ...data.traffic.daily.map((x) => x.visits),
                          1
                        );
                        const h = Math.max(8, Math.round((d.visits / max) * 100));
                        return (
                          <div
                            key={d.day}
                            className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                          >
                            <span className="text-[10px] font-mono text-zinc-500">
                              {d.visits}
                            </span>
                            <div
                              className="w-full max-w-[36px] rounded-t-lg bg-indigo-500/85 hover:bg-indigo-400 transition-all"
                              style={{ height: `${h}%` }}
                            />
                            <span className="text-[10px] font-mono text-zinc-500 truncate">
                              {d.day}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-3">
                    <h3 className="text-xs font-mono uppercase text-zinc-500">
                      Top Pages
                    </h3>
                    {data.traffic.topPages.map((p) => (
                      <div
                        key={p.path}
                        className="flex justify-between text-xs font-mono"
                      >
                        <span className="truncate">{p.path}</span>
                        <span className="text-indigo-500">{p.visits}</span>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-3">
                    <h3 className="text-xs font-mono uppercase text-zinc-500">
                      Devices
                    </h3>
                    {data.traffic.devices.map((d) => (
                      <div
                        key={d.device}
                        className="flex justify-between text-xs font-mono capitalize"
                      >
                        <span>{d.device}</span>
                        <span className="text-emerald-500">{d.visits}</span>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-3">
                    <h3 className="text-xs font-mono uppercase text-zinc-500">
                      Top Referrers
                    </h3>
                    {data.traffic.referrers.map((r) => (
                      <div
                        key={r.referrer}
                        className="flex justify-between text-xs font-mono"
                      >
                        <span className="truncate">{r.referrer}</span>
                        <span className="text-sky-500">{r.visits}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 5. ADS & MARKETING */}
            {data && section === "marketing" && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Total Ad Spend
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono">
                      {formatMoney(data.summary.totalAdSpendInr, currency)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Ad Signups
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono text-indigo-500">
                      {data.summary.totalAdSignups}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Blended CAC
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono">
                      {data.summary.totalAdSignups > 0
                        ? formatMoney(
                            data.summary.totalAdSpendInr /
                              data.summary.totalAdSignups,
                            currency
                          )
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Blended ROAS
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono text-emerald-500">
                      {data.summary.totalAdSpendInr > 0
                        ? `${(
                            data.summary.totalAdRevenueInr /
                            data.summary.totalAdSpendInr
                          ).toFixed(2)}x`
                        : "—"}
                    </p>
                  </div>
                </div>

                <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
                  <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                    <h2 className="text-sm font-semibold">
                      Advertisement &amp; Growth Campaigns
                    </h2>
                    <button
                      onClick={() => setCampModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      New Campaign
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-mono uppercase text-zinc-500">
                          <th className="py-3 px-4">Campaign / Channel</th>
                          <th className="py-3 px-4">Budget / Spend</th>
                          <th className="py-3 px-4">CTR / Clicks</th>
                          <th className="py-3 px-4">Signups / CAC</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                        {data.campaigns.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-10 text-center text-zinc-500"
                            >
                              No ad campaigns yet. Launch your first Google,
                              Meta, or LinkedIn campaign tracker.
                            </td>
                          </tr>
                        ) : (
                          data.campaigns.map((c) => {
                            const ctr =
                              c.impressions > 0
                                ? ((c.clicks / c.impressions) * 100).toFixed(2)
                                : "0.00";
                            const cac =
                              c.signups > 0
                                ? formatMoney(c.spentInr / c.signups, currency)
                                : "—";
                            return (
                              <tr key={c.id}>
                                <td className="py-3 px-4">
                                  <p className="font-semibold">{c.name}</p>
                                  <p className="text-[11px] text-zinc-500">
                                    {c.channel}
                                  </p>
                                </td>
                                <td className="py-3 px-4 font-mono">
                                  {formatMoney(c.spentInr, currency)} /{" "}
                                  <span className="text-zinc-500">
                                    {formatMoney(c.budgetInr, currency)}
                                  </span>
                                </td>
                                <td className="py-3 px-4 font-mono">
                                  {ctr}% · {c.clicks.toLocaleString()} clicks
                                </td>
                                <td className="py-3 px-4 font-mono">
                                  {c.signups} signups · CAC {cac}
                                </td>
                                <td className="py-3 px-4">
                                  <button
                                    onClick={async () => {
                                      await fetch("/api/hq/marketing", {
                                        method: "PATCH",
                                        headers: {
                                          "Content-Type": "application/json",
                                        },
                                        body: JSON.stringify({
                                          id: c.id,
                                          status:
                                            c.status === "active"
                                              ? "paused"
                                              : "active",
                                        }),
                                      });
                                      await loadAll();
                                    }}
                                    className={`px-2.5 py-1 rounded-full text-[10px] font-mono uppercase ${
                                      c.status === "active"
                                        ? "bg-emerald-500/15 text-emerald-500"
                                        : "bg-zinc-200 dark:bg-zinc-800 text-zinc-500"
                                    }`}
                                  >
                                    {c.status}
                                  </button>
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <button
                                    onClick={async () => {
                                      await fetch(
                                        `/api/hq/marketing?id=${c.id}`,
                                        { method: "DELETE" }
                                      );
                                      await loadAll();
                                    }}
                                    className="p-1.5 text-zinc-400 hover:text-red-500"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {/* 6. SALES & B2B PIPELINE */}
            {data && section === "sales" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Open Pipeline
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono">
                      {formatMoney(data.summary.openPipelineInr, currency)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Weighted Forecast
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono text-indigo-500">
                      {formatMoney(data.summary.weightedPipelineInr, currency)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5">
                    <p className="text-[10px] font-mono uppercase text-zinc-500">
                      Closed Won Revenue
                    </p>
                    <p className="mt-2 text-2xl font-bold font-mono text-emerald-500">
                      {formatMoney(data.summary.closedWonInr, currency)}
                    </p>
                  </div>
                </div>

                <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
                  <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                    <h2 className="text-sm font-semibold">
                      Enterprise &amp; B2B Sales Pipeline
                    </h2>
                    <button
                      onClick={() => setDealModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Deal
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-mono uppercase text-zinc-500">
                          <th className="py-3 px-4">Company &amp; Contact</th>
                          <th className="py-3 px-4">Stage</th>
                          <th className="py-3 px-4">Deal Value</th>
                          <th className="py-3 px-4">Plan / Owner</th>
                          <th className="py-3 px-4" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                        {data.leads.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="py-10 text-center text-zinc-500"
                            >
                              No sales deals yet. Add your first B2B or
                              Enterprise prospect.
                            </td>
                          </tr>
                        ) : (
                          data.leads.map((l) => (
                            <tr key={l.id}>
                              <td className="py-3 px-4">
                                <p className="font-semibold">{l.company}</p>
                                <p className="text-[11px] text-zinc-500">
                                  {l.contactName}
                                  {l.contactEmail ? ` · ${l.contactEmail}` : ""}
                                </p>
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  value={l.stage}
                                  onChange={async (e) => {
                                    await fetch("/api/hq/sales", {
                                      method: "PATCH",
                                      headers: {
                                        "Content-Type": "application/json",
                                      },
                                      body: JSON.stringify({
                                        id: l.id,
                                        stage: e.target.value,
                                      }),
                                    });
                                    await loadAll();
                                  }}
                                  className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs capitalize"
                                >
                                  {[
                                    "lead",
                                    "qualified",
                                    "proposal",
                                    "negotiation",
                                    "won",
                                    "lost",
                                  ].map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3 px-4 font-mono font-semibold">
                                {formatMoney(l.dealValueInr, currency)}
                                <span className="text-[10px] text-zinc-500 ml-1.5">
                                  ({l.probability}%)
                                </span>
                              </td>
                              <td className="py-3 px-4 text-zinc-500 capitalize">
                                {l.planInterest} · {l.owner}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  onClick={async () => {
                                    await fetch(`/api/hq/sales?id=${l.id}`, {
                                      method: "DELETE",
                                    });
                                    await loadAll();
                                  }}
                                  className="p-1.5 text-zinc-400 hover:text-red-500"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {/* 7. ORGANIZATION & AUDIT */}
            {data && section === "organization" && (
              <div className="space-y-6">
                <AdminAccessPanel
                  currentAdminId={adminId}
                  currentRole={adminRole}
                  permissions={adminPermissions}
                  onChanged={() => void loadAll()}
                />
                <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
                  <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold">
                        Company Organization &amp; Team Roster
                      </h2>
                      <p className="text-xs text-zinc-500">
                        {data.summary.teamCount} members · Monthly payroll{" "}
                        {formatMoney(data.summary.monthlyPayrollInr, currency)}
                      </p>
                    </div>
                    <button
                      onClick={() => setOrgModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Member
                    </button>
                  </div>
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {data.orgMembers.length === 0 ? (
                      <div className="p-8 text-center text-xs text-zinc-500">
                        Add your founding team, engineers, sales, or marketing
                        members here.
                      </div>
                    ) : (
                      data.orgMembers.map((m) => (
                        <div
                          key={m.id}
                          className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs"
                        >
                          <div>
                            <p className="font-semibold">{m.name}</p>
                            <p className="text-[11px] text-zinc-500">
                              {m.roleTitle} · {m.department} · {m.email}
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="font-mono font-medium">
                              {formatMoney(m.monthlyCompInr, currency)}/mo
                            </span>
                            <button
                              onClick={async () => {
                                await fetch(`/api/hq/organization?id=${m.id}`, {
                                  method: "DELETE",
                                });
                                await loadAll();
                              }}
                              className="p-1.5 text-zinc-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-3">
                  <h3 className="text-sm font-semibold">
                    Immutable Admin Audit Log
                  </h3>
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {data.auditLogs.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs border-b border-zinc-100 dark:border-zinc-800/60 pb-2"
                      >
                        <div>
                          <span className="font-mono text-[11px] text-indigo-500 mr-2">
                            {a.action}
                          </span>
                          <span className="text-zinc-600 dark:text-zinc-300">
                            {a.details || a.target}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-zinc-500">
                          {a.actorEmail} ·{" "}
                          {new Date(a.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Custom Quota Modal */}
      {quotaUser && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4">
            <h3 className="text-sm font-semibold">
              Custom Storage Quota Override
            </h3>
            <p className="text-xs text-zinc-500">
              {quotaUser.displayName || quotaUser.email || quotaUser.userId} ·
              Using {formatBytes(quotaUser.usedBytes)}
            </p>
            <input
              type="number"
              min="0.5"
              step="0.5"
              value={quotaGbInput}
              onChange={(e) => setQuotaGbInput(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-sm font-mono"
            />
            <div className="flex justify-between gap-2">
              <button
                onClick={async () => {
                  await updateUser(
                    quotaUser.userId,
                    { customQuotaGb: null },
                    "Reset to plan default quota."
                  );
                  setQuotaUser(null);
                }}
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs"
              >
                Reset Default
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => setQuotaUser(null)}
                  className="px-3 py-2 rounded-lg text-xs text-zinc-500"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    await updateUser(
                      quotaUser.userId,
                      { customQuotaGb: Number(quotaGbInput) },
                      `Quota set to ${quotaGbInput} GB.`
                    );
                    setQuotaUser(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                >
                  Save Quota
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Record Transaction Modal */}
      {txModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={submitTransaction}
            className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-3"
          >
            <h3 className="text-sm font-semibold">Record Money Transaction</h3>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={txForm.type}
                onChange={(e) =>
                  setTxForm({
                    ...txForm,
                    type: e.target.value as "revenue" | "expense",
                  })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
              >
                <option value="revenue">Revenue (+)</option>
                <option value="expense">Expense (-)</option>
              </select>
              <input
                required
                placeholder="Category (e.g. Subscription, Cloudinary)"
                value={txForm.category}
                onChange={(e) =>
                  setTxForm({ ...txForm, category: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
              />
            </div>
            <input
              required
              placeholder="Description"
              value={txForm.description}
              onChange={(e) =>
                setTxForm({ ...txForm, description: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                type="number"
                placeholder="Amount (₹ INR)"
                value={txForm.amountInr}
                onChange={(e) =>
                  setTxForm({ ...txForm, amountInr: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs font-mono"
              />
              <input
                placeholder="Counterparty / Customer"
                value={txForm.counterparty}
                onChange={(e) =>
                  setTxForm({ ...txForm, counterparty: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTxModalOpen(false)}
                className="px-3 py-2 text-xs text-zinc-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
              >
                Save Transaction
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Campaign Modal */}
      {campModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={submitCampaign}
            className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-3"
          >
            <h3 className="text-sm font-semibold">New Ad Campaign</h3>
            <input
              required
              placeholder="Campaign Name"
              value={campForm.name}
              onChange={(e) =>
                setCampForm({ ...campForm, name: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
            />
            <select
              value={campForm.channel}
              onChange={(e) =>
                setCampForm({ ...campForm, channel: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
            >
              {["Google Ads", "Meta / Instagram", "LinkedIn Ads", "YouTube", "X / Twitter"].map(
                (ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                )
              )}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Budget (₹ INR)"
                value={campForm.budgetInr}
                onChange={(e) =>
                  setCampForm({ ...campForm, budgetInr: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs font-mono"
              />
              <input
                type="number"
                placeholder="Spent (₹ INR)"
                value={campForm.spentInr}
                onChange={(e) =>
                  setCampForm({ ...campForm, spentInr: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs font-mono"
              />
              <input
                type="number"
                placeholder="Impressions"
                value={campForm.impressions}
                onChange={(e) =>
                  setCampForm({ ...campForm, impressions: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs font-mono"
              />
              <input
                type="number"
                placeholder="Clicks"
                value={campForm.clicks}
                onChange={(e) =>
                  setCampForm({ ...campForm, clicks: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs font-mono"
              />
              <input
                type="number"
                placeholder="Signups"
                value={campForm.signups}
                onChange={(e) =>
                  setCampForm({ ...campForm, signups: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs font-mono"
              />
              <input
                type="number"
                placeholder="Attributed Rev (₹)"
                value={campForm.revenueAttributedInr}
                onChange={(e) =>
                  setCampForm({
                    ...campForm,
                    revenueAttributedInr: e.target.value,
                  })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCampModalOpen(false)}
                className="px-3 py-2 text-xs text-zinc-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
              >
                Create Campaign
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Sales Deal Modal */}
      {dealModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={submitDeal}
            className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-3"
          >
            <h3 className="text-sm font-semibold">Add Sales Deal</h3>
            <input
              required
              placeholder="Company Name"
              value={dealForm.company}
              onChange={(e) =>
                setDealForm({ ...dealForm, company: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Contact Name"
                value={dealForm.contactName}
                onChange={(e) =>
                  setDealForm({ ...dealForm, contactName: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
              />
              <input
                type="email"
                placeholder="Contact Email"
                value={dealForm.contactEmail}
                onChange={(e) =>
                  setDealForm({ ...dealForm, contactEmail: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
              />
            </div>
            <input
              required
              type="number"
              placeholder="Deal Value (₹ INR)"
              value={dealForm.dealValueInr}
              onChange={(e) =>
                setDealForm({ ...dealForm, dealValueInr: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs font-mono"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDealModalOpen(false)}
                className="px-3 py-2 text-xs text-zinc-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
              >
                Save Deal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Org Member Modal */}
      {orgModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={submitOrgMember}
            className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-3"
          >
            <h3 className="text-sm font-semibold">Add Team Member</h3>
            <input
              required
              placeholder="Full Name"
              value={orgForm.name}
              onChange={(e) =>
                setOrgForm({ ...orgForm, name: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
            />
            <input
              required
              type="email"
              placeholder="Work Email"
              value={orgForm.email}
              onChange={(e) =>
                setOrgForm({ ...orgForm, email: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Role Title"
                value={orgForm.roleTitle}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, roleTitle: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
              />
              <select
                value={orgForm.department}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, department: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs"
              >
                {["Leadership", "Engineering", "Marketing", "Sales", "Finance", "Operations"].map(
                  (d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  )
                )}
              </select>
            </div>
            <input
              type="number"
              placeholder="Monthly Compensation (₹ INR)"
              value={orgForm.monthlyCompInr}
              onChange={(e) =>
                setOrgForm({ ...orgForm, monthlyCompInr: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs font-mono"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOrgModalOpen(false)}
                className="px-3 py-2 text-xs text-zinc-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
              >
                Add Member
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
