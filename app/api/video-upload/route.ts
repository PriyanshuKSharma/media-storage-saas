import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { getCloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";

interface CloudinaryVideoResult {
  public_id: string;
  secure_url: string;
  bytes: number;
  duration?: number;
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        { error: "Cloudinary credentials not configured" },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const title = (formData.get("title") as string | null)?.trim();
    const description = (formData.get("description") as string | null)?.trim() || null;
    const originalSize = (formData.get("originalSize") as string | null) || "0";

    if (!file || !title) {
      return NextResponse.json(
        { error: "File and title are required" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const cld = getCloudinary();

    const result = await new Promise<CloudinaryVideoResult>((resolve, reject) => {
      const uploadStream = cld.uploader.upload_stream(
        {
          resource_type: "video",
          folder: "nebula-vault/videos",
          transformation: [{ quality: "auto", fetch_format: "mp4" }],
        },
        (error, uploadResult) => {
          if (error || !uploadResult) {
            reject(error ?? new Error("Upload failed"));
          } else {
            resolve({
              public_id: uploadResult.public_id,
              secure_url: uploadResult.secure_url,
              bytes: uploadResult.bytes,
              duration: uploadResult.duration,
            });
          }
        }
      );
      uploadStream.end(buffer);
    });

    const video = await prisma.video.create({
      data: {
        title,
        description,
        url: result.secure_url,
        publicId: result.public_id,
        originalSize,
        compressedSize: String(result.bytes),
        duration: result.duration ?? 0,
        userId,
      },
    });

    return NextResponse.json(video, { status: 201 });
  } catch (error) {
    console.error("Upload video failed:", error);
    return NextResponse.json(
      { error: "Upload video failed" },
      { status: 500 }
    );
  }
}
