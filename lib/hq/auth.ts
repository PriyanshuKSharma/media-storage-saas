import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ensureHqSchema, getPool } from "@/lib/hq/db";
import {
  AdminRole,
  Permission,
  getPermissionsForRole,
  hasPermission,
  isAdminRole,
} from "@/lib/hq/rbac";

export const SESSION_COOKIE_NAME = "nebula_hq_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export interface AdminSession {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  permissions: Permission[];
}

export interface AdminAuthCheckResult {
  session: AdminSession;
  totpEnabled: boolean;
}

function getSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "nebula-hq-dev-session-secret-change-in-vercel"
  );
}

export function getConfiguredAdminEmail(): string {
  return (
    process.env.ADMIN_EMAIL ||
    "genai.priyanshuksharma@gmail.com"
  ).toLowerCase();
}

export function getConfiguredAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "NebulaFounder@2026";
}

export function isUsingDefaultCredentials(): boolean {
  return !process.env.ADMIN_PASSWORD;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const parts = storedHash.split("$");
    if (parts.length !== 3 || parts[0] !== "scrypt") return false;
    const [, salt, hexHash] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(hexHash, "hex");
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

export function signShortLivedToken(
  payloadObj: Record<string, unknown>,
  ttlSeconds = 300
): string {
  const payload = JSON.stringify({
    ...payloadObj,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  });
  const encoded = Buffer.from(payload).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(`short:${encoded}`)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyShortLivedToken<T extends Record<string, unknown>>(
  token?: string | null
): T | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(`short:${encoded}`)
    .digest("base64url");
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T & { exp?: number };
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function ensureFounderSeeded(): Promise<void> {
  if (!process.env.DATABASE_URL) return;
  await ensureHqSchema();
  const pool = getPool();

  const countRes = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS "count" FROM "AdminAccount"`
  );
  if (Number(countRes.rows[0]?.count || 0) > 0) return;

  const email = getConfiguredAdminEmail();
  const passwordHash = hashPassword(getConfiguredAdminPassword());
  const id = `adm_founder_${Date.now().toString(36)}`;

  await pool.query(
    `INSERT INTO "AdminAccount"
      ("id", "email", "name", "role", "passwordHash", "isActive", "totpEnabled", "createdBy", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, 'founder', $4, true, false, 'system-bootstrap', NOW(), NOW())
     ON CONFLICT DO NOTHING`,
    [id, email, "Priyanshu Kumar Sharma", passwordHash]
  );
}

export async function authenticateAdminPassword(
  emailInput: string,
  passwordInput: string
): Promise<AdminAuthCheckResult | null> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !passwordInput) return null;

  if (!process.env.DATABASE_URL) {
    if (
      email === getConfiguredAdminEmail() &&
      passwordInput === getConfiguredAdminPassword()
    ) {
      return {
        session: {
          id: "env-founder",
          email,
          name: "Founder",
          role: "founder",
          permissions: getPermissionsForRole("founder"),
        },
        totpEnabled: false,
      };
    }
    return null;
  }

  await ensureFounderSeeded();
  const pool = getPool();
  const res = await pool.query<{
    id: string;
    email: string;
    name: string;
    role: string;
    passwordHash: string;
    isActive: boolean;
    totpEnabled: boolean;
  }>(
    `SELECT "id", "email", "name", "role", "passwordHash", "isActive", "totpEnabled"
     FROM "AdminAccount"
     WHERE LOWER("email") = LOWER($1)
     LIMIT 1`,
    [email]
  );

  const row = res.rows[0];
  if (!row || !row.isActive) return null;
  if (!verifyPassword(passwordInput, row.passwordHash)) return null;

  const role: AdminRole = isAdminRole(row.role) ? row.role : "viewer";
  return {
    session: {
      id: row.id,
      email: row.email.toLowerCase(),
      name: row.name,
      role,
      permissions: getPermissionsForRole(role),
    },
    totpEnabled: Boolean(row.totpEnabled),
  };
}

export function createSessionToken(session: {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}): string {
  const payload = JSON.stringify({
    id: session.id,
    email: session.email.toLowerCase(),
    name: session.name,
    role: session.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  });
  const encoded = Buffer.from(payload).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token?: string | null
): { id: string; email: string; name: string; role: AdminRole } | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as { id?: string; email?: string; name?: string; role?: string; exp?: number };
    if (!parsed.email || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    const role: AdminRole = isAdminRole(parsed.role) ? parsed.role : "founder";
    return {
      id: parsed.id || "env-founder",
      email: parsed.email.toLowerCase(),
      name: parsed.name || "Founder",
      role,
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  const decoded = verifySessionToken(token);
  if (!decoded) return null;

  if (process.env.DATABASE_URL && decoded.id !== "env-founder") {
    try {
      await ensureHqSchema();
      const pool = getPool();
      const res = await pool.query<{
        id: string;
        email: string;
        name: string;
        role: string;
        isActive: boolean;
      }>(
        `SELECT "id", "email", "name", "role", "isActive"
         FROM "AdminAccount"
         WHERE "id" = $1
         LIMIT 1`,
        [decoded.id]
      );
      const row = res.rows[0];
      if (!row || !row.isActive) return null;
      const role: AdminRole = isAdminRole(row.role) ? row.role : "viewer";
      return {
        id: row.id,
        email: row.email.toLowerCase(),
        name: row.name,
        role,
        permissions: getPermissionsForRole(role),
      };
    } catch {
      return null;
    }
  }

  return {
    ...decoded,
    permissions: getPermissionsForRole(decoded.role),
  };
}

export async function requirePermission(
  permission: Permission
): Promise<
  | { session: AdminSession; error?: undefined }
  | { session?: undefined; error: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (!hasPermission(session.role, permission)) {
    return {
      error: NextResponse.json(
        {
          error: `Forbidden: role "${session.role}" does not have "${permission}" permission.`,
        },
        { status: 403 }
      ),
    };
  }
  return { session };
}
