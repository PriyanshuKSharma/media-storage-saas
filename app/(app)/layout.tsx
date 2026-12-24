"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useClerk, useUser, UserButton } from "@clerk/nextjs";
import {
  Globe,
  HardDrive,
  Clock,
  Star,
  Trash2,
  Upload,
  Share2,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  LogIn,
  Plus,
  DollarSign,
  Link2,
  Activity,
  BookOpen,
  Settings,
  CreditCard,
  Cloud,
  ShieldCheck,
} from "lucide-react";
import { getSubscriptionPlan, isSubscriptionPlanId } from "@/lib/subscriptionPlans";
import { formatBytes } from "@/lib/format";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import CommandPalette from "@/components/CommandPalette";
import NebulaLogo from "@/components/NebulaLogo";
import MadeInIndiaBadge from "@/components/MadeInIndiaBadge";

const driveNavItems = [
  { href: "/home", view: "global", icon: Globe, label: "Global Drive" },
  { href: "/home?view=my-drive", view: "my-drive", icon: HardDrive, label: "My Drive" },
  { href: "/home?view=recent", view: "recent", icon: Clock, label: "Recent" },
  { href: "/home?view=starred", view: "starred", icon: Star, label: "Starred" },
  { href: "/home?view=trash", view: "trash", icon: Trash2, label: "Trash" },
];

const opsNavItems = [
  { href: "/connect", icon: Link2, label: "Connect Drive" },
  { href: "/storage", icon: DollarSign, label: "Storage & Costing" },
  { href: "/pricing", icon: CreditCard, label: "Pricing & Plans" },
  { href: "/activity", icon: Activity, label: "Activity Log" },
];

const studioNavItems = [
  { href: "/video-upload", icon: Upload, label: "Video Compression" },
  { href: "/social-share", icon: Share2, label: "Social Studio" },
  { href: "/docs", icon: BookOpen, label: "Documentation" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeView = searchParams.get("view") || "global";

  const { signOut } = useClerk();
  const { user, isLoaded } = useUser();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [usedBytes, setUsedBytes] = useState<number>(0);
  const [planId, setPlanId] = useState<string>("basic");
  const [customQuotaBytes, setCustomQuotaBytes] = useState<number | null>(null);
  const [showAdminNav, setShowAdminNav] = useState<boolean>(false);

  useEffect(() => {
    const syncPlan = () => {
      const saved = window.localStorage.getItem("nv-subscription-plan");
      if (isSubscriptionPlanId(saved)) setPlanId(saved);
    };
    syncPlan();
    window.addEventListener("nv-plan-updated", syncPlan);
    fetch("/api/drive?view=global")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.stats?.totalCompressedBytes !== undefined) {
          setUsedBytes(Number(data.stats.totalCompressedBytes) || 0);
        }
      })
      .catch(() => {});
    fetch("/api/user/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((profile) => {
        if (!profile) return;
        if (profile.planId && isSubscriptionPlanId(profile.planId)) {
          setPlanId(profile.planId);
        }
        if (profile.effectiveQuotaBytes) {
          setCustomQuotaBytes(Number(profile.effectiveQuotaBytes));
        }
        if (profile.usedBytes !== undefined) {
          setUsedBytes(Number(profile.usedBytes) || 0);
        }
        setShowAdminNav(Boolean(profile.isAdmin || profile.canBootstrapAdmin));
      })
      .catch(() => {});
    return () => window.removeEventListener("nv-plan-updated", syncPlan);
  }, [pathname]);

  const activePlan = getSubscriptionPlan(planId);
  const effectiveQuota = customQuotaBytes ?? activePlan.quotaBytes;
  const quotaPct = Math.min(
    100,
    effectiveQuota > 0 ? (usedBytes / effectiveQuota) * 100 : 0
  );

  useEffect(() => {
    const saved = window.localStorage.getItem("nv-sidebar-collapsed");
    if (saved === "true") setCollapsed(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem("nv-sidebar-collapsed", String(next));
      return next;
    });
  };

  let headerTitle = "Global Drive";
  if (pathname === "/connect") headerTitle = "Connect & Sync Drive";
  else if (pathname === "/storage") headerTitle = "Storage & FinOps Costing";
  else if (pathname === "/activity") headerTitle = "Vault Activity Log";
  else if (pathname === "/video-upload") headerTitle = "Video Compression";
  else if (pathname === "/social-share") headerTitle = "Social Share Studio";
  else if (pathname === "/docs") headerTitle = "Documentation";
  else if (pathname === "/settings") headerTitle = "Workspace Settings";
  else if (pathname === "/admin") headerTitle = "Admin Control Center";
  else if (pathname === "/home") {
    const found = driveNavItems.find((i) => i.view === activeView);
    headerTitle = found ? found.label : "Global Drive";
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Nebula Suite Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] transition-all duration-200 lg:static ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${collapsed ? "w-[68px]" : "w-64"}`}
      >
        {/* Unified Nebula Parent Brand Header */}
        <div className="h-15 flex items-center justify-between px-3.5 border-b border-zinc-200/80 dark:border-zinc-800 shrink-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0 hover:opacity-90 transition-opacity"
            title="Nebula Vault"
          >
            <NebulaLogo size={34} className="shrink-0" />
            {!collapsed && (
              <div className="min-w-0">
                <span className="font-semibold tracking-tight text-sm block truncate">
                  Nebula Vault
                </span>
                <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-zinc-500 block">
                  Global Drive Console
                </span>
              </div>
            )}
          </Link>

          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-md text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Primary New CTA */}
        <div className="p-3">
          <Link
            href="/home?action=upload"
            onClick={() => setMobileOpen(false)}
            className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-colors ${
              collapsed ? "px-0" : "px-3.5"
            }`}
            title="Upload files to Drive"
          >
            <Plus className="w-4 h-4 shrink-0" />
            {!collapsed && <span>New Upload</span>}
          </Link>
        </div>

        {/* Multi-Section Navigation */}
        <nav className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-5">
          <div className="space-y-0.5">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-400">
                Drive
              </p>
            )}
            {driveNavItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === "/home" && activeView === item.view;
              return (
                <Link
                  key={item.view}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
                  } ${collapsed ? "justify-center px-0" : ""}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>

          <div className="space-y-0.5">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-400">
                Connect & FinOps
              </p>
            )}
            {opsNavItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
                  } ${collapsed ? "justify-center px-0" : ""}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>

          <div className="space-y-0.5">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-400">
                Studio & System
              </p>
            )}
            {studioNavItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
                  } ${collapsed ? "justify-center px-0" : ""}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
            {showAdminNav && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                title={collapsed ? "Admin Console" : undefined}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  pathname === "/admin"
                    ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
                } ${collapsed ? "justify-center px-0" : ""}`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0 text-indigo-500" />
                {!collapsed && <span className="truncate">Admin Console</span>}
              </Link>
            )}
          </div>
        </nav>

        {/* Google Drive-style Storage Quota Meter */}
        {!collapsed && (
          <div className="px-3.5 py-3 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-300">
                <Cloud className="w-3.5 h-3.5 text-indigo-500" />
                Storage ({activePlan.name})
              </span>
              <span className="font-mono text-zinc-500">
                {quotaPct.toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all"
                style={{ width: `${Math.max(quotaPct, usedBytes > 0 ? 2 : 0)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-zinc-500">
              <span>
                {formatBytes(usedBytes)} of {customQuotaBytes ? formatBytes(customQuotaBytes) : activePlan.quotaLabel}
              </span>
              <Link
                href="/pricing"
                className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Upgrade
              </Link>
            </div>
          </div>
        )}

        {/* Collapse Button */}
        <div className="hidden lg:flex px-2.5 py-2 border-t border-zinc-200/80 dark:border-zinc-800/80">
          <button
            onClick={toggleCollapsed}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors ${
              collapsed ? "justify-center px-0" : ""
            }`}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>

        {/* Account Footer */}
        <div className="p-2.5 border-t border-zinc-200/80 dark:border-zinc-800">
          {isLoaded && user ? (
            <div
              className={`flex items-center gap-2.5 p-1.5 rounded-lg ${
                collapsed ? "justify-center" : ""
              }`}
            >
              <UserButton afterSignOutUrl="/" />
              {!collapsed && (
                <>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {user.fullName || user.username || "Creator"}
                    </p>
                    <p className="text-[11px] text-zinc-500 truncate">
                      {user.emailAddresses[0]?.emailAddress}
                    </p>
                  </div>
                  <button
                    onClick={() => signOut({ redirectUrl: "/" })}
                    className="p-1.5 rounded-md text-zinc-500 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                    title="Sign out"
                    aria-label="Sign out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          ) : (
            <Link
              href="/sign-in"
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 transition-colors ${
                collapsed ? "justify-center px-0" : ""
              }`}
            >
              <LogIn className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Sign in to upload</span>}
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="relative z-30 h-14 shrink-0 border-b border-zinc-200/80 dark:border-zinc-800 bg-white/85 dark:bg-[#111114]/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold tracking-tight truncate">
              {headerTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPaletteOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quick jump...</span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-700">
                ⌘K
              </kbd>
            </button>

            <ThemeSwitcher />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto flex flex-col">
          <div className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6">{children}</div>
          <footer className="mt-auto border-t border-zinc-200/80 dark:border-zinc-800/80 px-4 sm:px-6 lg:px-8 py-4 text-[11px] text-zinc-500 dark:text-zinc-400 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5"><span>© 2026 Nebula Cloud Platform · Nebula Vault Global Drive</span><MadeInIndiaBadge compact /></div>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/pricing" className="hover:text-indigo-500 transition-colors">
                Pricing
              </Link>
              <Link href="/help-center" className="hover:text-indigo-500 transition-colors">
                Help Center
              </Link>
              <Link href="/privacy-policy" className="hover:text-indigo-500 transition-colors">
                Privacy Policy
              </Link>
              <Link href="/terms-of-service" className="hover:text-indigo-500 transition-colors">
                Terms of Service
              </Link>
              <Link href="/contact-us" className="hover:text-indigo-500 transition-colors">
                Contact Us
              </Link>
            </div>
          </footer>
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
    </div>
  );
}

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={null}>
      <AppShellInner>{children}</AppShellInner>
    </Suspense>
  );
}
