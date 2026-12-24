import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  authenticateAdminPassword,
  createSessionToken,
  signShortLivedToken,
  verifyShortLivedToken,
} from "@/lib/hq/auth";
import { ensureHqSchema, getPool, recordAuditLog } from "@/lib/hq/db";
import { AdminRole, getPermissionsForRole, isAdminRole } from "@/lib/hq/rbac";
import {
  consumeBackupCode,
  decryptTotpSecret,
  verifyTotpCode,
} from "@/lib/hq/totp";

function buildSessionResponse(
  session: {
    id: string;
    email: string;
    name: string;
    role: AdminRole;
    permissions: ReturnType<typeof getPermissionsForRole>;
  },
  extra?: Record<string, unknown>
) {
  const token = createSessionToken(session);
  const res = NextResponse.json({
    ok: true,
    email: session.email,
    name: session.name,
    role: session.role,
    permissions: session.permissions,
    ...(extra || {}),
  });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      challengeToken?: string;
      totpCode?: string;
    };

    // STEP 2: Verify TOTP or Backup Code against challengeToken
    if (body.challengeToken) {
      const challenge = verifyShortLivedToken<{
        purpose: string;
        id: string;
        email: string;
      }>(body.challengeToken);

      if (!challenge || challenge.purpose !== "2fa-login" || !challenge.id) {
        return NextResponse.json(
          { error: "2FA challenge expired. Please sign in again." },
          { status: 401 }
        );
      }

      const code = (body.totpCode || "").trim();
      if (!code) {
        return NextResponse.json(
          { error: "Please enter your 6-digit authenticator code or backup code." },
          { status: 400 }
        );
      }

      await ensureHqSchema();
      const pool = getPool();
      const res = await pool.query<{
        id: string;
        email: string;
        name: string;
        role: string;
        isActive: boolean;
        totpEnabled: boolean;
        totpSecretEnc: string | null;
        totpBackupCodes: string | null;
      }>(
        `SELECT "id", "email", "name", "role", "isActive", "totpEnabled", "totpSecretEnc", "totpBackupCodes"
         FROM "AdminAccount"
         WHERE "id" = $1
         LIMIT 1`,
        [challenge.id]
      );

      const row = res.rows[0];
      if (!row || !row.isActive || !row.totpEnabled || !row.totpSecretEnc) {
        return NextResponse.json(
          { error: "Account not eligible for 2FA verification." },
          { status: 401 }
        );
      }

      const secret = decryptTotpSecret(row.totpSecretEnc);
      const totpValid = secret ? verifyTotpCode(secret, code) : false;
      let usedBackupCode = false;

      if (!totpValid) {
        const backup = consumeBackupCode(code, row.totpBackupCodes);
        if (!backup.matched) {
          return NextResponse.json(
            { error: "Invalid authenticator or backup code." },
            { status: 401 }
          );
        }
        usedBackupCode = true;
        await pool.query(
          `UPDATE "AdminAccount" SET "totpBackupCodes" = $1, "updatedAt" = NOW() WHERE "id" = $2`,
          [backup.remainingJson, row.id]
        );
      }

      await pool
        .query(`UPDATE "AdminAccount" SET "lastLoginAt" = NOW() WHERE "id" = $1`, [
          row.id,
        ])
        .catch(() => {});

      const role: AdminRole = isAdminRole(row.role) ? row.role : "viewer";
      const session = {
        id: row.id,
        email: row.email.toLowerCase(),
        name: row.name,
        role,
        permissions: getPermissionsForRole(role),
      };

      await recordAuditLog(
        session.email,
        "HQ_LOGIN_2FA",
        "Nebula HQ",
        usedBackupCode
          ? `${session.name} (${session.role}) signed in using a one-time backup code`
          : `${session.name} (${session.role}) signed in with TOTP 2FA`
      );

      return buildSessionResponse(session, { usedBackupCode });
    }

    // STEP 1: Verify Email + Password
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const result = await authenticateAdminPassword(email, password);

    if (!result) {
      return NextResponse.json(
        { error: "Invalid email, password, or deactivated admin account." },
        { status: 401 }
      );
    }

    if (result.totpEnabled) {
      const challengeToken = signShortLivedToken(
        {
          purpose: "2fa-login",
          id: result.session.id,
          email: result.session.email,
        },
        300
      );
      return NextResponse.json({
        requiresTwoFactor: true,
        challengeToken,
        email: result.session.email,
      });
    }

    if (process.env.DATABASE_URL && result.session.id !== "env-founder") {
      const pool = getPool();
      await pool
        .query(`UPDATE "AdminAccount" SET "lastLoginAt" = NOW() WHERE "id" = $1`, [
          result.session.id,
        ])
        .catch(() => {});
      await recordAuditLog(
        result.session.email,
        "HQ_LOGIN",
        "Nebula HQ",
        `${result.session.name} (${result.session.role}) signed in`
      );
    }

    return buildSessionResponse(result.session);
  } catch (error) {
    console.error("HQ login error:", error);
    return NextResponse.json(
      { error: "Authentication failed." },
      { status: 500 }
    );
  }
}
