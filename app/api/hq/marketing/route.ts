import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/hq/auth";
import { ensureHqSchema, getPool, recordAuditLog } from "@/lib/hq/db";

export async function POST(request: NextRequest) {
  try {
    const auth = await requirePermission("marketing:write");
    if (auth.error) return auth.error;
    const session = auth.session;
    await ensureHqSchema();
    const pool = getPool();
    const body = (await request.json()) as {
      name: string;
      channel: string;
      status?: string;
      budgetInr: number;
      spentInr?: number;
      impressions?: number;
      clicks?: number;
      signups?: number;
      revenueAttributedInr?: number;
    };

    const id = `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    await pool.query(
      `INSERT INTO "MarketingCampaign"
        ("id", "name", "channel", "status", "budgetInr", "spentInr", "impressions", "clicks", "signups", "revenueAttributedInr", "createdAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())`,
      [
        id,
        (body.name || "Untitled Campaign").trim(),
        (body.channel || "Google Ads").trim(),
        body.status || "active",
        Number(body.budgetInr) || 0,
        Number(body.spentInr) || 0,
        Number(body.impressions) || 0,
        Number(body.clicks) || 0,
        Number(body.signups) || 0,
        Number(body.revenueAttributedInr) || 0,
      ]
    );

    await recordAuditLog(
      session.email,
      "CAMPAIGN_CREATED",
      id,
      `${body.name} (${body.channel})`
    );
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("Marketing POST error:", error);
    return NextResponse.json(
      { error: "Failed to create campaign" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requirePermission("marketing:write");
    if (auth.error) return auth.error;
    const session = auth.session;
    await ensureHqSchema();
    const pool = getPool();
    const body = (await request.json()) as { id: string; status: string };
    await pool.query(
      `UPDATE "MarketingCampaign" SET "status" = $1 WHERE "id" = $2`,
      [body.status, body.id]
    );
    await recordAuditLog(
      session.email,
      "CAMPAIGN_STATUS",
      body.id,
      `status=${body.status}`
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to update campaign" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requirePermission("marketing:write");
    if (auth.error) return auth.error;
    const session = auth.session;
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    await ensureHqSchema();
    const pool = getPool();
    await pool.query(`DELETE FROM "MarketingCampaign" WHERE "id" = $1`, [id]);
    await recordAuditLog(session.email, "CAMPAIGN_DELETED", id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete campaign" },
      { status: 500 }
    );
  }
}
