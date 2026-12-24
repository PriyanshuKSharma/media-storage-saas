"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function getAnonSessionId(): string {
  try {
    let sid = window.sessionStorage.getItem("nv-anon-sid");
    if (!sid) {
      sid = `s_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 10)}`;
      window.sessionStorage.setItem("nv-anon-sid", sid);
    }
    return sid;
  } catch {
    return "anon";
  }
}

export default function VisitTracker() {
  const pathname = usePathname();
  const lastSent = useRef<string>("");

  useEffect(() => {
    if (!pathname || lastSent.current === pathname) return;
    // Never count internal admin console visits in public website traffic
    if (pathname === "/hq" || pathname.startsWith("/hq/") || pathname.startsWith("/admin")) {
      return;
    }
    lastSent.current = pathname;

    const payload = JSON.stringify({
      path: pathname,
      sessionId: getAnonSessionId(),
      referrer: typeof document !== "undefined" ? document.referrer : "",
    });

    fetch("/api/telemetry/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return null;
}
