import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import { resolveAdminContext } from "@/lib/admin";
import { getSubscriptionPlan } from "@/lib/subscriptionPlans";
import { calcSavingsPercent } from "@/lib/format";

export async function GET() {
  try {
    await ensureDriveSchema();
    const adminCtx = await resolveAdminContext();

    if (!adminCtx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!adminCtx.isAdmin) {
      return NextResponse.json(
        {
          error: "Admin access required",
          isAdmin: false,
          canBootstrapAdmin: adminCtx.canBootstrapAdmin,
        },
        { status: 403 }
      );
    }

    const [profiles, items, folders] = await Promise.all([
      prisma.userProfile.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.vaultItem.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.folder.findMany({ select: { id: true, userId: true } }),
    ]);

    // Build unified user map (includes profiles AND any userId seen in VaultItem/Folder)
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
        trashedBytes: number;
        fileCount: number;
        folderCount: number;
        publicCount: number;
        privateCount: number;
        downloads: number;
        createdAt: string;
        lastActivityAt: string | null;
      }
    >();

    for (const p of profiles) {
      const plan = getSubscriptionPlan(p.planId);
      const customQuota =
        p.customQuotaBytes && Number(p.customQuotaBytes) > 0
          ? Number(p.customQuotaBytes)
          : null;
      userMap.set(p.userId, {
        userId: p.userId,
        email: p.email,
        displayName: p.displayName,
        role: p.role || "user",
        planId: plan.id,
        customQuotaBytes: customQuota,
        effectiveQuotaBytes: customQuota ?? plan.quotaBytes,
        isSuspended: Boolean(p.isSuspended),
        notes: p.notes,
        usedBytes: 0,
        originalBytes: 0,
        trashedBytes: 0,
        fileCount: 0,
        folderCount: 0,
        publicCount: 0,
        privateCount: 0,
        downloads: 0,
        createdAt: p.createdAt.toISOString(),
        lastActivityAt: p.updatedAt.toISOString(),
      });
    }

    const ensureUserEntry = (uid: string, createdAt: Date) => {
      if (!userMap.has(uid)) {
        const basicPlan = getSubscriptionPlan("basic");
        userMap.set(uid, {
          userId: uid,
          email: null,
          displayName: null,
          role: "user",
          planId: "basic",
          customQuotaBytes: null,
          effectiveQuotaBytes: basicPlan.quotaBytes,
          isSuspended: false,
          notes: null,
          usedBytes: 0,
          originalBytes: 0,
          trashedBytes: 0,
          fileCount: 0,
          folderCount: 0,
          publicCount: 0,
          privateCount: 0,
          downloads: 0,
          createdAt: createdAt.toISOString(),
          lastActivityAt: createdAt.toISOString(),
        });
      }
      return userMap.get(uid)!;
    };

    let totalUsedBytes = 0;
    let totalOriginalBytes = 0;
    let totalTrashedBytes = 0;
    let totalPublicFiles = 0;
    let totalPrivateFiles = 0;
    let totalDownloads = 0;

    const categoryBreakdown: Record<string, { count: number; bytes: number }> = {
      video: { count: 0, bytes: 0 },
      image: { count: 0, bytes: 0 },
      document: { count: 0, bytes: 0 },
      audio: { count: 0, bytes: 0 },
      archive: { count: 0, bytes: 0 },
      other: { count: 0, bytes: 0 },
    };

    for (const item of items) {
      const entry = ensureUserEntry(item.userId, item.createdAt);
      const comp = Number(item.compressedSize) || 0;
      const orig = Number(item.originalSize) || 0;
      const dl = Number(item.downloads) || 0;

      if (item.isTrashed) {
        entry.trashedBytes += comp;
        totalTrashedBytes += comp;
      } else {
        entry.usedBytes += comp;
        entry.originalBytes += orig;
        entry.fileCount += 1;
        entry.downloads += dl;
        if (item.isPublic) {
          entry.publicCount += 1;
          totalPublicFiles += 1;
        } else {
          entry.privateCount += 1;
          totalPrivateFiles += 1;
        }

        totalUsedBytes += comp;
        totalOriginalBytes += orig;
        totalDownloads += dl;

        const catKey = categoryBreakdown[item.category]
          ? item.category
          : "other";
        categoryBreakdown[catKey].count += 1;
        categoryBreakdown[catKey].bytes += comp;
      }

      if (
        !entry.lastActivityAt ||
        item.createdAt.toISOString() > entry.lastActivityAt
      ) {
        entry.lastActivityAt = item.createdAt.toISOString();
      }
    }

    for (const f of folders) {
      const entry = ensureUserEntry(f.userId, new Date());
      entry.folderCount += 1;
    }

    const users = Array.from(userMap.values()).sort(
      (a, b) => b.usedBytes - a.usedBytes
    );

    // Real SaaS revenue & estimated infra cost modeling
    let estimatedMrrInr = 0;
    let estimatedMrrUsd = 0;
    let suspendedCount = 0;
    let adminCount = 0;

    for (const u of users) {
      const plan = getSubscriptionPlan(u.planId);
      estimatedMrrInr += plan.price.inr;
      estimatedMrrUsd += plan.price.usd;
      if (u.isSuspended) suspendedCount += 1;
      if (u.role === "admin") adminCount += 1;
    }

    // Approximate real infra cost: Cloudinary (~$0.44/GB credit) + Neon storage ($0.35/GB)
    const totalUsedGb = totalUsedBytes / (1024 * 1024 * 1024);
    const estimatedInfraUsd = Number((totalUsedGb * 0.44 + totalUsedGb * 0.35).toFixed(2));
    const estimatedInfraInr = Math.round(estimatedInfraUsd * 84);

    const filesForModeration = items
      .filter((i) => !i.isTrashed)
      .slice(0, 120)
      .map((i) => {
        const owner = userMap.get(i.userId);
        return {
          id: i.id,
          name: i.name,
          category: i.category,
          mimeType: i.mimeType,
          compressedSize: Number(i.compressedSize) || 0,
          originalSize: Number(i.originalSize) || 0,
          isPublic: i.isPublic,
          shareRole: i.shareRole || "viewer",
          downloads: i.downloads,
          userId: i.userId,
          ownerEmail: owner?.email || null,
          ownerName: owner?.displayName || null,
          createdAt: i.createdAt.toISOString(),
        };
      });

    return NextResponse.json({
      isAdmin: true,
      currentAdminId: adminCtx.userId,
      summary: {
        totalUsers: users.length,
        activeUsers: users.length - suspendedCount,
        suspendedUsers: suspendedCount,
        adminCount,
        totalFiles: totalPublicFiles + totalPrivateFiles,
        totalFolders: folders.length,
        totalPublicFiles,
        totalPrivateFiles,
        totalDownloads,
        totalUsedBytes,
        totalOriginalBytes,
        totalTrashedBytes,
        averageSavings: calcSavingsPercent(totalOriginalBytes, totalUsedBytes),
        estimatedMrrInr,
        estimatedMrrUsd,
        estimatedInfraInr,
        estimatedInfraUsd,
      },
      categoryBreakdown,
      users,
      files: filesForModeration,
    });
  } catch (error) {
    console.error("Admin overview error:", error);
    return NextResponse.json(
      { error: "Failed to load admin overview" },
      { status: 500 }
    );
  }
}
