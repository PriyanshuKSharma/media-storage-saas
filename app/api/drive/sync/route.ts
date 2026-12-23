import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import { isCloudinaryConfigured } from "@/lib/cloudinary";

export async function POST() {
  try {
    await ensureDriveSchema();
    const [itemCount, folderCount] = await Promise.all([
      prisma.vaultItem.count(),
      prisma.folder.count(),
    ]);

    return NextResponse.json({
      synced: true,
      database: true,
      cloudinary: isCloudinaryConfigured(),
      clerk: Boolean(
        process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
          process.env.CLERK_SECRET_KEY
      ),
      counts: { items: itemCount, folders: folderCount },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Drive sync failed:", error);
    return NextResponse.json(
      {
        synced: false,
        error:
          "Could not connect to PostgreSQL. Verify DATABASE_URL in Vercel Environment Variables.",
      },
      { status: 500 }
    );
  }
}
