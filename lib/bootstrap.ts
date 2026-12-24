import { prisma } from "@/lib/prisma";

let bootstrapped = false;

/**
 * Ensures Folder, VaultItem, UserProfile, PageVisit, FinancialTransaction,
 * and AdminAuditLog tables exist in PostgreSQL so Vercel deployments
 * self-initialize without manual CLI steps and stay synced with Nebula HQ.
 */
export async function ensureDriveSchema(): Promise<void> {
  if (bootstrapped) return;

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Folder" (
      "id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "color" TEXT NOT NULL DEFAULT 'indigo',
      "parentId" TEXT,
      "userId" TEXT NOT NULL,
      "isPublic" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Folder_pkey" PRIMARY KEY ("id")
    );
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "VaultItem" (
      "id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "description" TEXT,
      "mimeType" TEXT NOT NULL DEFAULT 'application/octet-stream',
      "category" TEXT NOT NULL DEFAULT 'other',
      "resourceType" TEXT NOT NULL DEFAULT 'raw',
      "publicId" TEXT NOT NULL,
      "url" TEXT NOT NULL,
      "originalSize" TEXT NOT NULL DEFAULT '0',
      "compressedSize" TEXT NOT NULL DEFAULT '0',
      "duration" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "width" INTEGER,
      "height" INTEGER,
      "folderId" TEXT,
      "userId" TEXT NOT NULL,
      "isStarred" BOOLEAN NOT NULL DEFAULT false,
      "isTrashed" BOOLEAN NOT NULL DEFAULT false,
      "trashedAt" TIMESTAMP(3),
      "isPublic" BOOLEAN NOT NULL DEFAULT false,
      "shareRole" TEXT NOT NULL DEFAULT 'viewer',
      "downloads" INTEGER NOT NULL DEFAULT 0,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "VaultItem_pkey" PRIMARY KEY ("id")
    );
  `);

  await prisma.$executeRawUnsafe(`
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

  await prisma.$executeRawUnsafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS "UserProfile_userId_key" ON "UserProfile"("userId");`
  );
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "Folder_userId_idx" ON "Folder"("userId");`
  );
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "Folder_parentId_idx" ON "Folder"("parentId");`
  );
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "VaultItem_userId_idx" ON "VaultItem"("userId");`
  );
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "VaultItem_folderId_idx" ON "VaultItem"("folderId");`
  );
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "VaultItem_category_idx" ON "VaultItem"("category");`
  );
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "VaultItem_isTrashed_idx" ON "VaultItem"("isTrashed");`
  );
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "VaultItem_createdAt_idx" ON "VaultItem"("createdAt");`
  );

  // Idempotent column migrations for existing Neon databases
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "VaultItem" ADD COLUMN IF NOT EXISTS "shareRole" TEXT NOT NULL DEFAULT 'viewer';`
  );
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "email" TEXT;`
  );
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "displayName" TEXT;`
  );
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "role" TEXT NOT NULL DEFAULT 'user';`
  );
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "customQuotaBytes" TEXT;`
  );
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "isSuspended" BOOLEAN NOT NULL DEFAULT false;`
  );
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "notes" TEXT;`
  );

  await prisma.$executeRawUnsafe(`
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
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "PageVisit_createdAt_idx" ON "PageVisit"("createdAt");`
  );

  // Shared Nebula HQ Finance Ledger & Audit tables for real-time webhook sync
  await prisma.$executeRawUnsafe(`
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
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "FinancialTransaction_invoiceRef_idx" ON "FinancialTransaction"("invoiceRef");`
  );

  await prisma.$executeRawUnsafe(`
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

  bootstrapped = true;
}
