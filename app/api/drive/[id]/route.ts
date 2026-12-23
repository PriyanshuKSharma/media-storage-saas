import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import { getCloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";

const VALID_SHARE_ROLES = ["viewer", "downloader", "commenter", "editor"] as const;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDriveSchema();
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
    await ensureDriveSchema();
    const { id } = await context.params;
    const body = (await request.json()) as {
      name?: string;
      description?: string | null;
      isStarred?: boolean;
      isTrashed?: boolean;
      isPublic?: boolean;
      shareRole?: string;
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

    const isOwner = existing.userId === userId;
    const isEditorCollaborator =
      !isOwner && existing.isPublic && existing.shareRole === "editor";

    if (!isOwner && !isEditorCollaborator) {
      return NextResponse.json(
        { error: "Only the file owner or an Editor collaborator can modify this item" },
        { status: 403 }
      );
    }

    // Collaborators with Read & Write ("editor") role can only update name & description
    if (isEditorCollaborator) {
      const updated = await prisma.vaultItem.update({
        where: { id },
        data: {
          ...(body.name !== undefined ? { name: body.name.trim() || existing.name } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
        },
      });
      return NextResponse.json(updated);
    }

    const validRole =
      body.shareRole &&
      (VALID_SHARE_ROLES as readonly string[]).includes(body.shareRole)
        ? body.shareRole
        : undefined;

    const updated = await prisma.vaultItem.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: body.name.trim() || existing.name } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.isStarred !== undefined ? { isStarred: body.isStarred } : {}),
        ...(body.isPublic !== undefined ? { isPublic: body.isPublic } : {}),
        ...(validRole !== undefined ? { shareRole: validRole } : {}),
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
    console.error("Error updating file:", error);
    return NextResponse.json({ error: "Failed to update file" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDriveSchema();
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.vaultItem.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }
    if (existing.userId !== userId) {
      return NextResponse.json(
        { error: "Only the file owner can delete this item" },
        { status: 403 }
      );
    }

    if (isCloudinaryConfigured() && existing.publicId) {
      try {
        const cloudinary = getCloudinary();
        const resourceType =
          existing.resourceType === "video" || existing.resourceType === "image"
            ? existing.resourceType
            : "raw";
        await cloudinary.uploader.destroy(existing.publicId, {
          resource_type: resourceType,
        });
      } catch (err) {
        console.warn("Cloudinary asset cleanup skipped:", err);
      }
    }

    await prisma.vaultItem.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("Error deleting file:", error);
    return NextResponse.json({ error: "Failed to delete file" }, { status: 500 });
  }
}
