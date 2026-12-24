import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";

function detectDevice(ua: string): "mobile" | "tablet" | "desktop" {
  const lower = ua.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(lower)) return "tablet";
  if (/mobi|android|iphone|ipod/.test(lower)) return "mobile";
  return "desktop";
}

function safeReferrerHost(ref?: string | null): string {
  if (!ref) return "direct";
  try {
    const u = new URL(ref);
    return u.hostname.replace(/^www\./, "") || "direct";
  } catch {
    return "direct";
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDriveSchema();
    const body = (await request.json().catch(() => ({}))) as {
      path?: string;
      sessionId?: string;
      referrer?: string;
    };

    const rawPath = typeof body.path === "string" ? body.path : "/";
    // Strip query strings & file IDs to preserve zero-knowledge privacy
    const cleanPath = rawPath
      .split("?")[0]
      .replace(/^\/f\/[^/]+/, "/f/[shared]")
      .replace(/^\/video\/[^/]+/, "/video/[shared]")
      .slice(0, 120);

    const sessionId =
      typeof body.sessionId === "string" && body.sessionId.length >= 6
        ? body.sessionId.slice(0, 64)
        : "anon";

    const ua = request.headers.get("user-agent") || "";
    const device = detectDevice(ua);
    const referrer = safeReferrerHost(body.referrer);

    await prisma.$executeRawUnsafe(
      `INSERT INTO "PageVisit" ("id", "path", "referrer", "device", "sessionId", "createdAt")
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      `pv_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      cleanPath,
      referrer,
      device,
      sessionId
    );

    return NextResponse.json({ ok: true });
  } catch {
    // Telemetry must never disrupt user experience
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
