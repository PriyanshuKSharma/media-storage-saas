"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import InteractiveThemeCanvas from "@/components/InteractiveThemeCanvas";

export type Theme = "dark" | "light" | "christmas" | "interactive";

const VALID_THEMES: Theme[] = ["dark", "light", "christmas", "interactive"];

interface ThemeContextValue {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  isDark: true,
  toggleTheme: () => {},
  setTheme: () => {},
});

function applyThemeToDom(next: Theme) {
  const root = document.documentElement;
  const darkSurface = next !== "light";
  root.classList.toggle("dark", darkSurface);
  root.classList.toggle("theme-christmas", next === "christmas");
  root.classList.toggle("theme-interactive", next === "interactive");
  root.dataset.theme = next;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useUser();
  const [theme, setThemeState] = useState<Theme>("dark");

  useEffect(() => {
    const stored = window.localStorage.getItem("nv-theme") as Theme | null;
    const initial: Theme =
      stored && VALID_THEMES.includes(stored) ? stored : "dark";
    setThemeState(initial);
    applyThemeToDom(initial);
  }, []);

  // Sync theme & plan from Neon PostgreSQL when signed in so every device matches
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    fetch("/api/user/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((profile) => {
        if (!active || !profile) return;
        if (profile.theme && VALID_THEMES.includes(profile.theme)) {
          setThemeState(profile.theme);
          applyThemeToDom(profile.theme);
          try {
            window.localStorage.setItem("nv-theme", profile.theme);
          } catch {
            // ignore
          }
        }
        if (profile.planId) {
          try {
            window.localStorage.setItem("nv-subscription-plan", profile.planId);
            window.dispatchEvent(new Event("nv-plan-updated"));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isLoaded, isSignedIn]);

  const setTheme = (next: Theme) => {
    setThemeState(next);
    try {
      window.localStorage.setItem("nv-theme", next);
    } catch {
      // ignore storage errors
    }
    applyThemeToDom(next);

    if (isSignedIn) {
      fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: next }),
      }).catch(() => {});
    }
  };

  const toggleTheme = () => {
    const idx = VALID_THEMES.indexOf(theme);
    const next = VALID_THEMES[(idx + 1) % VALID_THEMES.length];
    setTheme(next);
  };

  const isDark = theme !== "light";

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme, setTheme }}>
      <InteractiveThemeCanvas theme={theme} />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
