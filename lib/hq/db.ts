import { Pool } from "pg";

const globalForPg = globalThis as unknown as {
  nebulaHqPool?: Pool;
  hqBootstrapped?: boolean;
};

export function getPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured in environment variables.");
  }
  if (!globalForPg.nebulaHqPool) {
    globalForPg.nebulaHqPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes("localhost")
        ? undefined
        : { rejectUnauthorized: false },
      max: 8,
    });
  }
  return globalForPg.nebulaHqPool;
}

/**
 * Auto-initializes all Nebula HQ company management tables (including
 * multi-admin RBAC + TOTP 2FA AdminAccount) plus ensures shared Nebula Vault tables exist.
 *
 * ZERO-KNOWLEDGE PRIVACY GUARANTEE:
 * Nebula HQ NEVER queries VaultItem filenames, URLs, publicIds, or contents.
 */
export async function ensureHqSchema(): Promise<void> {
  if (globalForPg.hqBootstrapped) return;
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS "AdminAccount" (
      "id" TEXT NOT NULL,
      "email" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "role" TEXT NOT NULL DEFAULT 'viewer',
      "passwordHash" TEXT NOT NULL,
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "totpEnabled" BOOLEAN NOT NULL DEFAULT false,
      "totpSecretEnc" TEXT,
      "totpBackupCodes" TEXT,
      "lastLoginAt" TIMESTAMP(3),
      "createdBy" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "AdminAccount_pkey" PRIMARY KEY ("id")
    );
  `);
  await pool.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS "AdminAccount_email_key" ON "AdminAccount"(LOWER("email"));`
  );
  await pool.query(
    `ALTER TABLE "AdminAccount" ADD COLUMN IF NOT EXISTS "totpEnabled" BOOLEAN NOT NULL DEFAULT false;`
  );
  await pool.query(
    `ALTER TABLE "AdminAccount" ADD COLUMN IF NOT EXISTS "totpSecretEnc" TEXT;`
  );
  await pool.query(
    `ALTER TABLE "AdminAccount" ADD COLUMN IF NOT EXISTS "totpBackupCodes" TEXT;`
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS "UserProfile" (
      "id" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "email" TEXT,
      "displayName" TEXT,
      "role" TEXT NOT NULL DEFAULT 'user',
      "planId" TEXT NOT NULL DEFAULT 'basic',
      "customQuotaBytes" TEXT,
      "isSuspended" BOOLEAN NOT NULL DEFAULT false,
      "notes" TEXT,
      "theme" TEXT NOT NULL DEFAULT 'dark',
      "defaultVisibility" TEXT NOT NULL DEFAULT 'private',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("id")
    );
  `);

  await pool.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS "UserProfile_userId_key" ON "UserProfile"("userId");`
  );
  await pool.query(`ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "email" TEXT;`);
  await pool.query(`ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "displayName" TEXT;`);
  await pool.query(
    `ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "role" TEXT NOT NULL DEFAULT 'user';`
  );
  await pool.query(
    `ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "customQuotaBytes" TEXT;`
  );
  await pool.query(
    `ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "isSuspended" BOOLEAN NOT NULL DEFAULT false;`
  );
  await pool.query(`ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "notes" TEXT;`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS "PageVisit" (
      "id" TEXT NOT NULL,
      "path" TEXT NOT NULL,
      "referrer" TEXT NOT NULL DEFAULT 'direct',
      "device" TEXT NOT NULL DEFAULT 'desktop',
      "sessionId" TEXT NOT NULL DEFAULT 'anon',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "PageVisit_pkey" PRIMARY KEY ("id")
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS "FinancialTransaction" (
      "id" TEXT NOT NULL,
      "type" TEXT NOT NULL DEFAULT 'revenue',
      "category" TEXT NOT NULL DEFAULT 'subscription',
      "description" TEXT NOT NULL,
      "counterparty" TEXT,
      "amountInr" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "paymentMethod" TEXT NOT NULL DEFAULT 'Razorpay / UPI',
      "status" TEXT NOT NULL DEFAULT 'paid',
      "invoiceRef" TEXT,
      "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "FinancialTransaction_pkey" PRIMARY KEY ("id")
    );
  `);
  await pool.query(
    `CREATE INDEX IF NOT EXISTS "FinancialTransaction_invoiceRef_idx" ON "FinancialTransaction"("invoiceRef");`
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS "MarketingCampaign" (
      "id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "channel" TEXT NOT NULL DEFAULT 'Google Ads',
      "status" TEXT NOT NULL DEFAULT 'active',
      "budgetInr" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "spentInr" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "impressions" INTEGER NOT NULL DEFAULT 0,
      "clicks" INTEGER NOT NULL DEFAULT 0,
      "signups" INTEGER NOT NULL DEFAULT 0,
      "revenueAttributedInr" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "startDate" TEXT,
      "endDate" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "MarketingCampaign_pkey" PRIMARY KEY ("id")
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS "SalesLead" (
      "id" TEXT NOT NULL,
      "company" TEXT NOT NULL,
      "contactName" TEXT NOT NULL,
      "contactEmail" TEXT,
      "stage" TEXT NOT NULL DEFAULT 'lead',
      "dealValueInr" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "probability" INTEGER NOT NULL DEFAULT 25,
      "planInterest" TEXT NOT NULL DEFAULT 'enterprise',
      "owner" TEXT NOT NULL DEFAULT 'Founder',
      "expectedClose" TEXT,
      "notes" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "SalesLead_pkey" PRIMARY KEY ("id")
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS "OrgMember" (
      "id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "email" TEXT NOT NULL,
      "roleTitle" TEXT NOT NULL,
      "department" TEXT NOT NULL DEFAULT 'Engineering',
      "status" TEXT NOT NULL DEFAULT 'active',
      "monthlyCompInr" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "joinedAt" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "OrgMember_pkey" PRIMARY KEY ("id")
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS "AdminAuditLog" (
      "id" TEXT NOT NULL,
      "actorEmail" TEXT NOT NULL,
      "action" TEXT NOT NULL,
      "target" TEXT,
      "details" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
    );
  `);

  globalForPg.hqBootstrapped = true;
}

export async function recordAuditLog(
  actorEmail: string,
  action: string,
  target?: string,
  details?: string
): Promise<void> {
  try {
    const pool = getPool();
    await pool.query(
      `INSERT INTO "AdminAuditLog" ("id", "actorEmail", "action", "target", "details", "createdAt")
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [
        `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        actorEmail,
        action,
        target || null,
        details || null,
      ]
    );
  } catch {
    // Non-blocking audit log
  }
}
