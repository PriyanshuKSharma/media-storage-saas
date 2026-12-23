"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import {
  Check,
  Zap,
  Rocket,
  Crown,
  Globe,
  Star,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import {
  SubscriptionPlanId,
  formatPlanPrice,
  getSubscriptionPlan,
  isSubscriptionPlanId,
  subscriptionPlans,
} from "@/lib/subscriptionPlans";

const planIcons: Record<SubscriptionPlanId, React.ReactNode> = {
  basic: <Rocket className="w-5 h-5" />,
  pro: <Zap className="w-5 h-5" />,
  enterprise: <Crown className="w-5 h-5" />,
};

export default function PricingPage() {
  const [currency, setCurrency] = useState<"usd" | "inr">("inr");
  const [currentPlanId, setCurrentPlanId] =
    useState<SubscriptionPlanId>("basic");
  const { isLoaded, isSignedIn } = useUser();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("nv-subscription-plan");
    if (isSubscriptionPlanId(saved)) {
      setCurrentPlanId(saved);
    }
    if (isLoaded && isSignedIn) {
      fetch("/api/user/profile")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.planId && isSubscriptionPlanId(data.planId)) {
            setCurrentPlanId(data.planId);
            window.localStorage.setItem("nv-subscription-plan", data.planId);
            window.dispatchEvent(new Event("nv-plan-updated"));
          }
        })
        .catch(() => {});
    }
  }, [isLoaded, isSignedIn]);

  const currentPlan = getSubscriptionPlan(currentPlanId);

  const handleSelectPlan = async (planId: SubscriptionPlanId) => {
    setCurrentPlanId(planId);
    window.localStorage.setItem("nv-subscription-plan", planId);
    window.dispatchEvent(new Event("nv-plan-updated"));
    if (isSignedIn) {
      await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      }).catch(() => {});
    }
    const selected = getSubscriptionPlan(planId);
    setStatusMessage(
      `Active subscription updated to ${selected.name} (${selected.quotaLabel} vault quota)${isSignedIn ? " and synced across all your devices" : ""}.`
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      {/* Hero Banner matching Nebula Cloud Subscriptions */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[11px] font-mono uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
            <Star className="w-3 h-3" />
            Flexible Plans · Nebula Cloud Suite
          </div>
          <div className="flex items-center gap-3">
            <Globe className="w-7 h-7 text-indigo-500 shrink-0" />
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Choose Your Plan
            </h1>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
            Predictable monthly subscriptions across Nebula Vault Global Drive
            and FinOps telemetry. Scale storage and governance as you grow.
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              Current plan: {currentPlan.name} ({currentPlan.quotaLabel})
            </span>
          </div>
        </div>

        {/* USD / INR Toggle matching Nebula Cloud */}
        <div className="inline-flex items-center self-start lg:self-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900/80 p-1">
          <button
            type="button"
            onClick={() => setCurrency("usd")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              currency === "usd"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
            }`}
          >
            USD ($)
          </button>
          <button
            type="button"
            onClick={() => setCurrency("inr")}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              currency === "inr"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
            }`}
          >
            INR (₹)
          </button>
        </div>
      </section>

      {statusMessage && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-4">
          <span>{statusMessage}</span>
          <Link
            href="/storage"
            className="inline-flex items-center gap-1 text-xs font-semibold underline shrink-0"
          >
            Open FinOps Simulator
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* 3-Column Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {subscriptionPlans.map((plan) => {
          const isCurrent = plan.id === currentPlanId;
          return (
            <div
              key={plan.id}
              className={`relative flex flex-col rounded-2xl border p-7 transition-all ${
                isCurrent
                  ? "border-emerald-500/60 bg-white dark:bg-[#111116] shadow-lg shadow-emerald-500/10"
                  : plan.popular
                  ? "border-indigo-500/55 bg-white dark:bg-[#111116] shadow-lg shadow-indigo-500/10"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] hover:border-zinc-300 dark:hover:border-zinc-700"
              }`}
            >
              {isCurrent ? (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider px-3.5 py-1 rounded-full">
                  Current Plan
                </div>
              ) : plan.popular ? (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-wider px-3.5 py-1 rounded-full">
                  Most Popular
                </div>
              ) : null}

              <div
                className={`h-11 w-11 rounded-xl flex items-center justify-center mb-5 border ${
                  plan.tone === "blue"
                    ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                    : plan.tone === "purple"
                    ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
                    : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20"
                }`}
              >
                {planIcons[plan.id]}
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">{plan.name}</h2>
                <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300">
                  {plan.quotaLabel}
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 min-h-[34px]">
                {plan.description}
              </p>
              <p className="mt-2 text-[10px] font-mono text-indigo-600 dark:text-indigo-400 bg-indigo-500/8 border border-indigo-500/15 rounded-lg px-2.5 py-1.5">
                {plan.infraBacking}
              </p>

              <div className="mt-5 pb-5 border-b border-zinc-200 dark:border-zinc-800 flex items-baseline gap-1">
                <span className="text-3xl font-bold font-mono tracking-tight">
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

              <button
                type="button"
                disabled={isCurrent}
                onClick={() => handleSelectPlan(plan.id)}
                className={`mt-7 w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition-all ${
                  isCurrent
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 cursor-default"
                    : plan.popular
                    ? "bg-indigo-600 hover:bg-indigo-500 text-white"
                    : "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:opacity-90"
                }`}
              >
                {isCurrent ? "Current Plan" : `Switch to ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Real Infrastructure Cost Transparency (Cloudinary + Clerk + Neon) */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] p-6 space-y-4">
        <div className="space-y-1">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
            Real Cloud Unit Economics
          </p>
          <h2 className="text-lg font-semibold">
            Backed by Real Cloudinary, Clerk &amp; Neon Postgres Charges
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Nebula Vault plans are priced transparently against actual 2026 underlying provider rates.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 font-mono">
                <th className="py-2.5 pr-4">Provider</th>
                <th className="py-2.5 pr-4">Role in Nebula Vault</th>
                <th className="py-2.5 pr-4">Free Tier</th>
                <th className="py-2.5">Paid Scaling Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
              <tr>
                <td className="py-3 pr-4 font-semibold">Cloudinary</td>
                <td className="py-3 pr-4 text-zinc-600 dark:text-zinc-400">Media storage, CDN &amp; video transcoding</td>
                <td className="py-3 pr-4 font-mono">25 credits/mo ($0)</td>
                <td className="py-3 font-mono">Plus $99/mo (225 cr) · Advanced $249/mo (600 cr) · 1 cr = 1 GB</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold">Clerk Auth</td>
                <td className="py-3 pr-4 text-zinc-600 dark:text-zinc-400">Multi-user login, sessions &amp; SSO</td>
                <td className="py-3 pr-4 font-mono">50,000 MRUs ($0)</td>
                <td className="py-3 font-mono">Pro $25/mo (+$0.02/extra MRU) · Business $300/mo</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold">Neon Postgres</td>
                <td className="py-3 pr-4 text-zinc-600 dark:text-zinc-400">Drive metadata, folders &amp; cross-device sync</td>
                <td className="py-3 pr-4 font-mono">Serverless Free ($0)</td>
                <td className="py-3 font-mono">Launch $0.106/CU-hr · Scale $0.222/CU-hr + $0.35/GB-mo</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom FinOps callout */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold">
              Need custom FinOps cost projections or enterprise SAML SSO?
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Estimate your exact compression savings in the Storage FinOps
              console or contact our enterprise team.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/storage"
            className="px-3.5 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
          >
            Storage &amp; Costing
          </Link>
          <Link
            href="/contact-us"
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
          >
            Contact Sales
          </Link>
        </div>
      </div>
    </div>
  );
}
