import { filesize } from "filesize";

export function formatBytes(bytesInput: number | string): string {
  const bytes = Number(bytesInput);
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  return String(filesize(bytes, { standard: "jedec", round: 1 }));
}

export function formatDuration(secondsInput: number): string {
  if (!Number.isFinite(secondsInput) || secondsInput <= 0) return "0:00";
  const totalSeconds = Math.round(secondsInput);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function calcSavingsPercent(
  originalSize: number | string,
  compressedSize: number | string
): number {
  const orig = Number(originalSize);
  const comp = Number(compressedSize);
  if (!Number.isFinite(orig) || orig <= 0 || !Number.isFinite(comp)) return 0;
  const pct = Math.round((1 - comp / orig) * 100);
  return Math.max(0, Math.min(99, pct));
}

export function getVideoThumbnailUrl(publicId: string, fallbackUrl?: string): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !publicId) return fallbackUrl || "";
  return `https://res.cloudinary.com/${cloudName}/video/upload/c_fill,g_auto,h_360,w_640,q_auto,f_jpg/${publicId}.jpg`;
}

export function getOptimizedVideoUrl(publicId: string, fallbackUrl?: string): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !publicId) return fallbackUrl || "";
  return `https://res.cloudinary.com/${cloudName}/video/upload/q_auto,f_mp4/${publicId}.mp4`;
}
