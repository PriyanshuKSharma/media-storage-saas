import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";

export async function GET(request: NextRequest) {
  try {
    await ensureDriveSchema();
    const { userId } = await auth();
    const { searchParams } = new URL(request.url);
    const all = searchParams.get("all") === "true";

    const folders = await prisma.folder.findMany({
      where: {
        ...(all ? {} : { parentId: searchParams.get("parentId") || null }),
        OR: userId ? [{ isPublic: true }, { userId }] : [{ isPublic: true }],
      },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            items: { where: { isTrashed: false } },
            children: true,
          },
        },
      },
    });

    return NextResponse.json(folders);
  } catch (error) {
    console.error("Error fetching folders:", error);
    return NextResponse.json(
      { error: "Failed to fetch folders" },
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
      parentId?: string | null;
      color?: string;
      isPublic?: boolean;
    };

    const name = body.name?.trim();
    if (!name) {
      return NextResponse.json(
        { error: "Folder name is required" },
        { status: 400 }
      );
    }

    const folder = await prisma.folder.create({
      data: {
        name,
        parentId: body.parentId || null,
        color: body.color || "indigo",
        isPublic: body.isPublic ?? false,
        userId,
      },
      include: {
        _count: {
          select: {
            items: { where: { isTrashed: false } },
            children: true,
          },
        },
      },
    });

    return NextResponse.json(folder, { status: 201 });
  } catch (error) {
    console.error("Error creating folder:", error);
    return NextResponse.json(
      { error: "Failed to create folder" },
      { status: 500 }
    );
  }
}
