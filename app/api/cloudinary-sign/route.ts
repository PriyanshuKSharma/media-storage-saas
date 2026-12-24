import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createUploadSignature, isCloudinaryConfigured } from "@/lib/cloudinary";
import { getUserStorageStatus } from "@/lib/admin";
import { formatBytes } from "@/lib/format";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        { error: "Cloudinary credentials are not configured on the server." },
        { status: 500 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      resourceType?: "video" | "image" | "raw" | "auto";
      scope?: "drive" | "video" | "social";
      fileSize?: number;
    };

    // Enforce Admin account suspension & per-user storage quota
    const storage = await getUserStorageStatus(userId);
    if (storage.isSuspended) {
      return NextResponse.json(
        {
          error:
            "Your account is currently suspended by an administrator. Uploads are disabled.",
        },
        { status: 403 }
      );
    }

    const incomingBytes = Math.max(0, Number(body.fileSize) || 0);
    if (storage.usedBytes + incomingBytes > storage.effectiveQuotaBytes) {
      return NextResponse.json(
        {
          error: `Storage quota exceeded (${formatBytes(
            storage.usedBytes
          )} used of ${formatBytes(
            storage.effectiveQuotaBytes
          )}). Upgrade your plan or free up space.`,
        },
        { status: 413 }
      );
    }

    let folder = "nebula-vault/drive";
    if (body.scope === "social" || body.resourceType === "image") {
      folder =
        body.scope === "drive" ? "nebula-vault/drive" : "nebula-vault/social";
    } else if (body.scope === "video" || body.resourceType === "video") {
      folder =
        body.scope === "drive" ? "nebula-vault/drive" : "nebula-vault/videos";
    }

    const timestamp = Math.round(Date.now() / 1000);
    const paramsToSign: Record<string, string | number> = {
      folder,
      timestamp,
    };

    const { signature, apiKey, cloudName } =
      createUploadSignature(paramsToSign);

    return NextResponse.json({
      timestamp,
      signature,
      folder,
      apiKey,
      cloudName,
    });
  } catch (error) {
    console.error("Failed to generate Cloudinary signature:", error);
    return NextResponse.json(
      { error: "Failed to initialize upload signature" },
      { status: 500 }
    );
  }
}
