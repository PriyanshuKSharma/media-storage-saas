import { v2 as cloudinary } from "cloudinary";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export function getCloudinary() {
  cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

export function createUploadSignature(
  paramsToSign: Record<string, string | number>
) {
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

  if (!apiSecret || !apiKey || !cloudName) {
    throw new Error("Cloudinary environment variables are not configured.");
  }

  const cld = getCloudinary();
  const signature = cld.utils.api_sign_request(paramsToSign, apiSecret);

  return {
    signature,
    apiKey,
    cloudName,
  };
}

export async function destroyCloudinaryAsset(
  publicId: string,
  resourceType: "image" | "video" | "raw" = "raw"
): Promise<void> {
  if (!publicId || !isCloudinaryConfigured()) return;
  const cld = getCloudinary();
  await cld.uploader.destroy(publicId, {
    resource_type: resourceType,
    invalidate: true,
  });
}
