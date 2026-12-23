import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import { getCloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";

const EXT_MIME_MAP: Record<string, string> = {
  pdf: "application/pdf",
  txt: "text/plain; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  markdown: "text/markdown; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  tsv: "text/tab-separated-values; charset=utf-8",
  json: "application/json; charset=utf-8",
  xml: "application/xml; charset=utf-8",
  yaml: "text/yaml; charset=utf-8",
  yml: "text/yaml; charset=utf-8",
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  ts: "text/plain; charset=utf-8",
  tsx: "text/plain; charset=utf-8",
  jsx: "text/plain; charset=utf-8",
  py: "text/plain; charset=utf-8",
  java: "text/plain; charset=utf-8",
  c: "text/plain; charset=utf-8",
  cpp: "text/plain; charset=utf-8",
  sql: "text/plain; charset=utf-8",
  sh: "text/plain; charset=utf-8",
  log: "text/plain; charset=utf-8",
  ini: "text/plain; charset=utf-8",
  toml: "text/plain; charset=utf-8",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xlsm: "application/vnd.ms-excel.sheet.macroEnabled.12",
  xlsb: "application/vnd.ms-excel.sheet.binary.macroEnabled.12",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  m4v: "video/x-m4v",
  ogv: "video/ogg",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  flac: "audio/flac",
  aac: "audio/aac",
  opus: "audio/opus",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  avif: "image/avif",
  bmp: "image/bmp",
  ico: "image/x-icon",
  tif: "image/tiff",
  tiff: "image/tiff",
  heic: "image/heic",
  heif: "image/heif",
  zip: "application/zip",
};

function resolveContentType(name: string, storedMime: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext && EXT_MIME_MAP[ext]) return EXT_MIME_MAP[ext];
  if (storedMime && storedMime !== "application/octet-stream") {
    return storedMime;
  }
  return "application/octet-stream";
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDriveSchema();
    const { id } = await context.params;
    const item = await prisma.vaultItem.findUnique({ where: { id } });

    if (!item || item.isTrashed) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const { userId } = await auth();
    const isOwner = Boolean(userId && userId === item.userId);

    if (!item.isPublic && !isOwner) {
      return NextResponse.json({ error: "Private file" }, { status: 403 });
    }

    const isDownloadReq = request.nextUrl.searchParams.get("download") === "1";
    if (isDownloadReq && !isOwner && (item.shareRole || "viewer") === "viewer") {
      return NextResponse.json(
        { error: "Downloads are disabled on this Read-Only shared link" },
        { status: 403 }
      );
    }

    const range = request.headers.get("range");
    const fetchHeaders: Record<string, string> = {};
    if (range) fetchHeaders["Range"] = range;

    // 1. Try direct Cloudinary URL first
    let upstream = await fetch(item.url, {
      headers: fetchHeaders,
      cache: "no-store",
    });

    // 2. If Cloudinary blocks unauthenticated PDF/ZIP/raw delivery (401/403/404),
    //    automatically fall back to an authenticated signed Cloudinary download URL
    if (!upstream.ok && isCloudinaryConfigured() && item.publicId) {
      const cloudinary = getCloudinary();
      const ext = item.name.split(".").pop()?.toLowerCase() || "";
      const resourceType =
        item.resourceType === "video" || item.resourceType === "image"
          ? item.resourceType
          : "raw";

      const candidateUrls: string[] = [];
      try {
        candidateUrls.push(
          cloudinary.utils.private_download_url(item.publicId, ext, {
            resource_type: resourceType,
            type: "upload",
            expires_at: Math.floor(Date.now() / 1000) + 300,
          })
        );
      } catch {
        // ignore if format invalid
      }
      try {
        candidateUrls.push(
          cloudinary.url(item.publicId, {
            resource_type: resourceType,
            sign_url: true,
            secure: true,
          })
        );
      } catch {
        // ignore
      }

      for (const signedUrl of candidateUrls) {
        const retry = await fetch(signedUrl, {
          headers: fetchHeaders,
          cache: "no-store",
        });
        if (retry.ok) {
          upstream = retry;
          break;
        }
      }
    }

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        {
          error:
            "Unable to stream file from storage. If this is a PDF on a free Cloudinary account, enable 'Allow delivery of PDF and ZIP files' in Cloudinary Settings > Security.",
        },
        { status: upstream.status || 502 }
      );
    }

    const isDownload = request.nextUrl.searchParams.get("download") === "1";
    const contentType = resolveContentType(item.name, item.mimeType);
    const safeFilename = item.name.replace(/["\r\n]/g, "_");

    const responseHeaders = new Headers();
    responseHeaders.set("Content-Type", contentType);
    responseHeaders.set(
      "Content-Disposition",
      `${isDownload ? "attachment" : "inline"}; filename="${safeFilename}"`
    );
    responseHeaders.set("Cache-Control", "private, max-age=300");

    const contentLength = upstream.headers.get("content-length");
    if (contentLength) responseHeaders.set("Content-Length", contentLength);

    const contentRange = upstream.headers.get("content-range");
    if (contentRange) responseHeaders.set("Content-Range", contentRange);

    const acceptRanges = upstream.headers.get("accept-ranges");
    if (acceptRanges) responseHeaders.set("Accept-Ranges", acceptRanges);

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("Error streaming file content:", error);
    return NextResponse.json(
      { error: "Failed to stream file content" },
      { status: 500 }
    );
  }
}
