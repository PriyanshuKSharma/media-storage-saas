import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import { calcSavingsPercent } from "@/lib/format";

const DEFAULT_QUOTA_BYTES = 25 * 1024 * 1024 * 1024; // 25 GB display quota

export async function GET(request: NextRequest) {
  try {
    await ensureDriveSchema();
    const { userId } = await auth();
    const { searchParams } = new URL(request.url);

    const view = searchParams.get("view") || "global"; // global | my-drive | starred | recent | trash
    const folderId = searchParams.get("folderId") || null;
    const category = searchParams.get("category") || "all";
    const query = searchParams.get("q")?.trim() || "";
    const sort = searchParams.get("sort") || "newest";

    if ((view === "my-drive" || view === "starred" || view === "trash") && !userId) {
      return NextResponse.json({
        items: [],
        folders: [],
        breadcrumbs: [],
        stats: {
          totalFiles: 0,
          totalFolders: 0,
          totalOriginalBytes: 0,
          totalCompressedBytes: 0,
          averageSavings: 0,
          quotaBytes: DEFAULT_QUOTA_BYTES,
        },
        requiresAuth: true,
      });
    }

    const itemWhere: Prisma.VaultItemWhereInput = {
      isTrashed: view === "trash",
    };

    if (view === "my-drive" && userId) {
      itemWhere.userId = userId;
      if (!query) itemWhere.folderId = folderId;
    } else if (view === "starred" && userId) {
      itemWhere.userId = userId;
      itemWhere.isStarred = true;
    } else if (view === "trash" && userId) {
      itemWhere.userId = userId;
    } else if (view === "recent" || view === "all") {
      itemWhere.OR = userId
        ? [{ isPublic: true }, { userId }]
        : [{ isPublic: true }];
    } else {
      // Global Drive
      itemWhere.OR = userId
        ? [{ isPublic: true }, { userId }]
        : [{ isPublic: true }];
      if (!query) itemWhere.folderId = folderId;
    }

    if (category !== "all") {
      itemWhere.category = category;
    }

    if (query) {
      const searchCond: Prisma.VaultItemWhereInput = {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } },
          { mimeType: { contains: query, mode: "insensitive" } },
        ],
      };
      itemWhere.AND = [searchCond];
    }

    let orderBy: Prisma.VaultItemOrderByWithRelationInput = { createdAt: "desc" };
    if (sort === "oldest") orderBy = { createdAt: "asc" };
    if (sort === "name") orderBy = { name: "asc" };

    // Folders query (only for global & my-drive when not in trash/starred/recent)
    const showFolders = (view === "global" || view === "my-drive") && !query;
    const folderWhere: Prisma.FolderWhereInput = {
      parentId: folderId,
      ...(view === "my-drive" && userId
        ? { userId }
        : { OR: userId ? [{ isPublic: true }, { userId }] : [{ isPublic: true }] }),
    };

    const [items, folders, allActiveItems, totalFolders] = await Promise.all([
      prisma.vaultItem.findMany({
        where: itemWhere,
        orderBy,
        take: view === "recent" ? 30 : view === "all" ? 500 : 200,
      }),
      showFolders
        ? prisma.folder.findMany({
            where: folderWhere,
            orderBy: { name: "asc" },
            include: {
              _count: {
                select: {
                  items: { where: { isTrashed: false } },
                  children: true,
                },
              },
            },
          })
        : Promise.resolve([]),
      prisma.vaultItem.findMany({
        where: {
          isTrashed: false,
          OR: userId ? [{ isPublic: true }, { userId }] : [{ isPublic: true }],
        },
        select: { originalSize: true, compressedSize: true },
      }),
      prisma.folder.count({
        where: {
          OR: userId ? [{ isPublic: true }, { userId }] : [{ isPublic: true }],
        },
      }),
    ]);

    // Build folder breadcrumbs
    const breadcrumbs: Array<{ id: string; name: string }> = [];
    let cursorId = folderId;
    let guard = 0;
    while (cursorId && guard < 10) {
      const f = await prisma.folder.findUnique({
        where: { id: cursorId },
        select: { id: true, name: true, parentId: true },
      });
      if (!f) break;
      breadcrumbs.unshift({ id: f.id, name: f.name });
      cursorId = f.parentId;
      guard++;
    }

    let totalOriginalBytes = 0;
    let totalCompressedBytes = 0;
    for (const row of allActiveItems) {
      totalOriginalBytes += Number(row.originalSize) || 0;
      totalCompressedBytes += Number(row.compressedSize) || 0;
    }

    const sortedItems =
      sort === "size"
        ? [...items].sort(
            (a, b) => Number(b.compressedSize) - Number(a.compressedSize)
          )
        : items;

    return NextResponse.json({
      items: sortedItems,
      folders,
      breadcrumbs,
      stats: {
        totalFiles: allActiveItems.length,
        totalFolders,
        totalOriginalBytes,
        totalCompressedBytes,
        averageSavings: calcSavingsPercent(
          totalOriginalBytes,
          totalCompressedBytes
        ),
        quotaBytes: DEFAULT_QUOTA_BYTES,
      },
    });
  } catch (error) {
    console.error("Error fetching Global Drive:", error);
    return NextResponse.json(
      {
        error:
          "Failed to fetch drive items. Make sure you ran `npx prisma db push` after updating the schema.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDriveSchema();
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as {
      name?: string;
      description?: string;
      mimeType?: string;
      category?: string;
      resourceType?: string;
      publicId?: string;
      url?: string;
      originalSize?: string | number;
      compressedSize?: string | number;
      duration?: number;
      width?: number | null;
      height?: number | null;
      folderId?: string | null;
      isPublic?: boolean;
      shareRole?: string;
    };

    const name = body.name?.trim();
    if (!name || !body.publicId || !body.url) {
      return NextResponse.json(
        { error: "Missing required file metadata (name, publicId, url)." },
        { status: 400 }
      );
    }

    const item = await prisma.vaultItem.create({
      data: {
        name,
        description: body.description?.trim() || null,
        mimeType: body.mimeType || "application/octet-stream",
        category: body.category || "other",
        resourceType: body.resourceType || "raw",
        publicId: body.publicId,
        url: body.url,
        originalSize: String(body.originalSize ?? 0),
        compressedSize: String(body.compressedSize ?? body.originalSize ?? 0),
        duration: Number(body.duration ?? 0),
        width: typeof body.width === "number" ? body.width : null,
        height: typeof body.height === "number" ? body.height : null,
        folderId: body.folderId || null,
        isPublic: body.isPublic ?? false,
        shareRole: body.shareRole || "viewer",
        userId,
      },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("Error saving drive item:", error);
    return NextResponse.json(
      { error: "Failed to save file metadata" },
      { status: 500 }
    );
  }
}
