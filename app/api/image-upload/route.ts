import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getCloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";

interface CloudinaryImageResult {
  public_id: string;
  secure_url: string;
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

    if (!file) {
      return NextResponse.json({ error: "File not found" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const cld = getCloudinary();

    const result = await new Promise<CloudinaryImageResult>((resolve, reject) => {
      const uploadStream = cld.uploader.upload_stream(
        { folder: "nebula-vault/social" },
        (error, uploadResult) => {
          if (error || !uploadResult) {
            reject(error ?? new Error("Upload failed"));
          } else {
            resolve({
              public_id: uploadResult.public_id,
              secure_url: uploadResult.secure_url,
            });
          }
        }
      );
      uploadStream.end(buffer);
    });

    return NextResponse.json(
      {
        publicId: result.public_id,
        url: result.secure_url,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error uploading image:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
