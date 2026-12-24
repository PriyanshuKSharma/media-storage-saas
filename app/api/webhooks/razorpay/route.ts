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

interface RazorpayPaymentEntity {
  id?: string;
  amount?: number;
  currency?: string;
  email?: string;
  contact?: string;
  method?: string;
  order_id?: string;
  invoice_id?: string;
  notes?: Record<string, string | undefined>;
}

interface RazorpayRefundEntity {
  id?: string;
  payment_id?: string;
  amount?: number;
  currency?: string;
  notes?: Record<string, string | undefined>;
}

interface RazorpaySubscriptionEntity {
  id?: string;
  plan_id?: string;
  notes?: Record<string, string | undefined>;
}

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: { entity?: RazorpayPaymentEntity };
    order?: { entity?: { id?: string; amount_paid?: number; currency?: string; notes?: Record<string, string | undefined> } };
    refund?: { entity?: RazorpayRefundEntity };
    subscription?: { entity?: RazorpaySubscriptionEntity };
  };
}

function verifyRazorpaySignature(
  rawBody: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

function formatRazorpayMethod(method?: string): string {
  const m = (method || "").toLowerCase();
  if (m === "upi") return "Razorpay / UPI";
  if (m === "card") return "Razorpay / Card";
  if (m === "netbanking") return "Razorpay / NetBanking";
  if (m === "wallet") return "Razorpay / Wallet";
  return "Razorpay / UPI";
}

export async function POST(request: NextRequest) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) {
      return NextResponse.json(
        { error: "RAZORPAY_WEBHOOK_SECRET is not configured" },
        { status: 500 }
      );
    }

    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");

    if (!verifyRazorpaySignature(rawBody, signature, secret)) {
      return NextResponse.json(
        { error: "Invalid Razorpay webhook signature" },
        { status: 401 }
      );
    }

    const body = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const event = body.event || "unknown";
    const payment = body.payload?.payment?.entity;
    const order = body.payload?.order?.entity;
    const refund = body.payload?.refund?.entity;
    const subscription = body.payload?.subscription?.entity;

    if (
      event === "payment.captured" ||
      event === "order.paid" ||
      event === "subscription.charged"
    ) {
      const notes = {
        ...(subscription?.notes || {}),
        ...(order?.notes || {}),
        ...(payment?.notes || {}),
      };

      const minorAmount = payment?.amount ?? order?.amount_paid ?? 0;
      const currency = payment?.currency || order?.currency || "INR";
      const amountInr = convertToInr(minorAmount / 100, currency);
      const targetPlanId = resolvePlanId(
        notes.planId || notes.plan_id || notes.plan,
        amountInr
      );
      const plan = getSubscriptionPlan(targetPlanId);
      const refId = payment?.id || order?.id || `ev_${Date.now()}`;

      const result = await syncWebhookBillingEvent({
        provider: "razorpay",
        eventType: event,
        invoiceRef: `rzp:${refId}`,
        txType: "revenue",
        category: "subscription",
        description: `Nebula Vault ${plan.name} Plan (${event})`,
        amountInr,
        paymentMethod: formatRazorpayMethod(payment?.method),
        status: "paid",
        customerEmail: payment?.email || notes.email || null,
        userId: notes.userId || notes.user_id || null,
        planAction: "upgrade",
        targetPlanId,
      });

      return NextResponse.json({ ok: true, event, ...result });
    }

    if (event === "payment.failed") {
      const notes = payment?.notes || {};
      const amountInr = convertToInr((payment?.amount ?? 0) / 100, payment?.currency);
      const refId = payment?.id || `fail_${Date.now()}`;

      const result = await syncWebhookBillingEvent({
        provider: "razorpay",
        eventType: event,
        invoiceRef: `rzp_fail:${refId}`,
        txType: "revenue",
        category: "subscription",
        description: `Failed Razorpay checkout attempt`,
        amountInr,
        paymentMethod: formatRazorpayMethod(payment?.method),
        status: "failed",
        customerEmail: payment?.email || notes.email || null,
        userId: notes.userId || notes.user_id || null,
        planAction: "none",
      });

      return NextResponse.json({ ok: true, event, ...result });
    }

    if (event === "refund.created" || event === "refund.processed") {
      const notes = { ...(payment?.notes || {}), ...(refund?.notes || {}) };
      const amountInr = convertToInr(
        (refund?.amount ?? payment?.amount ?? 0) / 100,
        refund?.currency || payment?.currency || "INR"
      );
      const refId = refund?.id || payment?.id || `ref_${Date.now()}`;

      const result = await syncWebhookBillingEvent({
        provider: "razorpay",
        eventType: event,
        invoiceRef: `rzp_ref:${refId}`,
        txType: "expense",
        category: "refund",
        description: `Razorpay refund (${refund?.payment_id || payment?.id || "payment"})`,
        amountInr,
        paymentMethod: "Razorpay / Refund",
        status: "refunded",
        customerEmail: payment?.email || notes.email || null,
        userId: notes.userId || notes.user_id || null,
        planAction: "downgrade",
        targetPlanId: "basic",
      });

      return NextResponse.json({ ok: true, event, ...result });
    }

    if (event === "subscription.cancelled" || event === "subscription.halted") {
      const notes = subscription?.notes || {};
      const subId = subscription?.id || `sub_${Date.now()}`;

      const result = await syncWebhookBillingEvent({
        provider: "razorpay",
        eventType: event,
        invoiceRef: `rzp_cancel:${subId}`,
        txType: "revenue",
        category: "subscription",
        description: `Razorpay subscription ended (${event})`,
        amountInr: 0,
        paymentMethod: "Razorpay / Subscription",
        status: "refunded",
        customerEmail: notes.email || null,
        userId: notes.userId || notes.user_id || null,
        planAction: "downgrade",
        targetPlanId: "basic",
      });

      return NextResponse.json({ ok: true, event, ...result });
    }

    return NextResponse.json({ ok: true, ignored: true, event });
  } catch (error) {
    console.error("Razorpay webhook error:", error);
    return NextResponse.json(
      { error: "Failed to process Razorpay webhook" },
      { status: 500 }
    );
  }
}
