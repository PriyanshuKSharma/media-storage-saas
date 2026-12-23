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
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

const shortcuts = [
  { keys: "⌘ K / Ctrl K", action: "Open Quick Command Palette" },
  { keys: "ESC", action: "Close Preview Modal or Command Palette" },
  { keys: "↑ / ↓ + Enter", action: "Navigate & Execute Palette Commands" },
];

export default function SettingsPage() {
  const { user } = useUser();
  const { theme, setTheme } = useTheme();
  const [defaultVisibility, setDefaultVisibility] = useState<"public" | "private">(
    "private"
  );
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

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-[11px] font-mono uppercase tracking-wider text-indigo-500">
          Preferences
        </p>
        <h2 className="text-xl font-semibold tracking-tight mt-0.5">
          Workspace Settings
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          Configure appearance, default Drive sharing behavior, and account
          details.
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold">Appearance</h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Aligned with Nebula parent-company Obsidian Carbon and Light Ink
            themes.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => setTheme("dark")}
            className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
              theme === "dark"
                ? "border-indigo-500 bg-indigo-500/10"
                : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
            }`}
          >
            <span className="flex items-center gap-3 text-sm font-medium">
              <Moon className="w-4 h-4 text-indigo-500" />
              Obsidian Carbon Dark
            </span>
            {theme === "dark" && <Check className="w-4 h-4 text-indigo-500" />}
          </button>

          <button
            onClick={() => setTheme("light")}
            className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
              theme === "light"
                ? "border-indigo-500 bg-indigo-500/10"
                : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
            }`}
          >
            <span className="flex items-center gap-3 text-sm font-medium">
              <Sun className="w-4 h-4 text-amber-500" />
              Crisp Light Ink
            </span>
            {theme === "light" && <Check className="w-4 h-4 text-indigo-500" />}
          </button>
          <button
            onClick={() => setTheme("christmas")}
            className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
              theme === "christmas"
                ? "border-emerald-500 bg-emerald-500/10"
                : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
            }`}
          >
            <div className="flex items-center gap-3">
              <Snowflake className="w-5 h-5 text-emerald-400" />
              <div>
                <p className="text-sm font-medium">Christmas Noel</p>
                <p className="text-xs text-zinc-500">
                  Interactive snowfall &amp; twinkling lights
                </p>
              </div>
            </div>
            {theme === "christmas" && (
              <span className="text-[11px] font-mono text-emerald-400">
                Active
              </span>
            )}
          </button>
          <button
            onClick={() => setTheme("interactive")}
            className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
              theme === "interactive"
                ? "border-cyan-500 bg-cyan-500/10"
                : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
            }`}
          >
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              <div>
                <p className="text-sm font-medium">Nebula Interactive</p>
                <p className="text-xs text-zinc-500">
                  Live particle constellation &amp; cursor glow
                </p>
              </div>
            </div>
            {theme === "interactive" && (
              <span className="text-[11px] font-mono text-cyan-400">
                Active
              </span>
            )}
          </button>
        </div>
      </section>

      {/* Default Drive Visibility */}
      <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Default Upload Visibility</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Choose whether new uploads appear in Global Drive or stay Private
              by default.
            </p>
          </div>
          {savedToast && (
            <span className="text-xs font-mono text-emerald-500">Saved</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => handleVisibilityChange("public")}
            className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
              defaultVisibility === "public"
                ? "border-emerald-500/60 bg-emerald-500/5"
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

          <button
            onClick={() => handleVisibilityChange("private")}
            className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
              defaultVisibility === "private"
                ? "border-indigo-500 bg-indigo-500/5"
                : "border-zinc-200 dark:border-zinc-800"
            }`}
          >
            <span className="flex items-center gap-3 text-xs font-medium">
              <Lock className="w-4 h-4 text-zinc-400" />
              Private (My Drive Only)
            </span>
            {defaultVisibility === "private" && (
              <Check className="w-4 h-4 text-indigo-500" />
            )}
          </button>
        </div>
      </section>

      {/* Account & Keyboard Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-3">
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

        <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-3">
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
                <span className="text-zinc-500">{s.action}</span>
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
