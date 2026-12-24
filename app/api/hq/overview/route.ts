import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/hq/auth";
import { ensureHqSchema, getPool } from "@/lib/hq/db";
import { getPlan, USD_TO_INR } from "@/lib/hq/plans";

/**
 * ZERO-KNOWLEDGE PRIVACY GUARANTEE:
 * This endpoint ONLY queries aggregate byte sums and counts from VaultItem.
 * It NEVER selects filenames, URLs, publicIds, mimeTypes, or file contents.
 */
export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureHqSchema();
    const pool = getPool();

    const [
      profilesRes,
      userAggRes,
      categoryAggRes,
      folderAggRes,
      visitsSummaryRes,
      topPagesRes,
      deviceRes,
      referrerRes,
      dailyVisitsRes,
      txRes,
      campaignsRes,
      leadsRes,
      orgRes,
      auditRes,
    ] = await Promise.all([
      pool.query(`
        SELECT "userId", "email", "displayName", "role", "planId",
               "customQuotaBytes", "isSuspended", "notes", "createdAt", "updatedAt"
        FROM "UserProfile"
        ORDER BY "createdAt" DESC
      `),
      // STRICT ZERO-KNOWLEDGE AGGREGATE QUERY (NO filenames, NO urls, NO content)
      pool
        .query(`
          SELECT
            "userId",
            COUNT(*) FILTER (WHERE NOT "isTrashed")::int AS "fileCount",
            COUNT(*) FILTER (WHERE NOT "isTrashed" AND "isPublic")::int AS "publicCount",
            COUNT(*) FILTER (WHERE NOT "isTrashed" AND NOT "isPublic")::int AS "privateCount",
            COALESCE(SUM(CAST("compressedSize" AS BIGINT)) FILTER (WHERE NOT "isTrashed"), 0)::text AS "usedBytes",
            COALESCE(SUM(CAST("originalSize" AS BIGINT)) FILTER (WHERE NOT "isTrashed"), 0)::text AS "originalBytes",
            COALESCE(SUM("downloads") FILTER (WHERE NOT "isTrashed"), 0)::int AS "downloads",
            MAX("createdAt") AS "lastUploadAt"
          FROM "VaultItem"
          GROUP BY "userId"
        `)
        .catch(() => ({ rows: [] })),
      pool
        .query(`
          SELECT
            COALESCE("category", 'other') AS "category",
            COUNT(*)::int AS "count",
            COALESCE(SUM(CAST("compressedSize" AS BIGINT)), 0)::text AS "bytes"
          FROM "VaultItem"
          WHERE NOT "isTrashed"
          GROUP BY COALESCE("category", 'other')
        `)
        .catch(() => ({ rows: [] })),
      pool
        .query(`SELECT "userId", COUNT(*)::int AS "folderCount" FROM "Folder" GROUP BY "userId"`)
        .catch(() => ({ rows: [] })),
      pool.query(`
        SELECT
          COUNT(*)::int AS "totalVisits",
          COUNT(DISTINCT "sessionId")::int AS "uniqueSessions",
          COUNT(*) FILTER (WHERE "createdAt" >= NOW() - INTERVAL '24 hours')::int AS "visits24h",
          COUNT(*) FILTER (WHERE "createdAt" >= NOW() - INTERVAL '7 days')::int AS "visits7d"
        FROM "PageVisit"
      `),
      pool.query(`
        SELECT "path", COUNT(*)::int AS "visits"
        FROM "PageVisit"
        GROUP BY "path"
        ORDER BY "visits" DESC
        LIMIT 8
      `),
      pool.query(`
        SELECT "device", COUNT(*)::int AS "visits"
        FROM "PageVisit"
        GROUP BY "device"
        ORDER BY "visits" DESC
      `),
      pool.query(`
        SELECT "referrer", COUNT(*)::int AS "visits"
        FROM "PageVisit"
        GROUP BY "referrer"
        ORDER BY "visits" DESC
        LIMIT 6
      `),
      pool.query(`
        SELECT TO_CHAR(DATE_TRUNC('day', "createdAt"), 'Mon DD') AS "day",
               DATE_TRUNC('day', "createdAt") AS "daySort",
               COUNT(*)::int AS "visits"
        FROM "PageVisit"
        WHERE "createdAt" >= NOW() - INTERVAL '14 days'
        GROUP BY 1, 2
        ORDER BY 2 ASC
      `),
      pool.query(`
        SELECT * FROM "FinancialTransaction"
        ORDER BY "occurredAt" DESC
        LIMIT 100
      `),
      pool.query(`
        SELECT * FROM "MarketingCampaign"
        ORDER BY "createdAt" DESC
      `),
      pool.query(`
        SELECT * FROM "SalesLead"
        ORDER BY "createdAt" DESC
      `),
      pool.query(`
        SELECT * FROM "OrgMember"
        ORDER BY "createdAt" ASC
      `),
      pool.query(`
        SELECT * FROM "AdminAuditLog"
        ORDER BY "createdAt" DESC
        LIMIT 40
      `),
    ]);

    const aggByUser = new Map<string, Record<string, unknown>>();
    for (const r of userAggRes.rows) aggByUser.set(r.userId, r);

    const foldersByUser = new Map<string, number>();
    for (const r of folderAggRes.rows) {
      foldersByUser.set(r.userId, Number(r.folderCount) || 0);
    }

    const userMap = new Map<
      string,
      {
        userId: string;
        email: string | null;
        displayName: string | null;
        role: string;
        planId: string;
        customQuotaBytes: number | null;
        effectiveQuotaBytes: number;
        isSuspended: boolean;
        notes: string | null;
        usedBytes: number;
        originalBytes: number;
        fileCount: number;
        folderCount: number;
        publicCount: number;
        privateCount: number;
        downloads: number;
        createdAt: string;
        lastActivityAt: string | null;
      }
    >();

    for (const p of profilesRes.rows) {
      const plan = getPlan(p.planId);
      const customQuota =
        p.customQuotaBytes && Number(p.customQuotaBytes) > 0
          ? Number(p.customQuotaBytes)
          : null;
      const agg = aggByUser.get(p.userId);
      userMap.set(p.userId, {
        userId: p.userId,
        email: p.email,
        displayName: p.displayName,
        role: p.role || "user",
        planId: plan.id,
        customQuotaBytes: customQuota,
        effectiveQuotaBytes: customQuota ?? plan.quotaBytes,
        isSuspended: Boolean(p.isSuspended),
        notes: p.notes || null,
        usedBytes: Number(agg?.usedBytes) || 0,
        originalBytes: Number(agg?.originalBytes) || 0,
        fileCount: Number(agg?.fileCount) || 0,
        folderCount: foldersByUser.get(p.userId) || 0,
        publicCount: Number(agg?.publicCount) || 0,
        privateCount: Number(agg?.privateCount) || 0,
        downloads: Number(agg?.downloads) || 0,
        createdAt: new Date(p.createdAt).toISOString(),
        lastActivityAt: agg?.lastUploadAt
          ? new Date(String(agg.lastUploadAt)).toISOString()
          : new Date(p.updatedAt).toISOString(),
      });
    }

    // Include any VaultItem user who hasn't synced a UserProfile row yet
    for (const [uid, agg] of aggByUser.entries()) {
      if (!userMap.has(uid)) {
        const basic = getPlan("basic");
        userMap.set(uid, {
          userId: uid,
          email: null,
          displayName: null,
          role: "user",
          planId: "basic",
          customQuotaBytes: null,
          effectiveQuotaBytes: basic.quotaBytes,
          isSuspended: false,
          notes: null,
          usedBytes: Number(agg.usedBytes) || 0,
          originalBytes: Number(agg.originalBytes) || 0,
          fileCount: Number(agg.fileCount) || 0,
          folderCount: foldersByUser.get(uid) || 0,
          publicCount: Number(agg.publicCount) || 0,
          privateCount: Number(agg.privateCount) || 0,
          downloads: Number(agg.downloads) || 0,
          createdAt: agg.lastUploadAt
            ? new Date(String(agg.lastUploadAt)).toISOString()
            : new Date().toISOString(),
          lastActivityAt: agg.lastUploadAt
            ? new Date(String(agg.lastUploadAt)).toISOString()
            : null,
        });
      }
    }

    const users = Array.from(userMap.values()).sort(
      (a, b) => b.usedBytes - a.usedBytes
    );

    let totalUsedBytes = 0;
    let totalOriginalBytes = 0;
    let totalFiles = 0;
    let totalPublicFiles = 0;
    let totalPrivateFiles = 0;
    let totalDownloads = 0;
    let suspendedUsers = 0;
    let paidUsers = 0;
    let subscriptionMrrInr = 0;

    for (const u of users) {
      totalUsedBytes += u.usedBytes;
      totalOriginalBytes += u.originalBytes;
      totalFiles += u.fileCount;
      totalPublicFiles += u.publicCount;
      totalPrivateFiles += u.privateCount;
      totalDownloads += u.downloads;
      if (u.isSuspended) suspendedUsers += 1;
      const plan = getPlan(u.planId);
      if (plan.priceInr > 0) {
        paidUsers += 1;
        subscriptionMrrInr += plan.priceInr;
      }
    }

    const totalUsedGb = totalUsedBytes / (1024 * 1024 * 1024);
    const estCloudInfraInr = Math.round(totalUsedGb * (0.44 + 0.35) * USD_TO_INR);

    // Ledger totals
    let ledgerRevenueInr = 0;
    let ledgerExpenseInr = 0;
    for (const tx of txRes.rows) {
      if (tx.status === "paid") {
        if (tx.type === "revenue") ledgerRevenueInr += Number(tx.amountInr) || 0;
        if (tx.type === "expense") ledgerExpenseInr += Number(tx.amountInr) || 0;
      }
    }

    // Marketing totals
    let totalAdSpendInr = 0;
    let totalAdClicks = 0;
    let totalAdImpressions = 0;
    let totalAdSignups = 0;
    let totalAdRevenueInr = 0;
    for (const c of campaignsRes.rows) {
      totalAdSpendInr += Number(c.spentInr) || 0;
      totalAdClicks += Number(c.clicks) || 0;
      totalAdImpressions += Number(c.impressions) || 0;
      totalAdSignups += Number(c.signups) || 0;
      totalAdRevenueInr += Number(c.revenueAttributedInr) || 0;
    }

    // Sales pipeline totals
    let openPipelineInr = 0;
    let weightedPipelineInr = 0;
    let closedWonInr = 0;
    for (const l of leadsRes.rows) {
      const val = Number(l.dealValueInr) || 0;
      const prob = Number(l.probability) || 0;
      if (l.stage === "won") closedWonInr += val;
      else if (l.stage !== "lost") {
        openPipelineInr += val;
        weightedPipelineInr += (val * prob) / 100;
      }
    }

    // Org payroll
    let monthlyPayrollInr = 0;
    for (const m of orgRes.rows) {
      if (m.status === "active") {
        monthlyPayrollInr += Number(m.monthlyCompInr) || 0;
      }
    }

    const vRow = visitsSummaryRes.rows[0] || {
      totalVisits: 0,
      uniqueSessions: 0,
      visits24h: 0,
      visits7d: 0,
    };

    const compressionSavingsPct =
      totalOriginalBytes > 0
        ? Math.max(
            0,
            Math.round(
              ((totalOriginalBytes - totalUsedBytes) / totalOriginalBytes) * 100
            )
          )
        : 0;

    return NextResponse.json({
      privacyMode: "zero-knowledge-aggregates-only",
      summary: {
        totalUsers: users.length,
        activeUsers: users.length - suspendedUsers,
        suspendedUsers,
        paidUsers,
        conversionRatePct:
          users.length > 0
            ? Number(((paidUsers / users.length) * 100).toFixed(1))
            : 0,
        totalUsedBytes,
        totalOriginalBytes,
        compressionSavingsPct,
        totalFiles,
        totalPublicFiles,
        totalPrivateFiles,
        totalDownloads,
        subscriptionMrrInr,
        estCloudInfraInr,
        ledgerRevenueInr,
        ledgerExpenseInr,
        netCashflowInr: ledgerRevenueInr - ledgerExpenseInr,
        totalAdSpendInr,
        totalAdClicks,
        totalAdImpressions,
        totalAdSignups,
        totalAdRevenueInr,
        openPipelineInr,
        weightedPipelineInr,
        closedWonInr,
        teamCount: orgRes.rows.length,
        monthlyPayrollInr,
      },
      traffic: {
        totalVisits: Number(vRow.totalVisits) || 0,
        uniqueSessions: Number(vRow.uniqueSessions) || 0,
        visits24h: Number(vRow.visits24h) || 0,
        visits7d: Number(vRow.visits7d) || 0,
        topPages: topPagesRes.rows,
        devices: deviceRes.rows,
        referrers: referrerRes.rows,
        daily: dailyVisitsRes.rows.map((d) => ({
          day: d.day,
          visits: Number(d.visits) || 0,
        })),
      },
      categoryStorage: categoryAggRes.rows.map((r) => ({
        category: r.category,
        count: Number(r.count) || 0,
        bytes: Number(r.bytes) || 0,
      })),
      users,
      transactions: txRes.rows,
      campaigns: campaignsRes.rows,
      leads: leadsRes.rows,
      orgMembers: orgRes.rows,
      auditLogs: auditRes.rows,
    });
  } catch (error) {
    console.error("Nebula HQ overview error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load Nebula HQ telemetry",
      },
      { status: 500 }
    );
  }
}
