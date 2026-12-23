"use client";

import React from "react";
import Link from "next/link";
import { useUser, UserButton } from "@clerk/nextjs";
import { Moon, Sun, ArrowLeft } from "lucide-react";
import NebulaLogo from "@/components/NebulaLogo";
import SiteFooter from "@/components/SiteFooter";
import { useTheme } from "@/components/ThemeProvider";

interface PublicInfoLayoutProps {
  eyebrow: string;
  title: string;
  description: string;
  accent: "indigo" | "emerald" | "amber" | "rose";
  icon: React.ReactNode;
  children: React.ReactNode;
}

const accentStyles = {
  indigo: {
    border: "border-indigo-500/25",
    icon: "border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    eyebrow: "text-indigo-600 dark:text-indigo-400",
  },
  emerald: {
    border: "border-emerald-500/25",
    icon: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    eyebrow: "text-emerald-600 dark:text-emerald-400",
  },
  amber: {
    border: "border-amber-500/25",
    icon: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    eyebrow: "text-amber-600 dark:text-amber-400",
  },
  rose: {
    border: "border-rose-500/25",
    icon: "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400",
    eyebrow: "text-rose-600 dark:text-rose-400",
  },
};

export default function PublicInfoLayout({
  eyebrow,
  title,
  description,
  accent,
  icon,
  children,
}: PublicInfoLayoutProps) {
  const { theme, toggleTheme } = useTheme();
  const { isLoaded, isSignedIn } = useUser();
  const style = accentStyles[accent];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-[#FAFAFA]/85 dark:bg-[#09090B]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-15 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <NebulaLogo size={30} className="shrink-0" />
            <div className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight">
                Nebula Vault
              </span>
              <span className="block text-[10px] font-mono uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
                Nebula Cloud Platform
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/home"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              Open Drive
            </Link>
            <Link
              href="/pricing"
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              Pricing
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            {isLoaded && isSignedIn ? (
              <UserButton afterSignOutUrl="/" />
            ) : (
              <Link
                href="/sign-in"
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-10 space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Nebula Vault
        </Link>

        <section
          className={`rounded-2xl border ${style.border} bg-white dark:bg-[#111116] p-6 sm:p-8`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div
              className={`h-12 w-12 rounded-xl border flex items-center justify-center shrink-0 ${style.icon}`}
            >
              {icon}
            </div>
            <div className="space-y-1">
              <p
                className={`text-[11px] font-mono uppercase tracking-[0.16em] ${style.eyebrow}`}
              >
                {eyebrow}
              </p>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                {title}
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
                {description}
              </p>
            </div>
          </div>
        </section>

        <div className="space-y-6">{children}</div>
      </main>

      <SiteFooter />
    </div>
  );
}
