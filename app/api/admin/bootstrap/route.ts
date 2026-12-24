import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import { resolveAdminContext } from "@/lib/admin";

/**
 * Allows the first signed-in founder to claim Admin privileges ONLY when
 * zero admins exist in the database and no ADMIN_EMAILS/ADMIN_USER_IDS
 * environment variable allowlist is configured.
 */
export async function POST() {
  try {
    await ensureDriveSchema();
    const adminCtx = await resolveAdminContext();

    if (!adminCtx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (adminCtx.isAdmin) {
      return NextResponse.json({ ok: true, role: "admin" });
    }

    if (!adminCtx.canBootstrapAdmin) {
      return NextResponse.json(
        {
          error:
            "An administrator already exists for this workspace. Ask an existing admin to promote your account.",
        },
        { status: 403 }
      );
    }

    await prisma.userProfile.upsert({
      where: { userId: adminCtx.userId },
      update: {
        role: "admin",
        ...(adminCtx.email ? { email: adminCtx.email } : {}),
        ...(adminCtx.displayName ? { displayName: adminCtx.displayName } : {}),
      },
      create: {
        userId: adminCtx.userId,
        email: adminCtx.email,
        displayName: adminCtx.displayName,
        role: "admin",
        planId: "basic",
        theme: "dark",
        defaultVisibility: "private",
      },
    });

    return NextResponse.json({ ok: true, role: "admin" });
  } catch (error) {
    console.error("Admin bootstrap error:", error);
    return NextResponse.json(
      { error: "Failed to claim founder admin access" },
      { status: 500 }
    );
  }
}
