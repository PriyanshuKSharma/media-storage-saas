"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import InteractiveThemeCanvas from "@/components/InteractiveThemeCanvas";

export type Theme =
  | "light"
  | "paper"
  | "glacier"
  | "mint"
  | "dark"
  | "interactive";

export type FestivalTheme = "none" | "christmas";

export const LIGHT_THEMES: Theme[] = ["light", "paper", "glacier", "mint"];
export const DARK_THEMES: Theme[] = ["dark", "interactive"];
export const VALID_THEMES: Theme[] = [...LIGHT_THEMES, ...DARK_THEMES];
export const VALID_FESTIVALS: FestivalTheme[] = ["none", "christmas"];

interface ThemeContextValue {
  theme: Theme;
  festival: FestivalTheme;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setFestival: (festival: FestivalTheme) => void;
  toggleChristmas: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  festival: "none",
  isDark: true,
  toggleTheme: () => {},
  setTheme: () => {},
  setFestival: () => {},
  toggleChristmas: () => {},
});

export function isDarkTheme(t: Theme): boolean {
  return t === "dark" || t === "interactive";
}

export function encodeThemePreference(
  theme: Theme,
  festival: FestivalTheme
): string {
  return festival === "none" ? theme : `${theme}+${festival}`;
}

export function decodeThemePreference(raw?: string | null): {
  theme: Theme;
  festival: FestivalTheme;
} {
  if (!raw) return { theme: "dark", festival: "none" };
  // Backward compatibility for legacy "christmas" standalone value
  if (raw === "christmas") {
    return { theme: "dark", festival: "christmas" };
  }
  const [basePart, festPart] = raw.split("+");
  const base = VALID_THEMES.includes(basePart as Theme)
    ? (basePart as Theme)
    : "dark";
  const festival = VALID_FESTIVALS.includes(festPart as FestivalTheme)
    ? (festPart as FestivalTheme)
    : "none";
  return { theme: base, festival };
}

function applyThemeToDom(nextTheme: Theme, nextFestival: FestivalTheme) {
  const root = document.documentElement;
  const darkSurface = isDarkTheme(nextTheme);

  root.classList.toggle("dark", darkSurface);
  root.classList.toggle("theme-paper", nextTheme === "paper");
  root.classList.toggle("theme-glacier", nextTheme === "glacier");
  root.classList.toggle("theme-mint", nextTheme === "mint");
  root.classList.toggle("theme-interactive", nextTheme === "interactive");
  root.classList.toggle("festival-christmas", nextFestival === "christmas");
  // Remove legacy standalone class if present
  root.classList.remove("theme-christmas");

  root.dataset.theme = nextTheme;
  root.dataset.festival = nextFestival;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useUser();
  const [theme, setThemeState] = useState<Theme>("dark");
  const [festival, setFestivalState] = useState<FestivalTheme>("none");

  useEffect(() => {
    try {
      const storedTheme = window.localStorage.getItem("nv-theme");
      const storedFestival = window.localStorage.getItem("nv-festival");
      let parsed = decodeThemePreference(storedTheme);
      if (
        storedFestival &&
        VALID_FESTIVALS.includes(storedFestival as FestivalTheme)
      ) {
        parsed = {
          theme: parsed.theme,
          festival: storedFestival as FestivalTheme,
        };
      }
      setThemeState(parsed.theme);
      setFestivalState(parsed.festival);
      applyThemeToDom(parsed.theme, parsed.festival);
    } catch {
      applyThemeToDom("dark", "none");
    }
  }, []);

  // Sync theme, festival & plan from Neon PostgreSQL when signed in so every device matches
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    fetch("/api/user/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((profile) => {
        if (!active || !profile) return;
        if (profile.theme) {
          const parsed = decodeThemePreference(profile.theme);
          setThemeState(parsed.theme);
          setFestivalState(parsed.festival);
          applyThemeToDom(parsed.theme, parsed.festival);
          try {
            window.localStorage.setItem("nv-theme", parsed.theme);
            window.localStorage.setItem("nv-festival", parsed.festival);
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

  const persistPreference = (nextTheme: Theme, nextFestival: FestivalTheme) => {
    try {
      window.localStorage.setItem("nv-theme", nextTheme);
      window.localStorage.setItem("nv-festival", nextFestival);
    } catch {
      // ignore storage errors
    }
    applyThemeToDom(nextTheme, nextFestival);

    if (isSignedIn) {
      fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          theme: encodeThemePreference(nextTheme, nextFestival),
        }),
      }).catch(() => {});
    }
  };

  const setTheme = (next: Theme) => {
    setThemeState(next);
    persistPreference(next, festival);
  };

  const setFestival = (next: FestivalTheme) => {
    setFestivalState(next);
    persistPreference(theme, next);
  };

  const toggleChristmas = () => {
    const next: FestivalTheme = festival === "christmas" ? "none" : "christmas";
    setFestival(next);
  };

  const toggleTheme = () => {
    const idx = VALID_THEMES.indexOf(theme);
    const next = VALID_THEMES[(idx + 1) % VALID_THEMES.length];
    setTheme(next);
  };

  const isDark = isDarkTheme(theme);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        festival,
        isDark,
        toggleTheme,
        setTheme,
        setFestival,
        toggleChristmas,
      }}
    >
      <InteractiveThemeCanvas
        theme={theme}
        festival={festival}
        isDark={isDark}
      />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
