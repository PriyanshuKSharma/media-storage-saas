import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/hq/auth";
import { ensureHqSchema, getPool, recordAuditLog } from "@/lib/hq/db";

export async function POST(request: NextRequest) {
  try {
    const auth = await requirePermission("organization:write");
    if (auth.error) return auth.error;
    const session = auth.session;
    await ensureHqSchema();
    const pool = getPool();
    const body = (await request.json()) as {
      name: string;
      email: string;
      roleTitle: string;
      department: string;
      monthlyCompInr?: number;
    };

    const id = `org_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    await pool.query(
      `INSERT INTO "OrgMember"
        ("id", "name", "email", "roleTitle", "department", "status", "monthlyCompInr", "joinedAt", "createdAt")
       VALUES ($1, $2, $3, $4, $5, 'active', $6, $7, NOW())`,
      [
        id,
        (body.name || "Team Member").trim(),
        (body.email || "").trim().toLowerCase(),
        (body.roleTitle || "Member").trim(),
        (body.department || "Engineering").trim(),
        Number(body.monthlyCompInr) || 0,
        new Date().toISOString().slice(0, 10),
      ]
    );

    await recordAuditLog(
      session.email,
      "ORG_MEMBER_ADDED",
      body.email,
      `${body.name} — ${body.roleTitle} (${body.department})`
    );
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("Org POST error:", error);
    return NextResponse.json(
      { error: "Failed to add team member" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requirePermission("organization:write");
    if (auth.error) return auth.error;
    const session = auth.session;
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    await ensureHqSchema();
    const pool = getPool();
    await pool.query(`DELETE FROM "OrgMember" WHERE "id" = $1`, [id]);
    await recordAuditLog(session.email, "ORG_MEMBER_REMOVED", id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to remove member" },
      { status: 500 }
    );
  }
}
