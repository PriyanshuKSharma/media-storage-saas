import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import { getCloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";
import { detectFileCategory } from "@/lib/format";

function normalizeExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  // Convert Google Drive share links into direct download URLs
  const gdriveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (gdriveMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${gdriveMatch[1]}`;
  }
  const gdriveOpenMatch = trimmed.match(/drive\.google\.com\/open\?id=([^&]+)/i);
  if (gdriveOpenMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${gdriveOpenMatch[1]}`;
  }
  return trimmed;
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        { error: "Cloudinary credentials are not configured." },
        { status: 500 }
      );
    }

    await ensureDriveSchema();

    const body = (await request.json()) as {
      url?: string;
      name?: string;
      folderId?: string | null;
      isPublic?: boolean;
    };

    if (!body.url?.trim()) {
      return NextResponse.json(
        { error: "Please provide a Google Drive link or direct file URL." },
        { status: 400 }
      );
    }

    const fetchUrl = normalizeExternalUrl(body.url);
    const cld = getCloudinary();

    const uploaded = await cld.uploader.upload(fetchUrl, {
      folder: "nebula-vault/drive",
      resource_type: "auto",
    });

    const fallbackName =
      body.name?.trim() ||
      uploaded.original_filename ||
      `imported-${Date.now()}`;
    const ext = uploaded.format ? `.${uploaded.format}` : "";
    const finalName = fallbackName.includes(".") ? fallbackName : `${fallbackName}${ext}`;
    const mimeGuess =
      uploaded.resource_type === "video"
        ? `video/${uploaded.format || "mp4"}`
        : uploaded.resource_type === "image"
        ? `image/${uploaded.format || "png"}`
        : "application/octet-stream";

    const category = detectFileCategory(mimeGuess, finalName);

    const item = await prisma.vaultItem.create({
      data: {
        name: finalName,
        description: `Imported from external URL`,
        mimeType: mimeGuess,
        category,
        resourceType: uploaded.resource_type || "raw",
        publicId: uploaded.public_id,
        url: uploaded.secure_url,
        originalSize: String(uploaded.bytes ?? 0),
        compressedSize: String(uploaded.bytes ?? 0),
        duration: typeof uploaded.duration === "number" ? uploaded.duration : 0,
        width: typeof uploaded.width === "number" ? uploaded.width : null,
        height: typeof uploaded.height === "number" ? uploaded.height : null,
        folderId: body.folderId || null,
        isPublic: body.isPublic ?? true,
        userId,
      },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("External URL import failed:", error);
    return NextResponse.json(
      {
        error:
          "Import failed. Make sure the Google Drive file is set to 'Anyone with the link' or the URL is publicly accessible.",
      },
      { status: 400 }
    );
  }
}
