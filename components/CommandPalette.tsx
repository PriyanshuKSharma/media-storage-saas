"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Globe,
  HardDrive,
  Star,
  Trash2,
  Upload,
  Share2,
  DollarSign,
  Sun,
  Moon,
  Home,
  X,
  ArrowRight,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

interface CommandItem {
  id: string;
  label: string;
  section: "Drive" | "Studio & FinOps" | "Actions";
  shortcut?: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const items: CommandItem[] = useMemo(
    () => [
      {
        id: "nav-global",
        label: "Open Global Drive",
        section: "Drive",
        shortcut: "G D",
        icon: Globe,
        onSelect: () => router.push("/home"),
      },
      {
        id: "nav-mydrive",
        label: "Open My Drive",
        section: "Drive",
        shortcut: "G M",
        icon: HardDrive,
        onSelect: () => router.push("/home?view=my-drive"),
      },
      {
        id: "nav-starred",
        label: "View Starred Files",
        section: "Drive",
        icon: Star,
        onSelect: () => router.push("/home?view=starred"),
      },
      {
        id: "nav-trash",
        label: "Open Trash",
        section: "Drive",
        icon: Trash2,
        onSelect: () => router.push("/home?view=trash"),
      },
      {
        id: "nav-storage",
        label: "Storage & FinOps Costing",
        section: "Studio & FinOps",
        shortcut: "G C",
        icon: DollarSign,
        onSelect: () => router.push("/storage"),
      },
      {
        id: "nav-upload",
        label: "Video Compression Uploader",
        section: "Studio & FinOps",
        shortcut: "G U",
        icon: Upload,
        onSelect: () => router.push("/video-upload"),
      },
      {
        id: "nav-social",
        label: "Social Share Studio",
        section: "Studio & FinOps",
        shortcut: "G S",
        icon: Share2,
        onSelect: () => router.push("/social-share"),
      },
      {
        id: "nav-landing",
        label: "View Overview Page",
        section: "Actions",
        icon: Home,
        onSelect: () => router.push("/"),
      },
      {
        id: "act-theme",
        label:
          theme === "dark"
            ? "Switch to Light Mode"
            : "Switch to Obsidian Dark Mode",
        section: "Actions",
        shortcut: "T",
        icon: theme === "dark" ? Sun : Moon,
        onSelect: () => toggleTheme(),
      },
    ],
    [router, theme, toggleTheme]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, filtered, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[16vh] px-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-lg rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
          <Search className="w-4 h-4 text-zinc-500 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to Drive views, FinOps costing, or actions..."
            className="w-full bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            aria-label="Close command palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">
              No matching commands.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.onSelect();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    active
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                      : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="font-medium">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    {item.shortcut && (
                      <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400">
                        {item.shortcut}
                      </kbd>
                    )}
                    {active && <ArrowRight className="w-3.5 h-3.5" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between px-4 py-2 border-t border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-500">
          <span>Use ↑↓ to navigate · ↵ to select</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
