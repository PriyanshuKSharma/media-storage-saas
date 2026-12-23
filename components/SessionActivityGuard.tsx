"use client";

import { useEffect, useRef } from "react";
import { useClerk, useUser } from "@clerk/nextjs";

const INACTIVITY_LIMIT_MS = 60 * 60 * 1000; // 1 hour
const CHECK_INTERVAL_MS = 30 * 1000; // check every 30s
const WRITE_THROTTLE_MS = 10 * 1000; // write to localStorage at most every 10s
const STORAGE_KEY = "nv-last-active-at";

export default function SessionActivityGuard() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const lastWriteRef = useRef<number>(0);
  const signingOutRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn || !user) {
      signingOutRef.current = false;
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      return;
    }

    const storageKey = `${STORAGE_KEY}:${user.id}`;
    const now = Date.now();

    // Check if an existing timestamp for this user already expired before tab reopen
    try {
      const savedRaw = window.localStorage.getItem(storageKey);
      const savedTs = savedRaw ? Number(savedRaw) : 0;
      if (savedTs > 0 && now - savedTs >= INACTIVITY_LIMIT_MS) {
        signingOutRef.current = true;
        window.localStorage.removeItem(storageKey);
        signOut({ redirectUrl: "/sign-in?reason=session_timeout" });
        return;
      }
      window.localStorage.setItem(storageKey, String(now));
      lastWriteRef.current = now;
    } catch {
      // ignore storage errors
    }

    const markActive = () => {
      if (signingOutRef.current) return;
      const ts = Date.now();
      if (ts - lastWriteRef.current < WRITE_THROTTLE_MS) return;
      lastWriteRef.current = ts;
      try {
        window.localStorage.setItem(storageKey, String(ts));
      } catch {
        // ignore storage errors
      }
    };

    const checkTimeout = () => {
      if (signingOutRef.current) return;
      try {
        const savedRaw = window.localStorage.getItem(storageKey);
        const lastActive = savedRaw ? Number(savedRaw) : lastWriteRef.current;
        if (lastActive > 0 && Date.now() - lastActive >= INACTIVITY_LIMIT_MS) {
          signingOutRef.current = true;
          window.localStorage.removeItem(storageKey);
          signOut({ redirectUrl: "/sign-in?reason=session_timeout" });
        }
      } catch {
        // ignore storage errors
      }
    };

    const events: Array<keyof WindowEventMap> = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];
    events.forEach((evt) =>
      window.addEventListener(evt, markActive, { passive: true })
    );

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        checkTimeout();
        markActive();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    const timer = window.setInterval(checkTimeout, CHECK_INTERVAL_MS);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, markActive));
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(timer);
    };
  }, [isLoaded, isSignedIn, user, signOut]);

  return null;
}
