import { NextRequest, NextResponse } from "next/server";
import {
  ensureFounderSeeded,
  getAdminSession,
  hashPassword,
  requirePermission,
  verifyPassword,
} from "@/lib/hq/auth";
import { ensureHqSchema, getPool, recordAuditLog } from "@/lib/hq/db";
import { isAdminRole } from "@/lib/hq/rbac";

export async function GET() {
  const auth = await requirePermission("organization:read");
  if (auth.error) return auth.error;

  await ensureFounderSeeded();
  const pool = getPool();
  const res = await pool.query(`
    SELECT "id", "email", "name", "role", "isActive", "totpEnabled", "lastLoginAt", "createdBy", "createdAt"
    FROM "AdminAccount"
    ORDER BY "createdAt" ASC
  `);
  return NextResponse.json({ admins: res.rows });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requirePermission("admins:manage");
    if (auth.error) return auth.error;

    await ensureFounderSeeded();
    const pool = getPool();
    const body = (await request.json()) as {
      email?: string;
      name?: string;
      role?: string;
      password?: string;
    };

    const email = (body.email || "").trim().toLowerCase();
    const name = (body.name || "").trim();
    const password = body.password || "";
    const role = isAdminRole(body.role) ? body.role : "viewer";

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
    }
    if (!name) {
      return NextResponse.json({ error: "Name is required." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const exists = await pool.query(
      `SELECT "id" FROM "AdminAccount" WHERE LOWER("email") = LOWER($1) LIMIT 1`,
      [email]
    );
    if (exists.rows.length > 0) {
      return NextResponse.json(
        { error: "An admin account with this email already exists." },
        { status: 409 }
      );
    }

    const id = `adm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const passwordHash = hashPassword(password);

    await pool.query(
      `INSERT INTO "AdminAccount"
        ("id", "email", "name", "role", "passwordHash", "isActive", "createdBy", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, true, $6, NOW(), NOW())`,
      [id, email, name, role, passwordHash, auth.session.email]
    );

    await recordAuditLog(
      auth.session.email,
      "ADMIN_ACCOUNT_CREATED",
      email,
      `${name} assigned role=${role}`
    );

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("Admin create error:", error);
    return NextResponse.json(
      { error: "Failed to create admin account." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureHqSchema();
    const pool = getPool();
    const body = (await request.json()) as {
      id?: string;
      role?: string;
      isActive?: boolean;
      newPassword?: string;
      currentPassword?: string;
      resetTwoFactor?: boolean;
      resetReason?: string;
    };

    // Self-service password change
    if (body.currentPassword && body.newPassword && (!body.id || body.id === session.id)) {
      if (body.newPassword.length < 8) {
        return NextResponse.json(
          { error: "New password must be at least 8 characters." },
          { status: 400 }
        );
      }
      const res = await pool.query<{ passwordHash: string }>(
        `SELECT "passwordHash" FROM "AdminAccount" WHERE "id" = $1 LIMIT 1`,
        [session.id]
      );
      const row = res.rows[0];
      if (!row || !verifyPassword(body.currentPassword, row.passwordHash)) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }
      await pool.query(
        `UPDATE "AdminAccount" SET "passwordHash" = $1, "updatedAt" = NOW() WHERE "id" = $2`,
        [hashPassword(body.newPassword), session.id]
      );
      await recordAuditLog(session.email, "ADMIN_PASSWORD_CHANGED", session.email, "Self-service password update");
      return NextResponse.json({ ok: true });
    }

    // Managing other accounts requires admins:manage (founder)
    const auth = await requirePermission("admins:manage");
    if (auth.error) return auth.error;
    if (!body.id) {
      return NextResponse.json({ error: "Missing admin id." }, { status: 400 });
    }

    const targetRes = await pool.query<{
      id: string;
      email: string;
      role: string;
      isActive: boolean;
      totpEnabled: boolean;
    }>(`SELECT "id", "email", "role", "isActive", "totpEnabled" FROM "AdminAccount" WHERE "id" = $1 LIMIT 1`, [
      body.id,
    ]);
    const target = targetRes.rows[0];
    if (!target) {
      return NextResponse.json({ error: "Admin account not found." }, { status: 404 });
    }

    // Founder emergency 2FA reset override for locked-out team admins
    if (body.resetTwoFactor) {
      if (target.id === auth.session.id) {
        return NextResponse.json(
          { error: "Use your own 2FA settings (with password & code) to disable your own 2FA." },
          { status: 400 }
        );
      }
      if (!target.totpEnabled) {
        return NextResponse.json(
          { error: "2FA is not currently enabled for this admin account." },
          { status: 400 }
        );
      }
      await pool.query(
        `UPDATE "AdminAccount"
         SET "totpEnabled" = false,
             "totpSecretEnc" = NULL,
             "totpBackupCodes" = NULL,
             "updatedAt" = NOW()
         WHERE "id" = $1`,
        [target.id]
      );
      const cleanReason = (body.resetReason || "").trim().slice(0, 200);
      await recordAuditLog(
        auth.session.email,
        "ADMIN_2FA_RESET_BY_FOUNDER",
        target.email,
        cleanReason
          ? `Founder cleared TOTP 2FA & backup codes — Reason: ${cleanReason}`
          : "Founder cleared TOTP 2FA & backup codes for locked-out admin"
      );
      return NextResponse.json({ ok: true, resetTwoFactor: true });
    }

    // Prevent demoting or deactivating the last active founder
    const isDemotingFounder =
      target.role === "founder" && body.role && body.role !== "founder";
    const isDeactivatingFounder =
      target.role === "founder" && body.isActive === false;
    if (isDemotingFounder || isDeactivatingFounder) {
      const founders = await pool.query<{ count: string }>(
        `SELECT COUNT(*)::text AS "count" FROM "AdminAccount" WHERE "role" = 'founder' AND "isActive" = true`
      );
      if (Number(founders.rows[0]?.count || 0) <= 1) {
        return NextResponse.json(
          { error: "Cannot demote or deactivate the last active Founder account." },
          { status: 400 }
        );
      }
    }

    const sets: string[] = [`"updatedAt" = NOW()`];
    const params: unknown[] = [];
    const changes: string[] = [];

    if (body.role && isAdminRole(body.role)) {
      params.push(body.role);
      sets.push(`"role" = $${params.length}`);
      changes.push(`role=${body.role}`);
    }
    if (typeof body.isActive === "boolean") {
      params.push(body.isActive);
      sets.push(`"isActive" = $${params.length}`);
      changes.push(body.isActive ? "ACTIVATED" : "DEACTIVATED");
    }
    if (body.newPassword) {
      if (body.newPassword.length < 8) {
        return NextResponse.json(
          { error: "Password must be at least 8 characters." },
          { status: 400 }
        );
      }
      params.push(hashPassword(body.newPassword));
      sets.push(`"passwordHash" = $${params.length}`);
      changes.push("password-reset");
    }

    params.push(body.id);
    await pool.query(
      `UPDATE "AdminAccount" SET ${sets.join(", ")} WHERE "id" = $${params.length}`,
      params
    );

    await recordAuditLog(
      auth.session.email,
      "ADMIN_ACCOUNT_UPDATED",
      target.email,
      changes.join(", ")
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update admin account." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requirePermission("admins:manage");
    if (auth.error) return auth.error;

    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    if (id === auth.session.id) {
      return NextResponse.json(
        { error: "You cannot delete your own active admin account." },
        { status: 400 }
      );
    }

    await ensureHqSchema();
    const pool = getPool();
    const targetRes = await pool.query<{ email: string; role: string }>(
      `SELECT "email", "role" FROM "AdminAccount" WHERE "id" = $1 LIMIT 1`,
      [id]
    );
    const target = targetRes.rows[0];
    if (!target) {
      return NextResponse.json({ error: "Admin not found." }, { status: 404 });
    }

    if (target.role === "founder") {
      const founders = await pool.query<{ count: string }>(
        `SELECT COUNT(*)::text AS "count" FROM "AdminAccount" WHERE "role" = 'founder' AND "isActive" = true`
      );
      if (Number(founders.rows[0]?.count || 0) <= 1) {
        return NextResponse.json(
          { error: "Cannot delete the last active Founder account." },
          { status: 400 }
        );
      }
    }

    await pool.query(`DELETE FROM "AdminAccount" WHERE "id" = $1`, [id]);
    await recordAuditLog(auth.session.email, "ADMIN_ACCOUNT_DELETED", target.email);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete admin account." },
      { status: 500 }
    );
  }
}
