"use client";

import Link from "next/link";
import NebulaLogo from "@/components/NebulaLogo";
import {
  ArrowRight,
  Film,
  Sparkles,
  Share2,
  Zap,
  ShieldCheck,
  Layers,
  Command,
  Sun,
  Moon,
  CheckCircle2,
  SlidersHorizontal,
  ArrowUpRight,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

const capabilities = [
  {
    icon: Zap,
    title: "Direct Signed Edge Uploads",
    description:
      "Browser streams up to 100 MB straight to Cloudinary via HMAC-SHA1 tokens—completely bypassing Vercel serverless payload limits.",
  },
  {
    icon: Sparkles,
    title: "AI Subject-Aware Social Crops",
    description:
      "Upload a master image once and export precision-framed assets across 8 social aspect ratios using Cloudinary auto-gravity.",
  },
  {
    icon: Share2,
    title: "Shareable Watch & Telemetry",
    description:
      "Every compressed asset publishes a clean watch page with original-vs-optimized byte telemetry and one-click MP4 delivery.",
  },
];

const sampleAssets = [
  {
    name: "product-keynote-v3.mp4",
    raw: "64.8 MB",
    optimized: "15.2 MB",
    saved: "-77%",
    duration: "02:14",
  },
  {
    name: "onboarding-walkthrough.mov",
    raw: "41.2 MB",
    optimized: "10.9 MB",
    saved: "-74%",
    duration: "01:38",
  },
  {
    name: "release-teaser-1080p.mp4",
    raw: "28.6 MB",
    optimized: "7.8 MB",
    saved: "-73%",
    duration: "00:52",
  },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      {/* Subtle Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-[#FAFAFA]/85 dark:bg-[#09090B]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-15 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <NebulaLogo size={30} className="shrink-0" />
            <span className="font-semibold tracking-tight text-sm">
              Nebula Vault
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <Link
              href="/home"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
            >
              Global Drive
            </Link>
            <Link
              href="/connect"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
            >
              Connect
            </Link>
            <Link
              href="/storage"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
            >
              Costing
            </Link>
            <Link
              href="/docs"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
            >
              Docs
            </Link>
            <Link
              href="/video-upload"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
            >
              Video Upload
            </Link>
            <Link
              href="/social-share"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
            >
              Social Studio
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors"
              aria-label="Toggle theme"
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>
            <Link
              href="/sign-in"
              className="text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white px-3 py-2 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/home"
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-white dark:text-zinc-950 transition-colors"
            >
              Open Studio
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero with Subtle Architectural Grid */}
      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-arch-grid"
          />

          <div className="relative max-w-6xl mx-auto px-6 pt-20 pb-16 md:pt-28 md:pb-24">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-[#111114]/90 text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mb-7">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Cloud Media Pipeline · Vercel & Cloudinary Edge
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-[56px] font-semibold tracking-[-0.03em] leading-[1.06] text-zinc-950 dark:text-zinc-50">
                Quietly engineered media compression and distribution.
              </h1>

              <p className="mt-6 text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
                Upload high-bitrate video directly to the edge, track exact
                storage savings in PostgreSQL, and produce subject-aware social
                crops from a single keyboard-first workspace.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/home"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
                >
                  Launch Workspace
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/video-upload"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] hover:border-zinc-300 dark:hover:border-zinc-700 text-sm font-medium transition-colors"
                >
                  Upload Video
                </Link>
              </div>
            </div>

            {/* Restrained Architectural Studio Frame */}
            <div className="mt-16 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] shadow-sm overflow-hidden">
              {/* Window Chrome */}
              <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#141417]">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                  </div>
                  <span className="font-mono text-[11px] text-zinc-500">
                    nebula-vault / workspace / library
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-500">
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Edge Pipeline Ready
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
                    <Command className="w-3 h-3" />K
                  </span>
                </div>
              </div>

              {/* Studio Telemetry Body */}
              <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 space-y-3">
                  <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#18181B] p-4">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                      Average Reduction
                    </p>
                    <p className="mt-1.5 text-3xl font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                      74.8%
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Adaptive MP4 · Auto-quality encoding
                    </p>
                  </div>
                  <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#18181B] p-4">
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span>Direct Signed Stream</span>
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                    </div>
                    <p className="mt-1.5 text-sm font-medium">
                      Up to 100 MB per asset
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Zero Vercel 4.5 MB payload bottlenecks
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-8 rounded-xl border border-zinc-200/80 dark:border-zinc-800 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-[#18181B]/70 flex items-center justify-between text-[11px] font-mono text-zinc-500">
                    <span>RECENT OPTIMIZED ASSETS</span>
                    <span>RAW → EDGE MP4</span>
                  </div>
                  <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                    {sampleAssets.map((asset) => (
                      <div
                        key={asset.name}
                        className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-zinc-50/80 dark:hover:bg-zinc-900/50 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 h-7 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                            <Film className="w-3.5 h-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                              {asset.name}
                            </p>
                            <p className="text-[11px] font-mono text-zinc-500">
                              {asset.duration} · H.264 / MP4
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 font-mono tabular-nums">
                          <span className="text-zinc-500">
                            {asset.raw} →{" "}
                            <span className="text-zinc-900 dark:text-zinc-100 font-medium">
                              {asset.optimized}
                            </span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                            {asset.saved}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section className="border-t border-zinc-200/80 dark:border-zinc-800/80">
          <div className="max-w-6xl mx-auto px-6 py-16 md:py-20">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
              {capabilities.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="space-y-3">
                    <div className="w-9 h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] flex items-center justify-center text-zinc-900 dark:text-zinc-100">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h2 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
                      {item.title}
                    </h2>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Understated Bottom CTA */}
        <section className="border-t border-zinc-200/80 dark:border-zinc-800/80 bg-white/60 dark:bg-[#111114]/50">
          <div className="max-w-6xl mx-auto px-6 py-14 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                Ready to inspect your media library?
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                Sign in with Clerk to upload videos, crop social assets, and
                manage shareable links.
              </p>
            </div>
            <Link
              href="/home"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-white dark:text-zinc-950 text-xs font-medium transition-colors shrink-0"
            >
              Enter Nebula Vault
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 py-7">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-zinc-400" />
            <span>Nebula Vault</span>
          </div>
          <div className="flex items-center gap-5 font-mono text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Clerk Auth
            </span>
            <span>Next.js 15</span>
            <span>Prisma + Neon</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
