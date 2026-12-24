import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/hq/auth";
import { ensureHqSchema, getPool, recordAuditLog } from "@/lib/hq/db";

export async function POST(request: NextRequest) {
  try {
    const auth = await requirePermission("finance:write");
    if (auth.error) return auth.error;
    const session = auth.session;

    await ensureHqSchema();
    const pool = getPool();
    const body = (await request.json()) as {
      type: "revenue" | "expense";
      category: string;
      description: string;
      counterparty?: string;
      amountInr: number;
      paymentMethod?: string;
      status?: "paid" | "pending" | "refunded" | "failed";
      invoiceRef?: string;
    };

    const id = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const amount = Number(body.amountInr) || 0;

    await pool.query(
      `INSERT INTO "FinancialTransaction"
        ("id", "type", "category", "description", "counterparty", "amountInr", "paymentMethod", "status", "invoiceRef", "occurredAt", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())`,
      [
        id,
        body.type === "expense" ? "expense" : "revenue",
        (body.category || "subscription").trim(),
        (body.description || "Transaction").trim(),
        body.counterparty?.trim() || null,
        amount,
        (body.paymentMethod || "Razorpay / UPI").trim(),
        body.status || "paid",
        body.invoiceRef?.trim() || `INV-${Date.now().toString().slice(-6)}`,
      ]
    );

    await recordAuditLog(
      session.email,
      "FINANCE_TX_CREATED",
      id,
      `${body.type} ₹${amount} (${body.description})`
    );

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("Finance POST error:", error);
    return NextResponse.json(
      { error: "Failed to record transaction" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requirePermission("finance:write");
    if (auth.error) return auth.error;
    const session = auth.session;
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }
    await ensureHqSchema();
    const pool = getPool();
    await pool.query(`DELETE FROM "FinancialTransaction" WHERE "id" = $1`, [
      id,
    ]);
    await recordAuditLog(session.email, "FINANCE_TX_DELETED", id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete transaction" },
      { status: 500 }
    );
  }
}
