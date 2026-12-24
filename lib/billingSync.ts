import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import {
  PROVIDER_RATES,
  SubscriptionPlanId,
  getSubscriptionPlan,
  isSubscriptionPlanId,
} from "@/lib/subscriptionPlans";

const FX_TO_INR: Record<string, number> = {
  INR: 1,
  USD: PROVIDER_RATES.usdToInr,
  EUR: 91,
  GBP: 106,
};

export function convertToInr(amountMajor: number, currency?: string | null): number {
  const code = (currency || "INR").toUpperCase();
  const rate = FX_TO_INR[code] ?? PROVIDER_RATES.usdToInr;
  return Math.round(amountMajor * rate * 100) / 100;
}

export function resolvePlanId(
  explicitPlan?: string | null,
  amountInr?: number
): SubscriptionPlanId {
  const normalized = (explicitPlan || "").trim().toLowerCase();
  if (normalized === "professional") return "pro";
  if (isSubscriptionPlanId(normalized)) return normalized;

  if (typeof amountInr === "number" && Number.isFinite(amountInr)) {
    if (amountInr >= 20000) return "enterprise";
    if (amountInr >= 500) return "pro";
  }
  return "basic";
}

export interface BillingSyncInput {
  provider: "razorpay" | "stripe";
  eventType: string;
  invoiceRef: string;
  txType: "revenue" | "expense";
  category: string;
  description: string;
  amountInr: number;
  paymentMethod: string;
  status: "paid" | "pending" | "refunded" | "failed";
  customerEmail?: string | null;
  userId?: string | null;
  planAction?: "upgrade" | "downgrade" | "none";
  targetPlanId?: SubscriptionPlanId;
}

export interface BillingSyncResult {
  duplicate: boolean;
  transactionId: string;
  userUpdated: boolean;
  appliedPlanId: SubscriptionPlanId | null;
}

/**
 * Idempotently records a payment/refund into Nebula HQ's FinancialTransaction
 * ledger, updates the customer's UserProfile subscription tier when applicable,
 * and writes an entry to AdminAuditLog.
 */
export async function syncWebhookBillingEvent(
  input: BillingSyncInput
): Promise<BillingSyncResult> {
  await ensureDriveSchema();

  const existing = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
    `SELECT "id" FROM "FinancialTransaction" WHERE "invoiceRef" = $1 LIMIT 1`,
    input.invoiceRef
  );

  if (existing.length > 0) {
    return {
      duplicate: true,
      transactionId: existing[0].id,
      userUpdated: false,
      appliedPlanId: null,
    };
  }

  const txId = `tx_${input.provider}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const counterparty =
    input.customerEmail?.trim() || input.userId?.trim() || `${input.provider}-customer`;

  await prisma.$executeRawUnsafe(
    `INSERT INTO "FinancialTransaction"
      ("id", "type", "category", "description", "counterparty", "amountInr", "paymentMethod", "status", "invoiceRef", "occurredAt", "createdAt")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())`,
    txId,
    input.txType,
    input.category,
    input.description,
    counterparty,
    Math.max(0, Number(input.amountInr) || 0),
    input.paymentMethod,
    input.status,
    input.invoiceRef
  );

  let userUpdated = false;
  let appliedPlanId: SubscriptionPlanId | null = null;

  if (input.planAction === "upgrade" || input.planAction === "downgrade") {
    const nextPlanId: SubscriptionPlanId =
      input.planAction === "downgrade"
        ? "basic"
        : input.targetPlanId || resolvePlanId(null, input.amountInr);

    const matchedUsers = await findMatchingUserProfile(
      input.userId,
      input.customerEmail
    );

    if (matchedUsers.length > 0) {
      for (const profile of matchedUsers) {
        await prisma.$executeRawUnsafe(
          `UPDATE "UserProfile"
           SET "planId" = $1,
               "customQuotaBytes" = NULL,
               "isSuspended" = CASE WHEN $2 = 'upgrade' THEN false ELSE "isSuspended" END,
               "email" = COALESCE("email", $3),
               "updatedAt" = NOW()
           WHERE "id" = $4`,
          nextPlanId,
          input.planAction,
          input.customerEmail?.trim() || null,
          profile.id
        );
      }
      userUpdated = true;
      appliedPlanId = nextPlanId;
    } else if (input.userId && input.userId.trim().length > 0) {
      const profileId = `prof_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await prisma.$executeRawUnsafe(
        `INSERT INTO "UserProfile"
          ("id", "userId", "email", "planId", "role", "theme", "defaultVisibility", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, 'user', 'dark', 'private', NOW(), NOW())
         ON CONFLICT ("userId") DO UPDATE
           SET "planId" = EXCLUDED."planId",
               "customQuotaBytes" = NULL,
               "email" = COALESCE("UserProfile"."email", EXCLUDED."email"),
               "updatedAt" = NOW()`,
        profileId,
        input.userId.trim(),
        input.customerEmail?.trim() || null,
        nextPlanId
      );
      userUpdated = true;
      appliedPlanId = nextPlanId;
    }
  }

  const planLabel = appliedPlanId ? getSubscriptionPlan(appliedPlanId).name : "unchanged";
  const auditAction =
    input.status === "refunded"
      ? "WEBHOOK_REFUND_RECORDED"
      : input.status === "failed"
        ? "WEBHOOK_PAYMENT_FAILED"
        : input.planAction === "downgrade"
          ? "WEBHOOK_SUBSCRIPTION_DOWNGRADED"
          : "WEBHOOK_PAYMENT_SYNCED";

  try {
    await prisma.$executeRawUnsafe(
      `INSERT INTO "AdminAuditLog" ("id", "actorEmail", "action", "target", "details", "createdAt")
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      `webhook@${input.provider}.nebula`,
      auditAction,
      counterparty,
      `${input.eventType} | ₹${input.amountInr.toFixed(2)} | ref=${input.invoiceRef} | plan=${planLabel}`
    );
  } catch {
    // Non-blocking audit log write
  }

  return {
    duplicate: false,
    transactionId: txId,
    userUpdated,
    appliedPlanId,
  };
}

async function findMatchingUserProfile(
  userId?: string | null,
  email?: string | null
): Promise<Array<{ id: string; userId: string }>> {
  if (userId && userId.trim()) {
    const byId = await prisma.$queryRawUnsafe<Array<{ id: string; userId: string }>>(
      `SELECT "id", "userId" FROM "UserProfile" WHERE "userId" = $1 LIMIT 1`,
      userId.trim()
    );
    if (byId.length > 0) return byId;
  }

  if (email && email.trim()) {
    return prisma.$queryRawUnsafe<Array<{ id: string; userId: string }>>(
      `SELECT "id", "userId" FROM "UserProfile" WHERE LOWER("email") = LOWER($1) LIMIT 5`,
      email.trim()
    );
  }

  return [];
}
