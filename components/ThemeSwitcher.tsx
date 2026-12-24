"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Moon,
  Sun,
  Snowflake,
  Sparkles,
  Check,
  BookOpen,
  CloudSun,
  Leaf,
} from "lucide-react";
import { Theme, useTheme } from "@/components/ThemeProvider";

interface ThemeOption {
  id: Theme;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  swatch: string;
  group: "light" | "dark";
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: "light",
    label: "Light Ink",
    desc: "Crisp architectural white",
    icon: Sun,
    accent: "text-amber-500",
    swatch: "bg-[#FAFAFA] border-zinc-300",
    group: "light",
  },
  {
    id: "paper",
    label: "Warm Paper",
    desc: "Soft ivory reading canvas",
    icon: BookOpen,
    accent: "text-orange-500",
    swatch: "bg-[#FAF7F2] border-amber-300",
    group: "light",
  },
  {
    id: "glacier",
    label: "Arctic Sky",
    desc: "Cool daylight frost tint",
    icon: CloudSun,
    accent: "text-sky-500",
    swatch: "bg-[#F2F7FC] border-sky-300",
    group: "light",
  },
  {
    id: "mint",
    label: "Sage Breeze",
    desc: "Calm botanical daylight",
    icon: Leaf,
    accent: "text-emerald-600",
    swatch: "bg-[#F3F9F6] border-emerald-300",
    group: "light",
  },
  {
    id: "dark",
    label: "Obsidian Dark",
    desc: "High-contrast dark mode",
    icon: Moon,
    accent: "text-indigo-400",
    swatch: "bg-[#09090B] border-zinc-700",
    group: "dark",
  },
  {
    id: "interactive",
    label: "Nebula Interactive",
    desc: "Live starfield & cursor glow",
    icon: Sparkles,
    accent: "text-cyan-400",
    swatch: "bg-[#0B0E2A] border-indigo-500/60",
    group: "dark",
  },
];

export default function ThemeSwitcher() {
  const { theme, festival, setTheme, toggleChristmas } = useTheme();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; right: number }>({
    top: 56,
    right: 16,
  });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updatePosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    setCoords({
      top: rect.bottom + 8,
      right: Math.max(12, window.innerWidth - rect.right),
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current =
    THEME_OPTIONS.find((opt) => opt.id === theme) || THEME_OPTIONS[4];
  const CurrentIcon = current.icon;
  const christmasOn = festival === "christmas";

  const lightOptions = THEME_OPTIONS.filter((o) => o.group === "light");
  const darkOptions = THEME_OPTIONS.filter((o) => o.group === "dark");

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Switch theme and festival mode"
        aria-expanded={open}
        title={`Theme: ${current.label}${christmasOn ? " + Christmas Festival" : ""}`}
        className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13131A] text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors text-xs font-medium"
      >
        <CurrentIcon className={`w-3.5 h-3.5 ${current.accent}`} />
        <span className="hidden md:inline">{current.label.split(" ")[0]}</span>
        {christmasOn && (
          <span
            className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-red-500/15 text-red-500 dark:text-emerald-400"
            title="Christmas Festival Active"
          >
            <Snowflake className="w-2.5 h-2.5" />
          </span>
        )}
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: coords.top, right: coords.right }}
            className="fixed z-[100] w-68 rounded-2xl border border-zinc-200 dark:border-zinc-700/90 bg-white dark:bg-[#13131A] shadow-2xl shadow-black/40 p-2 space-y-2 max-h-[82vh] overflow-y-auto"
          >
            {/* Light Themes */}
            <div>
              <p className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
                Light Themes
              </p>
              <div className="space-y-0.5">
                {lightOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = opt.id === theme;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTheme(opt.id)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                        active
                          ? "bg-indigo-500/12 text-indigo-600 dark:text-indigo-300"
                          : "text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/80"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${opt.swatch}`}
                        >
                          <Icon className={`w-3.5 h-3.5 ${opt.accent}`} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-medium truncate">
                            {opt.label}
                          </p>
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
            </div>

            {/* Dark Themes */}
            <div className="pt-1.5 border-t border-zinc-200/80 dark:border-zinc-800">
              <p className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
                Dark Themes
              </p>
              <div className="space-y-0.5">
                {darkOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = opt.id === theme;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTheme(opt.id)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                        active
                          ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                          : "text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/80"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${opt.swatch}`}
                        >
                          <Icon className={`w-3.5 h-3.5 ${opt.accent}`} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-medium truncate">
                            {opt.label}
                          </p>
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
            </div>

            {/* Independent Festival Overlay */}
            <div className="pt-1.5 border-t border-zinc-200/80 dark:border-zinc-800">
              <p className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
                Festival Theming
              </p>
              <button
                type="button"
                onClick={toggleChristmas}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left transition-all ${
                  christmasOn
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/80"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-red-500/15 to-emerald-500/15 border border-red-500/20 flex items-center justify-center shrink-0">
                    <Snowflake className="w-3.5 h-3.5 text-red-500 dark:text-emerald-400" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">
                      Christmas Festival
                    </p>
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                      Santa sleigh, snow &amp; lights
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold shrink-0 ${
                    christmasOn
                      ? "bg-emerald-500 text-white"
                      : "bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  {christmasOn ? "ON" : "OFF"}
                </span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
