import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/hq/auth";
import { ensureHqSchema, getPool, recordAuditLog } from "@/lib/hq/db";

const STAGE_PROB: Record<string, number> = {
  lead: 20,
  qualified: 40,
  proposal: 65,
  negotiation: 85,
  won: 100,
  lost: 0,
};

export async function POST(request: NextRequest) {
  try {
    const auth = await requirePermission("sales:write");
    if (auth.error) return auth.error;
    const session = auth.session;
    await ensureHqSchema();
    const pool = getPool();
    const body = (await request.json()) as {
      company: string;
      contactName: string;
      contactEmail?: string;
      stage?: string;
      dealValueInr: number;
      planInterest?: string;
      owner?: string;
      expectedClose?: string;
      notes?: string;
    };

    const stage = body.stage && STAGE_PROB[body.stage] !== undefined ? body.stage : "lead";
    const id = `deal_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    await pool.query(
      `INSERT INTO "SalesLead"
        ("id", "company", "contactName", "contactEmail", "stage", "dealValueInr", "probability", "planInterest", "owner", "expectedClose", "notes", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())`,
      [
        id,
        (body.company || "Prospect").trim(),
        (body.contactName || "Decision Maker").trim(),
        body.contactEmail?.trim() || null,
        stage,
        Number(body.dealValueInr) || 0,
        STAGE_PROB[stage],
        body.planInterest || "enterprise",
        body.owner?.trim() || "Founder",
        body.expectedClose?.trim() || null,
        body.notes?.trim() || null,
      ]
    );

    await recordAuditLog(
      session.email,
      "SALES_DEAL_CREATED",
      id,
      `${body.company} (₹${body.dealValueInr})`
    );
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("Sales POST error:", error);
    return NextResponse.json(
      { error: "Failed to create deal" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requirePermission("sales:write");
    if (auth.error) return auth.error;
    const session = auth.session;
    await ensureHqSchema();
    const pool = getPool();
    const body = (await request.json()) as { id: string; stage: string };
    const prob = STAGE_PROB[body.stage] ?? 25;
    await pool.query(
      `UPDATE "SalesLead" SET "stage" = $1, "probability" = $2 WHERE "id" = $3`,
      [body.stage, prob, body.id]
    );
    await recordAuditLog(
      session.email,
      "SALES_STAGE_UPDATED",
      body.id,
      `stage=${body.stage}`
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to update deal stage" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requirePermission("sales:write");
    if (auth.error) return auth.error;
    const session = auth.session;
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    await ensureHqSchema();
    const pool = getPool();
    await pool.query(`DELETE FROM "SalesLead" WHERE "id" = $1`, [id]);
    await recordAuditLog(session.email, "SALES_DEAL_DELETED", id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete deal" },
      { status: 500 }
    );
  }
}
