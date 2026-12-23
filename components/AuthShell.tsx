"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import NebulaLogo from "@/components/NebulaLogo";
import {
  ArrowLeft,
  Sun,
  Moon,
  ShieldCheck,
  Zap,
  Globe,
  Sparkles,
  Clock,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

interface AuthShellProps {
  mode: "sign-in" | "sign-up";
  children: React.ReactNode;
}

const highlights = [
  {
    icon: Zap,
    title: "Direct 100 MB Edge Uploads",
    desc: "Stream videos, PDFs, images, and archives straight to Cloudinary with real-time progress.",
  },
  {
    icon: Globe,
    title: "Global Drive & Shareable Links",
    desc: "Organize nested folders, toggle Global vs. Private access, and share instant /f/[id] pages.",
  },
  {
    icon: Sparkles,
    title: "FinOps Costing & Social Studio",
    desc: "Track live compression savings in USD/INR and generate AI-cropped social assets in one click.",
  },
];

function SessionTimeoutBanner() {
  const searchParams = useSearchParams();
  if (searchParams.get("reason") !== "session_timeout") return null;

  return (
    <div className="w-full max-w-[420px] mb-4 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-amber-700 dark:text-amber-300">
      <Clock className="w-4 h-4 shrink-0" />
      <span>
        Signed out after 1 hour of inactivity. Sign in again to continue.
      </span>
    </div>
  );
}

export default function AuthShell({ mode, children }: AuthShellProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen w-full overflow-x-hidden grid grid-cols-1 lg:grid-cols-12 bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      {/* Left Architectural Brand Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-10 xl:p-12 border-r border-zinc-200/80 dark:border-zinc-800 bg-[#09090B] text-[#FAFAFA] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-arch-grid opacity-80"
        />

        {/* Brand */}
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <NebulaLogo size={30} className="shrink-0" />
            <div>
              <span className="font-semibold tracking-tight text-sm block">
                Nebula Vault
              </span>
              <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-[0.14em] block">
                Nebula Cloud Platform
              </span>
            </div>
          </Link>
        </div>

        {/* Copy & Capabilities */}
        <div className="relative z-10 space-y-8 my-auto py-10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-indigo-400 mb-3">
              {mode === "sign-in" ? "Welcome back" : "Create your vault"}
            </p>
            <h1 className="text-3xl xl:text-4xl font-semibold tracking-[-0.03em] leading-[1.12] text-zinc-50">
              Your global cloud drive, engineered for speed and clarity.
            </h1>
          </div>

          <div className="space-y-5">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg border border-zinc-800 bg-[#13131A] flex items-center justify-center text-indigo-400 shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-100">
                      {item.title}
                    </p>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Subtle Telemetry Strip */}
        <div className="relative z-10 rounded-xl border border-zinc-800 bg-[#13131A]/90 p-4 flex items-center justify-between text-xs font-mono text-zinc-400">
          <span className="inline-flex items-center gap-2 text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            25 GB Free Personal Vault
          </span>
          <span>Edge CDN · Prisma</span>
        </div>
      </aside>

      {/* Right Auth Stage */}
      <main className="lg:col-span-7 flex flex-col min-h-screen w-full min-w-0">
        {/* Top Utility Bar */}
        <header className="h-14 px-4 sm:px-6 flex items-center justify-between gap-2 border-b border-zinc-200/70 dark:border-zinc-800/80 lg:border-b-0">
          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">Back to Drive</span>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href={mode === "sign-in" ? "/sign-up" : "/sign-in"}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              {mode === "sign-in" ? "Create account" : "Sign in instead"}
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13131A] text-zinc-600 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </header>

        {/* Centered Clerk Component */}
        <div className="flex-1 flex flex-col items-center justify-center px-3.5 sm:px-6 py-6 sm:py-10 w-full">
          {/* Mobile Brand Header */}
          <Link
            href="/"
            className="flex lg:hidden items-center gap-2.5 mb-5"
          >
            <NebulaLogo size={28} className="shrink-0" />
            <div className="leading-tight">
              <span className="block font-semibold tracking-tight text-sm">
                Nebula Vault
              </span>
              <span className="block text-[9px] font-mono uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
                Nebula Cloud Platform
              </span>
            </div>
          </Link>

          <Suspense fallback={null}>
            <SessionTimeoutBanner />
          </Suspense>

          <div className="w-full max-w-[420px] flex justify-center min-w-0">
            {children}
          </div>

          <p className="mt-6 text-[11px] text-zinc-500 text-center px-4">
            Protected by 1-hour inactivity auto sign-out ·{" "}
            <Link
              href="/privacy-policy"
              className="hover:text-indigo-500 underline"
            >
              Privacy
            </Link>{" "}
            &amp;{" "}
            <Link
              href="/terms-of-service"
              className="hover:text-indigo-500 underline"
            >
              Terms
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
