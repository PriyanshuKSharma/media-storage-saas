"use client";

import React, { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import {
  Sun,
  Moon,
  Globe,
  Lock,
  Command,
  User as UserIcon,
  Check,
  Snowflake,
  Sparkles,
  BookOpen,
  CloudSun,
  Leaf,
} from "lucide-react";
import { Theme, useTheme } from "@/components/ThemeProvider";

const shortcuts = [
  { keys: "⌘ K / Ctrl K", action: "Open Quick Command Palette" },
  { keys: "ESC", action: "Close Preview Modal or Command Palette" },
  { keys: "↑ / ↓ + Enter", action: "Navigate & Execute Palette Commands" },
];

const lightThemeCards: Array<{
  id: Theme;
  name: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}> = [
  {
    id: "light",
    name: "Light Ink",
    desc: "Crisp architectural white",
    icon: Sun,
    iconColor: "text-amber-500",
  },
  {
    id: "paper",
    name: "Warm Paper",
    desc: "Soft ivory reading canvas",
    icon: BookOpen,
    iconColor: "text-orange-500",
  },
  {
    id: "glacier",
    name: "Arctic Sky",
    desc: "Cool daylight frost tint",
    icon: CloudSun,
    iconColor: "text-sky-500",
  },
  {
    id: "mint",
    name: "Sage Breeze",
    desc: "Calm botanical daylight",
    icon: Leaf,
    iconColor: "text-emerald-600",
  },
];

const darkThemeCards: Array<{
  id: Theme;
  name: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}> = [
  {
    id: "dark",
    name: "Obsidian Carbon Dark",
    desc: "High-contrast obsidian surfaces",
    icon: Moon,
    iconColor: "text-indigo-400",
  },
  {
    id: "interactive",
    name: "Nebula Interactive",
    desc: "Live particle constellation & cursor glow",
    icon: Sparkles,
    iconColor: "text-cyan-400",
  },
];

export default function SettingsPage() {
  const { user } = useUser();
  const { theme, festival, setTheme, toggleChristmas } = useTheme();
  const [defaultVisibility, setDefaultVisibility] = useState<
    "public" | "private"
  >("private");
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem("nv-default-visibility");
    if (stored === "private" || stored === "public") {
      setDefaultVisibility(stored);
    }
  }, []);

  const handleVisibilityChange = (next: "public" | "private") => {
    setDefaultVisibility(next);
    window.localStorage.setItem("nv-default-visibility", next);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const christmasOn = festival === "christmas";

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <div>
        <p className="text-[11px] font-mono uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
          Preferences
        </p>
        <h2 className="text-2xl font-semibold tracking-tight mt-0.5">
          Workspace Settings
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
          Configure light or dark appearance, seasonal festival overlays,
          default Drive privacy, and account details.
        </p>
      </div>

      {/* Base Appearance */}
      <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-5 shadow-xs">
        <div>
          <h3 className="text-sm font-semibold">Base Appearance</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Synced automatically across all your signed-in devices via Neon
            PostgreSQL.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Light Themes
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {lightThemeCards.map((item) => {
              const Icon = item.icon;
              const active = theme === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTheme(item.id)}
                  className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
                    active
                      ? "border-indigo-500 bg-indigo-500/10"
                      : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${item.iconColor}`} />
                    <div>
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  {active && <Check className="w-4 h-4 text-indigo-500 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-zinc-200/80 dark:border-zinc-800">
          <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Dark Themes
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {darkThemeCards.map((item) => {
              const Icon = item.icon;
              const active = theme === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTheme(item.id)}
                  className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
                    active
                      ? "border-indigo-500 bg-indigo-500/10"
                      : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${item.iconColor}`} />
                    <div>
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  {active && <Check className="w-4 h-4 text-indigo-500 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Festival Theming */}
      <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4 shadow-xs">
        <div>
          <h3 className="text-sm font-semibold">Festival Theming</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Layer seasonal animations and festive accents on top of any Light or
            Dark theme.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleChristmas}
          className={`w-full flex items-center justify-between gap-4 p-4 rounded-xl border text-left transition-all ${
            christmasOn
              ? "border-emerald-500/50 bg-emerald-500/10"
              : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500/15 to-emerald-500/15 border border-red-500/20 flex items-center justify-center shrink-0">
              <Snowflake className="w-5 h-5 text-red-500 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-sm font-semibold">
                Christmas Festival Animation
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Flying Santa Claus &amp; Rudolph sleigh, wind-reactive snowfall,
                twinkling fairy lights &amp; festive click sparkles.
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-mono font-semibold shrink-0 ${
              christmasOn
                ? "bg-emerald-500 text-white"
                : "bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
            }`}
          >
            {christmasOn ? "Enabled" : "Off"}
          </span>
        </button>
      </section>

      {/* Default Drive Visibility */}
      <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Default Upload Visibility</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Choose whether new uploads stay Private or appear in Global Drive
              by default.
            </p>
          </div>
          {savedToast && (
            <span className="text-xs font-mono text-emerald-500">Saved</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => handleVisibilityChange("private")}
            className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
              defaultVisibility === "private"
                ? "border-indigo-500 bg-indigo-500/10"
                : "border-zinc-200 dark:border-zinc-800"
            }`}
          >
            <span className="flex items-center gap-3 text-xs font-medium">
              <Lock className="w-4 h-4 text-amber-500" />
              Private (Recommended Default)
            </span>
            {defaultVisibility === "private" && (
              <Check className="w-4 h-4 text-indigo-500" />
            )}
          </button>

          <button
            onClick={() => handleVisibilityChange("public")}
            className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
              defaultVisibility === "public"
                ? "border-emerald-500/60 bg-emerald-500/10"
                : "border-zinc-200 dark:border-zinc-800"
            }`}
          >
            <span className="flex items-center gap-3 text-xs font-medium">
              <Globe className="w-4 h-4 text-emerald-500" />
              Global Public (Shared Drive)
            </span>
            {defaultVisibility === "public" && (
              <Check className="w-4 h-4 text-emerald-500" />
            )}
          </button>
        </div>
      </section>

      {/* Account & Keyboard Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-3 shadow-xs">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-indigo-500" />
            Account Identity
          </h3>
          {user ? (
            <div className="text-xs space-y-1.5 text-zinc-600 dark:text-zinc-400">
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {user.fullName || user.username || "Nebula Creator"}
              </p>
              <p className="font-mono">
                {user.emailAddresses[0]?.emailAddress}
              </p>
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              Sign in with Clerk to manage personal files and folders.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-3 shadow-xs">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Command className="w-4 h-4 text-indigo-500" />
            Keyboard Shortcuts
          </h3>
          <div className="space-y-2">
            {shortcuts.map((s) => (
              <div
                key={s.keys}
                className="flex items-center justify-between text-xs"
              >
                <span className="text-zinc-500 dark:text-zinc-400">
                  {s.action}
                </span>
                <kbd className="font-mono text-[10px] px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#18181B]">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
