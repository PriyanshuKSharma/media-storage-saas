import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import { resolveAdminContext } from "@/lib/admin";
import { isSubscriptionPlanId } from "@/lib/subscriptionPlans";

const GB = 1024 * 1024 * 1024;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    await ensureDriveSchema();
    const adminCtx = await resolveAdminContext();
    if (!adminCtx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!adminCtx.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { userId: targetUserId } = await context.params;
    const body = (await request.json()) as {
      planId?: string;
      customQuotaGb?: number | null;
      isSuspended?: boolean;
      role?: "admin" | "user";
      notes?: string | null;
    };

    const updateData: {
      planId?: string;
      customQuotaBytes?: string | null;
      isSuspended?: boolean;
      role?: string;
      notes?: string | null;
    } = {};

    if (body.planId !== undefined && isSubscriptionPlanId(body.planId)) {
      updateData.planId = body.planId;
    }

    if (body.customQuotaGb !== undefined) {
      if (body.customQuotaGb === null || body.customQuotaGb <= 0) {
        updateData.customQuotaBytes = null;
      } else {
        const bytes = Math.round(Number(body.customQuotaGb) * GB);
        updateData.customQuotaBytes = String(bytes);
      }
    }

    if (typeof body.isSuspended === "boolean") {
      if (targetUserId === adminCtx.userId && body.isSuspended) {
        return NextResponse.json(
          { error: "You cannot suspend your own admin account." },
          { status: 400 }
        );
      }
      updateData.isSuspended = body.isSuspended;
    }

    if (body.role === "admin" || body.role === "user") {
      if (body.role === "user") {
        const adminCount = await prisma.userProfile.count({
          where: { role: "admin" },
        });
        const targetExisting = await prisma.userProfile.findUnique({
          where: { userId: targetUserId },
          select: { role: true },
        });
        if (targetExisting?.role === "admin" && adminCount <= 1) {
          return NextResponse.json(
            { error: "Cannot demote the last remaining workspace admin." },
            { status: 400 }
          );
        }
      }
      updateData.role = body.role;
    }

    if (body.notes !== undefined) {
      updateData.notes = body.notes ? body.notes.trim().slice(0, 500) : null;
    }

    const updated = await prisma.userProfile.upsert({
      where: { userId: targetUserId },
      update: updateData,
      create: {
        userId: targetUserId,
        planId: updateData.planId || "basic",
        customQuotaBytes: updateData.customQuotaBytes ?? null,
        isSuspended: updateData.isSuspended ?? false,
        role: updateData.role || "user",
        notes: updateData.notes ?? null,
        theme: "dark",
        defaultVisibility: "private",
      },
    });

    return NextResponse.json({ ok: true, profile: updated });
  } catch (error) {
    console.error("Admin user update error:", error);
    return NextResponse.json(
      { error: "Failed to update user settings" },
      { status: 500 }
    );
  }
}
