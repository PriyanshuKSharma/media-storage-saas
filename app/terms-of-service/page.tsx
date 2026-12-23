"use client";

import React from "react";
import { FileText } from "lucide-react";
import PublicInfoLayout from "@/components/PublicInfoLayout";

const terms = [
  {
    title: "1. Platform Scope & Acceptance",
    body: "By accessing Nebula Vault (part of the Nebula Cloud Platform), you agree to these terms governing cloud file storage, media transcoding, public link sharing, and FinOps usage analytics.",
  },
  {
    title: "2. Account Responsibility & Content Ownership",
    body: "You retain 100% ownership of all files, videos, documents, and folders you upload. You are responsible for ensuring you hold rights to share any asset marked as Public in the Global Drive.",
  },
  {
    title: "3. Subscriptions, Quotas & Billing",
    body: "Basic accounts include 25 GB of storage at $0 / ₹0 per month. Paid Professional and Enterprise tiers expand pooled storage quotas, connected drives, and FinOps telemetry. Plan upgrades or downgrades apply without data loss.",
  },
  {
    title: "4. Acceptable Use & Fair Limits",
    body: "Automated abuse, distribution of malware, or attempts to bypass authentication or signed upload limits are prohibited and may result in workspace suspension.",
  },
  {
    title: "5. Availability & Service Modifications",
    body: "Nebula Vault is engineered for high availability across serverless edge and managed PostgreSQL infrastructure. We may roll out schema improvements and security patches to maintain platform reliability.",
  },
];

export default function TermsOfServicePage() {
  return (
    <PublicInfoLayout
      eyebrow="Legal & Governance"
      title="Terms of Service"
      description="Clear operational terms for using Nebula Vault Global Drive, connected storage, and subscription tiers."
      accent="amber"
      icon={<FileText className="w-6 h-6" />}
    >
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] divide-y divide-zinc-200 dark:divide-zinc-800">
        {terms.map((item) => (
          <section key={item.title} className="p-6 space-y-2">
            <h2 className="text-base font-semibold">{item.title}</h2>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {item.body}
            </p>
          </section>
        ))}
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Effective Date: December 2026 · Nebula Cloud Platform.
      </p>
    </PublicInfoLayout>
  );
}
