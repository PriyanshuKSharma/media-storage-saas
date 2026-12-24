import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import { resolveAdminContext } from "@/lib/admin";
import { destroyCloudinaryAsset } from "@/lib/cloudinary";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDriveSchema();
    const adminCtx = await resolveAdminContext();
    if (!adminCtx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!adminCtx.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = (await request.json()) as { isPublic?: boolean };

    const updated = await prisma.vaultItem.update({
      where: { id },
      data: {
        ...(typeof body.isPublic === "boolean"
          ? { isPublic: body.isPublic }
          : {}),
      },
    });

    return NextResponse.json({ ok: true, item: updated });
  } catch (error) {
    console.error("Admin file update error:", error);
    return NextResponse.json(
      { error: "Failed to update file visibility" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDriveSchema();
    const adminCtx = await resolveAdminContext();
    if (!adminCtx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!adminCtx.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const item = await prisma.vaultItem.findUnique({ where: { id } });
    if (!item) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const resourceType =
      item.resourceType === "video" || item.resourceType === "image"
        ? item.resourceType
        : "raw";

    await destroyCloudinaryAsset(item.publicId, resourceType).catch(() => {});
    await prisma.vaultItem.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin file delete error:", error);
    return NextResponse.json(
      { error: "Failed to permanently delete file" },
      { status: 500 }
    );
  }
}
