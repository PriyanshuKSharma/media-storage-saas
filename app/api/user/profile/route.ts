import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import { isSubscriptionPlanId } from "@/lib/subscriptionPlans";
import { getUserStorageStatus, resolveAdminContext } from "@/lib/admin";

const VALID_BASE_THEMES = [
  "dark",
  "light",
  "paper",
  "glacier",
  "mint",
  "interactive",
] as const;
const VALID_FESTIVALS = ["none", "christmas"] as const;
const VALID_VISIBILITY = ["public", "private"] as const;

function isValidThemeValue(val: string): boolean {
  if (val === "christmas") return true;
  const parts = val.split("+");
  if (parts.length === 1) {
    return (VALID_BASE_THEMES as readonly string[]).includes(parts[0]);
  }
  if (parts.length === 2) {
    return (
      (VALID_BASE_THEMES as readonly string[]).includes(parts[0]) &&
      (VALID_FESTIVALS as readonly string[]).includes(parts[1])
    );
  }
  return false;
}

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDriveSchema();
    const adminCtx = await resolveAdminContext();

    const profile = await prisma.userProfile.upsert({
      where: { userId },
      update: {
        ...(adminCtx.email ? { email: adminCtx.email } : {}),
        ...(adminCtx.displayName ? { displayName: adminCtx.displayName } : {}),
        ...(adminCtx.isAdmin ? { role: "admin" } : {}),
      },
      create: {
        userId,
        email: adminCtx.email,
        displayName: adminCtx.displayName,
        role: adminCtx.isAdmin ? "admin" : "user",
        planId: "basic",
        theme: "dark",
        defaultVisibility: "private",
      },
    });

    const storage = await getUserStorageStatus(userId);

    return NextResponse.json({
      ...profile,
      isAdmin: adminCtx.isAdmin || profile.role === "admin",
      canBootstrapAdmin: adminCtx.canBootstrapAdmin,
      usedBytes: storage.usedBytes,
      effectiveQuotaBytes: storage.effectiveQuotaBytes,
    });
  } catch (error) {
    console.error("Failed to load user profile:", error);
    return NextResponse.json(
      { error: "Failed to load user profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDriveSchema();
    const adminCtx = await resolveAdminContext();

    const body = (await request.json()) as {
      planId?: string;
      theme?: string;
      defaultVisibility?: string;
    };

    const updateData: {
      planId?: string;
      theme?: string;
      defaultVisibility?: string;
      email?: string | null;
      displayName?: string | null;
    } = {};

    if (adminCtx.email) updateData.email = adminCtx.email;
    if (adminCtx.displayName) updateData.displayName = adminCtx.displayName;

    if (body.planId && isSubscriptionPlanId(body.planId)) {
      updateData.planId = body.planId;
    }
    if (body.theme && isValidThemeValue(body.theme)) {
      updateData.theme = body.theme;
    }
    if (
      body.defaultVisibility &&
      (VALID_VISIBILITY as readonly string[]).includes(body.defaultVisibility)
    ) {
      updateData.defaultVisibility = body.defaultVisibility;
    }

    const profile = await prisma.userProfile.upsert({
      where: { userId },
      update: updateData,
      create: {
        userId,
        email: adminCtx.email,
        displayName: adminCtx.displayName,
        role: adminCtx.isAdmin ? "admin" : "user",
        planId: updateData.planId || "basic",
        theme: updateData.theme || "dark",
        defaultVisibility: updateData.defaultVisibility || "private",
      },
    });

    const storage = await getUserStorageStatus(userId);

    return NextResponse.json({
      ...profile,
      isAdmin: adminCtx.isAdmin || profile.role === "admin",
      canBootstrapAdmin: adminCtx.canBootstrapAdmin,
      usedBytes: storage.usedBytes,
      effectiveQuotaBytes: storage.effectiveQuotaBytes,
    });
  } catch (error) {
    console.error("Failed to update user profile:", error);
    return NextResponse.json(
      { error: "Failed to update user profile" },
      { status: 500 }
    );
  }
}
