"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useUser, UserButton } from "@clerk/nextjs";
import NebulaLogo from "@/components/NebulaLogo";
import SiteFooter from "@/components/SiteFooter";
import {
  ArrowRight,
  Film,
  Sparkles,
  Share2,
  Zap,
  HardDrive,
  Link2,
  DollarSign,
  Sun,
  Moon,
  Check,
  CheckCircle2,
  ArrowUpRight,
  Rocket,
  Crown,
  ChevronDown,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import {
  SubscriptionPlanId,
  formatPlanPrice,
  subscriptionPlans,
} from "@/lib/subscriptionPlans";

const capabilities = [
  {
    icon: HardDrive,
    title: "Personal & Global Cloud Drive",
    description:
      "Organize nested folders, star favorites, preview videos/PDFs/images inline, rename, duplicate, move, and manage Trash—just like Google Drive.",
  },
  {
    icon: Zap,
    title: "Direct Signed Edge Uploads",
    description:
      "Browser streams up to 100 MB straight to Cloudinary via HMAC-SHA1 tokens—completely bypassing Vercel serverless payload limits.",
  },
  {
    icon: Link2,
    title: "On-Site Drive Connect & URL Import",
    description:
      "One-click PostgreSQL schema bootstrap plus direct import from public Google Drive share links or remote asset URLs.",
  },
  {
    icon: DollarSign,
    title: "Nebula FinOps Cost Intelligence",
    description:
      "Track live storage footprint, compression ratios, and simulate USD/INR cloud costs across personal and enterprise tiers.",
  },
  {
    icon: Sparkles,
    title: "AI Subject-Aware Social Crops",
    description:
      "Upload a master image once and export precision-framed assets across 8 social aspect ratios using auto-gravity framing.",
  },
  {
    icon: Share2,
    title: "Instant Public & Private Sharing",
    description:
      "Toggle any file between Private My Drive and Global Drive with clean /f/[id] share pages and real-time download telemetry.",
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
    name: "nebula-architecture-spec.pdf",
    raw: "18.4 MB",
    optimized: "18.4 MB",
    saved: "Indexed",
    duration: "PDF · 24p",
  },
  {
    name: "release-teaser-1080p.mp4",
    raw: "28.6 MB",
    optimized: "7.8 MB",
    saved: "-73%",
    duration: "00:52",
  },
];

const faqs = [
  {
    q: "How is Nebula Vault related to Nebula Cloud Platform?",
    a: "Nebula Vault is the global cloud drive and media storage product under the Nebula Cloud Platform suite, sharing the same visual architecture, FinOps costing philosophy, and unified Nebula identity.",
  },
  {
    q: "Does it support full Google Drive workflows?",
    a: "Yes—nested folders, multi-file and folder uploads, inline previews (video, image, audio, PDF), rename, move, duplicate, star, bulk selection actions, Trash recovery, and instant public /f/[id] share links.",
  },
  {
    q: "Can I start free and upgrade in USD or INR?",
    a: "Yes. Basic starts at $0 / ₹0 per month with 25 GB storage. Professional ($4 / ₹370/mo) unlocks 2 TB and advanced FinOps telemetry, while Enterprise ($199 / ₹16,000/mo) adds multi-org governance and SSO.",
  },
  {
    q: "How do I connect a database or import Google Drive files?",
    a: "Visit /connect on the site to run live health diagnostics, auto-initialize your PostgreSQL Drive schema in one click, or paste public Google Drive share links to ingest files straight into your vault.",
  },
];

const planIcons: Record<SubscriptionPlanId, React.ReactNode> = {
  basic: <Rocket className="w-5 h-5" />,
  pro: <Zap className="w-5 h-5" />,
  enterprise: <Crown className="w-5 h-5" />,
};

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { isLoaded, isSignedIn, user } = useUser();
  const [currency, setCurrency] = useState<"usd" | "inr">("usd");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      {/* Subtle Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-[#FAFAFA]/85 dark:bg-[#09090B]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-15 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <NebulaLogo size={30} className="shrink-0" />
            <div className="leading-tight">
              <span className="block font-semibold tracking-tight text-sm">
                Nebula Vault
              </span>
              <span className="block text-[9px] font-mono uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
                Nebula Cloud
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <a
              href="#features"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
            >
              Features
            </a>
            <a
              href="#pricing"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
            >
              Pricing
            </a>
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
              href="/docs"
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
            >
              Docs
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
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
              <div className="flex items-center gap-2.5">
                <Link
                  href="/home"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
                >
                  Open Drive
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <div className="flex items-center gap-2 pl-1">
                  <span className="hidden sm:inline text-xs font-medium text-zinc-700 dark:text-zinc-300 max-w-[120px] truncate">
                    {user?.firstName || user?.username || "Account"}
                  </span>
                  <UserButton afterSignOutUrl="/" />
                </div>
              </div>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="hidden sm:inline-flex px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/home"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
                >
                  Open Drive
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-6 pt-16 pb-16 md:pt-24 md:pb-20">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Nebula Cloud Platform · Global Drive &amp; Media Vault
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-[1.08]">
              Your global cloud drive, engineered with{" "}
              <span className="text-indigo-600 dark:text-indigo-400">
                FinOps precision.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
              Store, organize, preview, and share videos, documents, images, and
              archives at edge speed. Connect external drives, track real-time
              compression savings, and scale from 25 GB free to enterprise
              multi-org governance.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/home"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
              >
                Launch Global Drive
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/connect"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] hover:bg-zinc-50 dark:hover:bg-zinc-900 text-sm font-medium transition-colors"
              >
                Connect Drive
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
              >
                View Pricing
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Architectural Workspace Preview */}
          <div className="mt-14 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#111116] shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500">
              <div className="flex items-center gap-2 font-mono">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>nebula-vault / global-drive</span>
              </div>
              <span className="font-mono text-[11px]">
                Direct Signed Upload · 100 MB/file
              </span>
            </div>

            <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-4 space-y-3">
                <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-4 bg-zinc-50/70 dark:bg-[#18181B]/60">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                    Average Bandwidth Saved
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold font-mono text-emerald-600 dark:text-emerald-400">
                    74.8%
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Automatic edge compression + CDN caching
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-4 bg-zinc-50/70 dark:bg-[#18181B]/60">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                    Direct Browser Streaming
                  </p>
                  <p className="mt-1.5 text-base font-semibold">
                    Up to 100 MB per asset
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Zero Vercel 4.5 MB payload bottlenecks
                  </p>
                </div>
              </div>

              <div className="lg:col-span-8 rounded-xl border border-zinc-200/80 dark:border-zinc-800 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-[#18181B]/70 flex items-center justify-between text-[11px] font-mono text-zinc-500">
                  <span>RECENT VAULT ASSETS</span>
                  <span>RAW → EDGE OPTIMIZED</span>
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
                            {asset.duration} · Global Vault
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
        </section>

        {/* Capabilities Grid */}
        <section
          id="features"
          className="border-t border-zinc-200/80 dark:border-zinc-800/80"
        >
          <div className="max-w-6xl mx-auto px-6 py-16 md:py-20 space-y-10">
            <div className="max-w-2xl space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                Platform Capabilities
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Everything you expect from a modern cloud drive—plus FinOps.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {capabilities.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#111116] p-6 space-y-3"
                  >
                    <div className="w-9 h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pricing Section (matching Nebula Cloud Platform) */}
        <section
          id="pricing"
          className="border-t border-zinc-200/80 dark:border-zinc-800/80 bg-white/50 dark:bg-[#0D0D12]/60"
        >
          <div className="max-w-6xl mx-auto px-6 py-16 md:py-20 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                  Transparent Pricing
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                  Simple plans aligned with Nebula Cloud.
                </h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Start free with 25 GB and switch between USD and INR anytime.
                </p>
              </div>

              <div className="inline-flex items-center self-start rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 p-1">
                <button
                  type="button"
                  onClick={() => setCurrency("usd")}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    currency === "usd"
                      ? "bg-indigo-600 text-white"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                  }`}
                >
                  USD ($)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency("inr")}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    currency === "inr"
                      ? "bg-indigo-600 text-white"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                  }`}
                >
                  INR (₹)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {subscriptionPlans.map((plan) => (
                <div
                  key={plan.id}
                  className={`relative flex flex-col rounded-2xl border p-7 bg-white dark:bg-[#111116] ${
                    plan.popular
                      ? "border-indigo-500/60 shadow-lg shadow-indigo-500/10"
                      : "border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  {plan.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-wider px-3.5 py-1 rounded-full">
                      Most Popular
                    </span>
                  )}

                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`h-10 w-10 rounded-xl flex items-center justify-center border ${
                        plan.tone === "blue"
                          ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                          : plan.tone === "purple"
                          ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
                          : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20"
                      }`}
                    >
                      {planIcons[plan.id]}
                    </div>
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300">
                      {plan.quotaLabel}
                    </span>
                  </div>

                  <h3 className="text-lg font-semibold">{plan.name}</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 min-h-[32px]">
                    {plan.description}
                  </p>

                  <div className="mt-5 pb-5 border-b border-zinc-200 dark:border-zinc-800 flex items-baseline gap-1">
                    <span className="text-3xl font-bold font-mono">
                      {formatPlanPrice(plan, currency)}
                    </span>
                    <span className="text-xs text-zinc-500">/ month</span>
                  </div>

                  <ul className="mt-5 space-y-2.5 flex-1">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300"
                      >
                        <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/pricing"
                    className={`mt-7 w-full text-center py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors ${
                      plan.popular
                        ? "bg-indigo-600 hover:bg-indigo-500 text-white"
                        : "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:opacity-90"
                    }`}
                  >
                    {plan.price.usd === 0
                      ? "Start Free"
                      : `Choose ${plan.name}`}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section
          id="faq"
          className="border-t border-zinc-200/80 dark:border-zinc-800/80"
        >
          <div className="max-w-4xl mx-auto px-6 py-16 md:py-20 space-y-8">
            <div className="space-y-2 text-center">
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                Frequently Asked Questions
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Answers before you launch
              </h2>
            </div>

            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] divide-y divide-zinc-200 dark:divide-zinc-800">
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="p-5">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left"
                    >
                      <span className="text-sm font-semibold">{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
