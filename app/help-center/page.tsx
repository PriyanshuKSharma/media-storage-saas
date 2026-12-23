"use client";

import React, { useState } from "react";
import Link from "next/link";
import { HelpCircle, Search, ArrowRight, Link2, DollarSign, BookOpen } from "lucide-react";
import PublicInfoLayout from "@/components/PublicInfoLayout";

const faqs = [
  {
    q: "How do I connect or initialize Nebula Vault Drive on a fresh deployment?",
    a: "Open /connect and click 'Sync & Initialize Drive'. Nebula Vault automatically verifies PostgreSQL connectivity and creates the Folder and VaultItem tables if they do not exist yet.",
  },
  {
    q: "Can I import files directly from Google Drive or a public URL?",
    a: "Yes. Go to Connect Drive (/connect), paste any public Google Drive share link (drive.google.com/file/d/...) or direct file URL, and Nebula Vault will ingest and index it directly into your Drive.",
  },
  {
    q: "What file types and sizes are supported?",
    a: "Videos, images, PDFs, Office documents, audio, and archives up to 100 MB per file via direct signed Cloudinary uploads. Videos also receive automatic edge compression telemetry.",
  },
  {
    q: "How do Global Drive and My Drive differ?",
    a: "Global Drive displays public files shared across the platform so anyone can preview or download via /f/[id]. My Drive shows all your personal files (both private and public) with full folder organization.",
  },
  {
    q: "How does Nebula Vault pricing work in USD and INR?",
    a: "Basic is free ($0 / ₹0) with 25 GB storage, Professional is $4 / ₹370 per month for 2 TB and advanced FinOps telemetry, and Enterprise is $199 / ₹16,000 per month for unlimited multi-org governance.",
  },
];

export default function HelpCenterPage() {
  const [query, setQuery] = useState("");
  const filtered = faqs.filter(
    (item) =>
      item.q.toLowerCase().includes(query.toLowerCase()) ||
      item.a.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <PublicInfoLayout
      eyebrow="Support & Guides"
      title="Help Center"
      description="Quick answers for connecting your Drive, importing Google Drive files, managing folders, and understanding FinOps pricing."
      accent="indigo"
      icon={<HelpCircle className="w-6 h-6" />}
    >
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search help articles, drive sync, pricing, or sharing..."
          className="w-full pl-11 pr-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            href: "/connect",
            icon: Link2,
            title: "Connect & Sync Drive",
            desc: "Run live diagnostics or import files from Google Drive URLs.",
          },
          {
            href: "/pricing",
            icon: DollarSign,
            title: "Plans & Pricing",
            desc: "Compare Basic, Professional, and Enterprise tiers in USD or INR.",
          },
          {
            href: "/docs",
            icon: BookOpen,
            title: "API & Architecture",
            desc: "Explore REST endpoints, signed uploads, and schema details.",
          },
        ].map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="group rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] p-5 hover:border-indigo-500/40 transition-colors"
          >
            <card.icon className="w-5 h-5 text-indigo-500 mb-3" />
            <p className="text-sm font-semibold flex items-center justify-between">
              {card.title}
              <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-indigo-500 transition-colors" />
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5">
              {card.desc}
            </p>
          </Link>
        ))}
      </div>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] divide-y divide-zinc-200 dark:divide-zinc-800">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-500">
            No matching articles found. Try another keyword or reach out on{" "}
            <Link href="/contact-us" className="text-indigo-500 hover:underline">
              Contact Us
            </Link>
            .
          </div>
        ) : (
          filtered.map((item) => (
            <div key={item.q} className="p-6 space-y-2">
              <h2 className="text-sm font-semibold">{item.q}</h2>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {item.a}
              </p>
            </div>
          ))
        )}
      </div>
    </PublicInfoLayout>
  );
}
