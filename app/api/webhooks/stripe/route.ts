import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  convertToInr,
  resolvePlanId,
  syncWebhookBillingEvent,
} from "@/lib/billingSync";
import { getSubscriptionPlan } from "@/lib/subscriptionPlans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STRIPE_TOLERANCE_SECONDS = 300;

interface StripeObject {
  id?: string;
  amount_total?: number;
  amount_paid?: number;
  amount_received?: number;
  amount_refunded?: number;
  amount?: number;
  currency?: string;
  customer_email?: string;
  receipt_email?: string;
  client_reference_id?: string;
  customer_details?: { email?: string | null };
  billing_details?: { email?: string | null };
  metadata?: Record<string, string | undefined>;
}

interface StripeEventPayload {
  id?: string;
  type?: string;
  data?: {
    object?: StripeObject;
  };
}

function verifyStripeSignature(
  rawBody: string,
  header: string | null,
  secret: string
): boolean {
  if (!header) return false;
  const parts = header.split(",").map((p) => p.trim());
  let timestamp = "";
  const v1Sigs: string[] = [];

  for (const part of parts) {
    const [k, v] = part.split("=");
    if (k === "t" && v) timestamp = v;
    if (k === "v1" && v) v1Sigs.push(v);
  }

  if (!timestamp || v1Sigs.length === 0) return false;

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsNum) > STRIPE_TOLERANCE_SECONDS) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  const expBuf = Buffer.from(expected, "utf8");

  return v1Sigs.some((sig) => {
    const sigBuf = Buffer.from(sig, "utf8");
    return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
  });
}

export async function POST(request: NextRequest) {
  try {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) {
      return NextResponse.json(
        { error: "STRIPE_WEBHOOK_SECRET is not configured" },
        { status: 500 }
      );
    }

    const rawBody = await request.text();
    const signature = request.headers.get("stripe-signature");

    if (!verifyStripeSignature(rawBody, signature, secret)) {
      return NextResponse.json(
        { error: "Invalid Stripe webhook signature" },
        { status: 401 }
      );
    }

    const event = JSON.parse(rawBody) as StripeEventPayload;
    const type = event.type || "unknown";
    const obj = event.data?.object || {};
    const meta = obj.metadata || {};

    const email =
      obj.customer_email ||
      obj.customer_details?.email ||
      obj.billing_details?.email ||
      obj.receipt_email ||
      meta.email ||
      null;
    const userId = obj.client_reference_id || meta.userId || meta.user_id || null;

    if (
      type === "checkout.session.completed" ||
      type === "invoice.paid" ||
      type === "payment_intent.succeeded"
    ) {
      const minorAmount =
        obj.amount_total ?? obj.amount_paid ?? obj.amount_received ?? obj.amount ?? 0;
      const currency = (obj.currency || "usd").toUpperCase();
      const amountInr = convertToInr(minorAmount / 100, currency);
      const targetPlanId = resolvePlanId(
        meta.planId || meta.plan_id || meta.plan,
        amountInr
      );
      const plan = getSubscriptionPlan(targetPlanId);
      const refId = obj.id || event.id || `ev_${Date.now()}`;

      const result = await syncWebhookBillingEvent({
        provider: "stripe",
        eventType: type,
        invoiceRef: `stripe:${refId}`,
        txType: "revenue",
        category: "subscription",
        description: `Nebula Vault ${plan.name} Plan (${currency} via Stripe)`,
        amountInr,
        paymentMethod: "Stripe Card",
        status: "paid",
        customerEmail: email,
        userId,
        planAction: "upgrade",
        targetPlanId,
      });

      return NextResponse.json({ ok: true, type, ...result });
    }

    if (type === "charge.refunded") {
      const minorRefunded = obj.amount_refunded ?? obj.amount ?? 0;
      const currency = (obj.currency || "usd").toUpperCase();
      const amountInr = convertToInr(minorRefunded / 100, currency);
      const refId = obj.id || event.id || `ref_${Date.now()}`;

      const result = await syncWebhookBillingEvent({
        provider: "stripe",
        eventType: type,
        invoiceRef: `stripe_ref:${refId}`,
        txType: "expense",
        category: "refund",
        description: `Stripe refund (${currency})`,
        amountInr,
        paymentMethod: "Stripe Refund",
        status: "refunded",
        customerEmail: email,
        userId,
        planAction: "downgrade",
        targetPlanId: "basic",
      });

      return NextResponse.json({ ok: true, type, ...result });
    }

    if (type === "customer.subscription.deleted") {
      const refId = obj.id || event.id || `sub_${Date.now()}`;

      const result = await syncWebhookBillingEvent({
        provider: "stripe",
        eventType: type,
        invoiceRef: `stripe_cancel:${refId}`,
        txType: "revenue",
        category: "subscription",
        description: `Stripe subscription canceled`,
        amountInr: 0,
        paymentMethod: "Stripe Subscription",
        status: "refunded",
        customerEmail: email,
        userId,
        planAction: "downgrade",
        targetPlanId: "basic",
      });

      return NextResponse.json({ ok: true, type, ...result });
    }

    return NextResponse.json({ ok: true, ignored: true, type });
  } catch (error) {
    console.error("Stripe webhook error:", error);
    return NextResponse.json(
      { error: "Failed to process Stripe webhook" },
      { status: 500 }
    );
  }
}
