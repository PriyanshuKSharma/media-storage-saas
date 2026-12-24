import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/hq/auth";
import { ensureHqSchema, getPool, recordAuditLog } from "@/lib/hq/db";

const GB = 1024 * 1024 * 1024;
const VALID_PLANS = ["basic", "pro", "enterprise"];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    const auth = await requirePermission("users:write");
    if (auth.error) return auth.error;
    const session = auth.session;

    await ensureHqSchema();
    const pool = getPool();
    const { userId } = await context.params;

    const body = (await request.json()) as {
      planId?: string;
      customQuotaGb?: number | null;
      isSuspended?: boolean;
      notes?: string | null;
    };

    // Ensure profile exists first
    await pool.query(
      `INSERT INTO "UserProfile" ("id", "userId", "planId", "theme", "defaultVisibility", "createdAt", "updatedAt")
       VALUES ($1, $2, 'basic', 'dark', 'private', NOW(), NOW())
       ON CONFLICT ("userId") DO NOTHING`,
      [`up_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, userId]
    );

    const sets: string[] = [`"updatedAt" = NOW()`];
    const params: unknown[] = [];
    const changes: string[] = [];

    if (body.planId && VALID_PLANS.includes(body.planId)) {
      params.push(body.planId);
      sets.push(`"planId" = $${params.length}`);
      changes.push(`plan=${body.planId}`);
    }

    if (body.customQuotaGb !== undefined) {
      const val =
        body.customQuotaGb === null || body.customQuotaGb <= 0
          ? null
          : String(Math.round(Number(body.customQuotaGb) * GB));
      params.push(val);
      sets.push(`"customQuotaBytes" = $${params.length}`);
      changes.push(
        val ? `quota=${body.customQuotaGb}GB` : "quota=plan-default"
      );
    }

    if (typeof body.isSuspended === "boolean") {
      params.push(body.isSuspended);
      sets.push(`"isSuspended" = $${params.length}`);
      changes.push(body.isSuspended ? "SUSPENDED" : "REACTIVATED");
    }

    if (body.notes !== undefined) {
      params.push(body.notes ? body.notes.trim().slice(0, 500) : null);
      sets.push(`"notes" = $${params.length}`);
      changes.push("updated-notes");
    }

    params.push(userId);
    await pool.query(
      `UPDATE "UserProfile" SET ${sets.join(", ")} WHERE "userId" = $${
        params.length
      }`,
      params
    );

    await recordAuditLog(
      session.email,
      "USER_UPDATED",
      userId,
      changes.join(", ")
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("HQ user update error:", error);
    return NextResponse.json(
      { error: "Failed to update user account" },
      { status: 500 }
    );
  }
}
