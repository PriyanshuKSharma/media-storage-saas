"use client";

import React from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { Github, Linkedin, Globe, ArrowUpRight } from "lucide-react";
import NebulaLogo from "@/components/NebulaLogo";
import MadeInIndiaBadge from "@/components/MadeInIndiaBadge";

const footerGroups = [
  {
    title: "Platform",
    links: [
      { label: "Features", href: "/#features" },
      { label: "Pricing", href: "/pricing" },
      { label: "Global Drive", href: "/home" },
      { label: "Connect Drive", href: "/connect" },
      { label: "Storage & FinOps", href: "/storage" },
      { label: "Activity Log", href: "/activity" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Documentation", href: "/docs" },
      { label: "Help Center", href: "/help-center" },
      { label: "FAQ", href: "/#faq" },
      { label: "Video Compression", href: "/video-upload" },
      { label: "Social Studio", href: "/social-share" },
      { label: "Settings", href: "/settings" },
    ],
  },
  {
    title: "Legal & Support",
    links: [
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Terms of Service", href: "/terms-of-service" },
      { label: "Contact Us", href: "/contact-us" },
      { label: "Sign In", href: "/sign-in" },
      { label: "Create Account", href: "/sign-up" },
    ],
  },
];

export default function SiteFooter() {
  const { isSignedIn } = useUser();
  return (
    <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 bg-white/70 dark:bg-[#0B0B0F]/90 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-6 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr] gap-10 pb-10">
          {/* Brand column */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <NebulaLogo size={32} className="shrink-0" />
              <div className="leading-tight">
                <span className="block text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                  Nebula Vault
                </span>
                <span className="block text-[10px] font-mono uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
                  Nebula Cloud Platform
                </span>
              </div>
            </Link>

            <p className="max-w-sm text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Global cloud drive, direct signed media storage, and FinOps cost
              intelligence—engineered under the Nebula Cloud Platform for
              reliable delivery and governed scale.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                All Systems Operational
              </div>
              <MadeInIndiaBadge />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <a
                href="https://github.com/PriyanshuKSharma"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="https://www.linkedin.com/in/priyanshu-kumar-sharma-333800251/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href="https://priyanshuksharma.github.io/PriyanshuKSharma/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Portfolio"
                className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
              >
                <Globe className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Link columns */}
          {footerGroups.map((group) => (
            <div key={group.title}>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-900 dark:text-zinc-100 mb-3.5">
                {group.title}
              </p>
              <ul className="space-y-2.5">
                {group.links
                  .filter(
                    (item) =>
                      !isSignedIn ||
                      (item.href !== "/sign-in" && item.href !== "/sign-up")
                  )
                  .map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="text-xs text-zinc-600 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="pt-6 border-t border-zinc-200/80 dark:border-zinc-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px] text-zinc-500 dark:text-zinc-400">
          <div className="space-y-1">
            <p>© 2026 Nebula Cloud Platform. All rights reserved.</p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-500">
              Nebula Vault Drive · Managed across PostgreSQL, Edge CDN &amp;
              Multi-Cloud Storage. Built for Enterprise Reliability.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/privacy-policy"
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              Privacy
            </Link>
            <Link
              href="/terms-of-service"
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              Terms
            </Link>
            <Link
              href="/help-center"
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              Help Center
            </Link>
            <Link
              href="/contact-us"
              className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              Contact
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
