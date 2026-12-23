import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { getCloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const item = await prisma.vaultItem.findUnique({ where: { id } });

    if (!item || item.isTrashed) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    if (!item.isPublic) {
      const { userId } = await auth();
      if (!userId || userId !== item.userId) {
        return NextResponse.json({ error: "Private file" }, { status: 403 });
      }
    }

    return NextResponse.json(item);
  } catch (error) {
    console.error("Error fetching file:", error);
    return NextResponse.json({ error: "Failed to fetch file" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      name?: string;
      description?: string | null;
      isStarred?: boolean;
      isTrashed?: boolean;
      isPublic?: boolean;
      folderId?: string | null;
      incrementDownload?: boolean;
    };

    const existing = await prisma.vaultItem.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Allow public download counter increment
    if (body.incrementDownload && Object.keys(body).length === 1) {
      const updated = await prisma.vaultItem.update({
        where: { id },
        data: { downloads: { increment: 1 } },
      });
      return NextResponse.json(updated);
    }

    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (existing.userId !== userId) {
      return NextResponse.json(
        { error: "Only the file owner can modify this item" },
        { status: 403 }
      );
    }

    const updated = await prisma.vaultItem.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: body.name.trim() || existing.name } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.isStarred !== undefined ? { isStarred: body.isStarred } : {}),
        ...(body.isPublic !== undefined ? { isPublic: body.isPublic } : {}),
        ...(body.folderId !== undefined ? { folderId: body.folderId } : {}),
        ...(body.isTrashed !== undefined
          ? {
              isTrashed: body.isTrashed,
              trashedAt: body.isTrashed ? new Date() : null,
            }
          : {}),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating drive item:", error);
    return NextResponse.json(
      { error: "Failed to update file" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const item = await prisma.vaultItem.findUnique({ where: { id } });

    if (!item) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }
    if (item.userId !== userId) {
      return NextResponse.json(
        { error: "Only the file owner can permanently delete this item" },
        { status: 403 }
      );
    }

    if (isCloudinaryConfigured() && item.publicId) {
      try {
        const cld = getCloudinary();
        const resourceType =
          item.resourceType === "video" || item.resourceType === "image"
            ? item.resourceType
            : "raw";
        await cld.uploader.destroy(item.publicId, {
          resource_type: resourceType,
        });
      } catch (cldErr) {
        console.warn("Cloudinary delete warning:", cldErr);
      }
    }

    await prisma.vaultItem.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("Error deleting drive item:", error);
    return NextResponse.json(
      { error: "Failed to delete file" },
      { status: 500 }
    );
  }
}
