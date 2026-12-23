import { filesize } from "filesize";
import { FileCategory, CloudinaryResourceType } from "@/types";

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

export function getFileExtension(filename = ""): string {
  const parts = filename.toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() || "" : "";
}

export function detectFileCategory(mimeType: string, filename = ""): FileCategory {
  const mime = mimeType.toLowerCase();
  const ext = getFileExtension(filename);

  if (
    mime.startsWith("video/") ||
    ["mp4", "mov", "webm", "mkv", "avi", "m4v", "ogv", "3gp", "flv", "wmv", "ts"].includes(ext)
  ) {
    return "video";
  }
  if (
    mime.startsWith("image/") ||
    [
      "png",
      "jpg",
      "jpeg",
      "webp",
      "gif",
      "svg",
      "avif",
      "bmp",
      "ico",
      "heic",
      "heif",
      "tif",
      "tiff",
      "psd",
    ].includes(ext)
  ) {
    return "image";
  }
  if (
    mime.startsWith("audio/") ||
    ["mp3", "wav", "ogg", "m4a", "flac", "aac", "wma", "opus", "aiff", "amr"].includes(ext)
  ) {
    return "audio";
  }
  if (
    mime.includes("zip") ||
    mime.includes("tar") ||
    mime.includes("rar") ||
    mime.includes("7z") ||
    mime.includes("gzip") ||
    ["zip", "tar", "gz", "rar", "7z", "bz2", "xz"].includes(ext)
  ) {
    return "archive";
  }
  if (
    mime.includes("pdf") ||
    mime.includes("word") ||
    mime.includes("document") ||
    mime.includes("spreadsheet") ||
    mime.includes("excel") ||
    mime.includes("presentation") ||
    mime.includes("powerpoint") ||
    mime.startsWith("text/") ||
    [
      "pdf",
      "doc",
      "docx",
      "rtf",
      "odt",
      "xls",
      "xlsx",
      "xlsm",
      "xlsb",
      "ods",
      "csv",
      "tsv",
      "ppt",
      "pptx",
      "odp",
      "txt",
      "md",
      "markdown",
      "json",
      "xml",
      "yaml",
      "yml",
      "html",
      "css",
      "js",
      "ts",
      "tsx",
      "jsx",
      "py",
      "java",
      "c",
      "cpp",
      "sql",
      "sh",
      "log",
      "ini",
      "toml",
    ].includes(ext)
  ) {
    return "document";
  }
  return "other";
}

export function detectResourceType(category: FileCategory): CloudinaryResourceType {
  if (category === "video" || category === "audio") return "video";
  if (category === "image") return "image";
  return "raw";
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

export function getOptimizedAudioUrl(publicId: string, fallbackUrl?: string): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !publicId) return fallbackUrl || "";
  return `https://res.cloudinary.com/${cloudName}/video/upload/f_mp3/${publicId}.mp3`;
}

export function getOptimizedImageUrl(publicId: string, fallbackUrl?: string): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !publicId) return fallbackUrl || "";
  return `https://res.cloudinary.com/${cloudName}/image/upload/q_auto,f_auto/${publicId}`;
}

export function getImageThumbnailUrl(publicId: string, fallbackUrl?: string): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !publicId) return fallbackUrl || "";
  return `https://res.cloudinary.com/${cloudName}/image/upload/c_fill,g_auto,h_360,w_640,q_auto,f_auto/${publicId}`;
}
