"use client";

import React from "react";
import { ShieldCheck, Lock, Database, Globe } from "lucide-react";
import PublicInfoLayout from "@/components/PublicInfoLayout";

const sections = [
  {
    id: "collection",
    title: "1. Information We Collect",
    body: "When you sign in via Clerk authentication and upload or organize assets in Nebula Vault, we store your account identifier, display name, folder structure, and file metadata (filename, MIME type, byte telemetry, and sharing visibility) in PostgreSQL.",
  },
  {
    id: "storage",
    title: "2. Media Storage & Direct Signed Uploads",
    body: "Files uploaded to Nebula Vault stream directly from your browser to Cloudinary via short-lived HMAC-SHA1 signed tokens. Raw media bytes never sit on intermediate serverless buffers, reducing exposure and latency.",
  },
  {
    id: "visibility",
    title: "3. Public vs. Private Drive Controls",
    body: "Every file and folder supports explicit Public (Global Drive) or Private (My Drive) visibility. Private files require authenticated ownership to view, preview, or download. Public files are accessible via their dedicated /f/[id] share URL.",
  },
  {
    id: "security",
    title: "4. Security, Retention & Deletion",
    body: "All transit uses TLS 1.3 encryption. Moving an item to Trash hides it immediately from active views; permanently deleting an item removes both the PostgreSQL record and the underlying Cloudinary asset.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <PublicInfoLayout
      eyebrow="Legal & Governance"
      title="Privacy Policy"
      description="How Nebula Vault and the Nebula Cloud Platform handle account data, uploaded media, and access controls."
      accent="emerald"
      icon={<ShieldCheck className="w-6 h-6" />}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            icon: Lock,
            label: "Signed Edge Uploads",
            detail: "HMAC-SHA1 authenticated direct transfers.",
          },
          {
            icon: Database,
            label: "Scoped Ownership",
            detail: "Row-level ownership checks on all mutations.",
          },
          {
            icon: Globe,
            label: "Explicit Sharing",
            detail: "Switch any file between Global and Private anytime.",
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] p-4"
          >
            <card.icon className="w-4 h-4 text-emerald-500 mb-2" />
            <p className="text-sm font-semibold">{card.label}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {card.detail}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] divide-y divide-zinc-200 dark:divide-zinc-800">
        {sections.map((section) => (
          <section key={section.id} id={section.id} className="p-6 space-y-2">
            <h2 className="text-base font-semibold">{section.title}</h2>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {section.body}
            </p>
          </section>
        ))}
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Last updated: December 2026 · Nebula Cloud Platform Legal &amp; Trust.
      </p>
    </PublicInfoLayout>
  );
}
