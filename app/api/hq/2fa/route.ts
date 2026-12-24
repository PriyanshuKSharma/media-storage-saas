import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import {
  getAdminSession,
  signShortLivedToken,
  verifyPassword,
  verifyShortLivedToken,
} from "@/lib/hq/auth";
import { ensureHqSchema, getPool, recordAuditLog } from "@/lib/hq/db";
import {
  buildOtpAuthUri,
  consumeBackupCode,
  decryptTotpSecret,
  encryptTotpSecret,
  generateBackupCodes,
  generateTotpSecret,
  hashBackupCode,
  verifyTotpCode,
} from "@/lib/hq/totp";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!process.env.DATABASE_URL || session.id === "env-founder") {
    return NextResponse.json({
      enabled: false,
      backupCodesRemaining: 0,
      databaseConfigured: false,
    });
  }

  await ensureHqSchema();
  const pool = getPool();
  const res = await pool.query<{
    totpEnabled: boolean;
    totpBackupCodes: string | null;
  }>(
    `SELECT "totpEnabled", "totpBackupCodes" FROM "AdminAccount" WHERE "id" = $1 LIMIT 1`,
    [session.id]
  );
  const row = res.rows[0];
  let remaining = 0;
  try {
    const parsed = row?.totpBackupCodes ? JSON.parse(row.totpBackupCodes) : [];
    if (Array.isArray(parsed)) remaining = parsed.length;
  } catch {
    remaining = 0;
  }

  return NextResponse.json({
    enabled: Boolean(row?.totpEnabled),
    backupCodesRemaining: remaining,
    databaseConfigured: true,
  });
}

export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!process.env.DATABASE_URL || session.id === "env-founder") {
      return NextResponse.json(
        { error: "Connect DATABASE_URL to enable database-backed 2FA." },
        { status: 400 }
      );
    }

    await ensureHqSchema();
    const pool = getPool();
    const body = (await request.json()) as {
      action?: "begin" | "confirm" | "disable";
      pendingToken?: string;
      code?: string;
      password?: string;
    };

    if (body.action === "begin") {
      const secret = generateTotpSecret();
      const otpauthUri = buildOtpAuthUri(session.email, secret, "Nebula HQ");
      const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
        width: 220,
        margin: 2,
        color: { dark: "#111114", light: "#FFFFFF" },
      });
      const pendingToken = signShortLivedToken(
        { purpose: "2fa-setup", id: session.id, secret },
        600
      );

      return NextResponse.json({
        secret,
        otpauthUri,
        qrDataUrl,
        pendingToken,
      });
    }

    if (body.action === "confirm") {
      const pending = verifyShortLivedToken<{
        purpose: string;
        id: string;
        secret: string;
      }>(body.pendingToken);

      if (
        !pending ||
        pending.purpose !== "2fa-setup" ||
        pending.id !== session.id ||
        !pending.secret
      ) {
        return NextResponse.json(
          { error: "Setup session expired. Start 2FA setup again." },
          { status: 400 }
        );
      }

      if (!verifyTotpCode(pending.secret, body.code || "")) {
        return NextResponse.json(
          { error: "Invalid 6-digit code. Check your authenticator app time and try again." },
          { status: 400 }
        );
      }

      const backupCodes = generateBackupCodes(8);
      const hashedBackupCodes = backupCodes.map(hashBackupCode);
      const encryptedSecret = encryptTotpSecret(pending.secret);

      await pool.query(
        `UPDATE "AdminAccount"
         SET "totpEnabled" = true,
             "totpSecretEnc" = $1,
             "totpBackupCodes" = $2,
             "updatedAt" = NOW()
         WHERE "id" = $3`,
        [encryptedSecret, JSON.stringify(hashedBackupCodes), session.id]
      );

      await recordAuditLog(
        session.email,
        "ADMIN_2FA_ENABLED",
        session.email,
        "Enabled TOTP 2FA with 8 backup codes"
      );

      return NextResponse.json({ ok: true, backupCodes });
    }

    if (body.action === "disable") {
      const res = await pool.query<{
        passwordHash: string;
        totpSecretEnc: string | null;
        totpBackupCodes: string | null;
      }>(
        `SELECT "passwordHash", "totpSecretEnc", "totpBackupCodes"
         FROM "AdminAccount" WHERE "id" = $1 LIMIT 1`,
        [session.id]
      );
      const row = res.rows[0];
      if (!row || !verifyPassword(body.password || "", row.passwordHash)) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }

      const secret = row.totpSecretEnc ? decryptTotpSecret(row.totpSecretEnc) : null;
      const totpValid = secret ? verifyTotpCode(secret, body.code || "") : false;
      const backup = !totpValid
        ? consumeBackupCode(body.code || "", row.totpBackupCodes)
        : { matched: false };

      if (!totpValid && !backup.matched) {
        return NextResponse.json(
          { error: "Valid 6-digit authenticator code or backup code is required." },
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
        [session.id]
      );

      await recordAuditLog(
        session.email,
        "ADMIN_2FA_DISABLED",
        session.email,
        "Disabled TOTP 2FA"
      );

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (error) {
    console.error("2FA API error:", error);
    return NextResponse.json(
      { error: "Failed to process 2FA request." },
      { status: 500 }
    );
  }
}
