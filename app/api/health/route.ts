import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isCloudinaryConfigured } from "@/lib/cloudinary";

export async function GET() {
  let databaseOk = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    databaseOk = true;
  } catch {
    databaseOk = false;
  }

  const cloudinaryOk = isCloudinaryConfigured();
  const clerkOk = Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
      process.env.CLERK_SECRET_KEY
  );

  const healthy = databaseOk && cloudinaryOk && clerkOk;

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      checks: {
        database: databaseOk,
        cloudinary: cloudinaryOk,
        clerk: clerkOk,
      },
      timestamp: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503 }
  );
}
