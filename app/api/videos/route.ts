import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";

export async function GET(request: NextRequest) {
  try {
    await ensureDriveSchema();
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() || "";
    const mineOnly = searchParams.get("mine") === "true";

    let userId: string | null = null;
    if (mineOnly) {
      const session = await auth();
      userId = session.userId;
      if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const videos = await prisma.video.findMany({
      where: {
        ...(mineOnly && userId ? { userId } : {}),
        ...(query
          ? {
              OR: [
                { title: { contains: query, mode: "insensitive" } },
                { description: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(videos);
  } catch (error) {
    console.error("Error fetching videos:", error);
    return NextResponse.json(
      { error: "Failed to fetch videos" },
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
      title?: string;
      description?: string;
      publicId?: string;
      url?: string;
      originalSize?: string | number;
      compressedSize?: string | number;
      duration?: number;
      folderId?: string | null;
    };

    const title = body.title?.trim();
    if (!title || !body.publicId || !body.url) {
      return NextResponse.json(
        { error: "Missing required video metadata (title, publicId, url)." },
        { status: 400 }
      );
    }

    const originalSize = String(body.originalSize ?? 0);
    const compressedSize = String(body.compressedSize ?? body.originalSize ?? 0);
    const duration = Number(body.duration ?? 0);

    // Save to both Video table and unified Global Drive VaultItem table
    const [video] = await Promise.all([
      prisma.video.create({
        data: {
          title,
          description: body.description?.trim() || null,
          publicId: body.publicId,
          url: body.url,
          originalSize,
          compressedSize,
          duration,
          userId,
        },
      }),
      prisma.vaultItem.create({
        data: {
          name: title,
          description: body.description?.trim() || null,
          mimeType: "video/mp4",
          category: "video",
          resourceType: "video",
          publicId: body.publicId,
          url: body.url,
          originalSize,
          compressedSize,
          duration,
          folderId: body.folderId || null,
          isPublic: true,
          userId,
        },
      }),
    ]);

    return NextResponse.json(video, { status: 201 });
  } catch (error) {
    console.error("Error saving video metadata:", error);
    return NextResponse.json(
      { error: "Failed to save video metadata" },
      { status: 500 }
    );
  }
}
