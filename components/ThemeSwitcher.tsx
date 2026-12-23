"use client";

import React, { useEffect, useRef, useState } from "react";
import { Moon, Sun, Snowflake, Sparkles, Check } from "lucide-react";
import { Theme, useTheme } from "@/components/ThemeProvider";

const THEME_OPTIONS: Array<{
  id: Theme;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  {
    id: "dark",
    label: "Obsidian Dark",
    desc: "High-contrast dark mode",
    icon: Moon,
    accent: "text-indigo-400",
  },
  {
    id: "light",
    label: "Light Ink",
    desc: "Crisp daylight surfaces",
    icon: Sun,
    accent: "text-amber-500",
  },
  {
    id: "christmas",
    label: "Christmas Noel",
    desc: "Snowfall & fairy lights",
    icon: Snowflake,
    accent: "text-emerald-400",
  },
  {
    id: "interactive",
    label: "Nebula Interactive",
    desc: "Live starfield & cursor glow",
    icon: Sparkles,
    accent: "text-cyan-400",
  },
];

export default function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const current =
    THEME_OPTIONS.find((opt) => opt.id === theme) || THEME_OPTIONS[0];
  const CurrentIcon = current.icon;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Switch theme"
        title={`Theme: ${current.label}`}
        className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13131A] text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors text-xs font-medium"
      >
        <CurrentIcon className={`w-3.5 h-3.5 ${current.accent}`} />
        <span className="hidden md:inline">{current.label.split(" ")[0]}</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13131A] shadow-xl shadow-black/20 p-1.5 z-50">
          <p className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-400">
            Appearance &amp; Mood
          </p>
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = opt.id === theme;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTheme(opt.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors ${
                  active
                    ? "bg-indigo-500/12 text-indigo-600 dark:text-indigo-300"
                    : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${opt.accent}`} />
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{opt.label}</p>
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                      {opt.desc}
                    </p>
                  </div>
                </div>
                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
