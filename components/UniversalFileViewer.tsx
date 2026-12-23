"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Music,
  Archive,
  FileText,
  File as FileIcon,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ExternalLink,
  Copy,
  Check,
  Search,
  Loader2,
  Download,
  WrapText,
} from "lucide-react";
import {
  getFileExtension,
  getOptimizedAudioUrl,
  getOptimizedImageUrl,
  getOptimizedVideoUrl,
} from "@/lib/format";

export interface PreviewableItem {
  id: string;
  name: string;
  mimeType: string;
  category: string;
  resourceType: string;
  publicId: string;
  url: string;
}

const TEXT_EXTS = new Set([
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
  "env",
]);

const OFFICE_EXTS = new Set([
  "doc",
  "docx",
  "rtf",
  "odt",
  "xls",
  "xlsx",
  "xlsm",
  "xlsb",
  "ods",
  "ppt",
  "pptx",
  "odp",
]);

const SPREADSHEET_TEXT_EXTS = new Set(["csv", "tsv"]);

function parseDelimitedText(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (ch === '"') {
      if (inQuotes && next === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      row.push(cell);
      cell = "";
    } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (ch === "\r" && next === "\n") i++;
      row.push(cell);
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((c) => c.trim() !== "")) rows.push(row);
  }
  return rows.slice(0, 500);
}

export default function UniversalFileViewer({
  item,
  heightClass = "h-[68vh]",
}: {
  item: PreviewableItem;
  heightClass?: string;
}) {
  const ext = getFileExtension(item.name);
  const mime = (item.mimeType || "").toLowerCase();

  const isPdf = ext === "pdf" || mime.includes("pdf");
  const isCsv = SPREADSHEET_TEXT_EXTS.has(ext) || mime.includes("csv");
  const isOffice =
    OFFICE_EXTS.has(ext) ||
    mime.includes("word") ||
    mime.includes("excel") ||
    mime.includes("spreadsheet") ||
    mime.includes("powerpoint") ||
    mime.includes("presentation");
  const isText =
    !isCsv &&
    !isPdf &&
    !isOffice &&
    (TEXT_EXTS.has(ext) || mime.startsWith("text/") || mime.includes("json"));
  const isVideo = item.category === "video" || mime.startsWith("video/");
  const isAudio = item.category === "audio" || mime.startsWith("audio/");
  const isImage = item.category === "image" || mime.startsWith("image/");

  const proxyUrl = `/api/drive/${item.id}/content`;
  const downloadUrl = `/api/drive/${item.id}/content?download=1`;

  const [zoom, setZoom] = useState(1);
  const [imgFallback, setImgFallback] = useState(false);
  const [pdfEngine, setPdfEngine] = useState<"native" | "google">("native");
  const [officeEngine, setOfficeEngine] = useState<"office" | "google">("office");
  const [textContent, setTextContent] = useState<string | null>(null);
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);
  const [wrapLines, setWrapLines] = useState(true);
  const [copiedText, setCopiedText] = useState(false);
  const [tableFilter, setTableFilter] = useState("");
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    setZoom(1);
    setImgFallback(false);
    setPdfEngine("native");
    setOfficeEngine("office");
    setTextContent(null);
    setTextError(null);
    setTableFilter("");
  }, [item.id]);

  useEffect(() => {
    if (!isText && !isCsv) return;
    let active = true;
    setTextLoading(true);
    setTextError(null);

    fetch(proxyUrl)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((txt) => {
        if (active) setTextContent(txt);
      })
      .catch(() => {
        if (active) setTextError("Unable to load text preview for this file.");
      })
      .finally(() => {
        if (active) setTextLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isText, isCsv, proxyUrl]);

  const parsedCsv = useMemo(() => {
    if (!isCsv || !textContent) return [];
    const delimiter = ext === "tsv" ? "\t" : ",";
    return parseDelimitedText(textContent, delimiter);
  }, [isCsv, textContent, ext]);

  const filteredCsvRows = useMemo(() => {
    if (parsedCsv.length <= 1) return [];
    const body = parsedCsv.slice(1);
    if (!tableFilter.trim()) return body;
    const q = tableFilter.toLowerCase();
    return body.filter((r) => r.some((cell) => cell.toLowerCase().includes(q)));
  }, [parsedCsv, tableFilter]);

  // 1. VIDEO PLAYER (MP4, MOV, WebM, MKV, AVI, M4V, OGV, etc.)
  if (isVideo) {
    const optimizedMp4 =
      item.resourceType === "video" && item.publicId
        ? getOptimizedVideoUrl(item.publicId, item.url)
        : "";
    return (
      <div className="w-full h-full flex items-center justify-center bg-black p-2">
        <video
          key={item.id}
          controls
          playsInline
          preload="metadata"
          className="max-h-full max-w-full rounded-lg outline-none"
        >
          {optimizedMp4 && <source src={optimizedMp4} type="video/mp4" />}
          <source src={proxyUrl} type={mime || "video/mp4"} />
          <source src={item.url} />
        </video>
      </div>
    );
  }

  // 2. AUDIO PLAYER (MP3, WAV, OGG, FLAC, M4A, AAC, OPUS, WMA, etc.)
  if (isAudio) {
    const optimizedMp3 =
      item.resourceType === "video" && item.publicId
        ? getOptimizedAudioUrl(item.publicId, item.url)
        : "";
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-5 bg-zinc-950">
        <div className="w-20 h-20 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center">
          <Music className="w-9 h-9" />
        </div>
        <div className="space-y-1 max-w-md">
          <p className="text-sm font-semibold text-zinc-100 break-words">
            {item.name}
          </p>
          <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
            {ext || "audio"} · Stream Ready
          </p>
        </div>
        <audio key={item.id} controls className="w-full max-w-md">
          <source src={proxyUrl} type={mime || "audio/mpeg"} />
          {optimizedMp3 && <source src={optimizedMp3} type="audio/mpeg" />}
          <source src={item.url} />
        </audio>
      </div>
    );
  }

  // 3. IMAGE VIEWER (PNG, JPG, WebP, GIF, SVG, AVIF, BMP, HEIC, TIFF, PSD, etc.)
  if (isImage) {
    const imgSrc =
      !imgFallback && item.resourceType === "image" && item.publicId && ext !== "svg"
        ? getOptimizedImageUrl(item.publicId, proxyUrl)
        : proxyUrl;

    return (
      <div className="w-full h-full flex flex-col bg-zinc-950">
        <div className="px-3 py-2 border-b border-zinc-800/80 flex items-center justify-between text-xs text-zinc-300">
          <span className="font-mono text-[11px] text-zinc-400 uppercase">
            {ext || "image"} · {Math.round(zoom * 100)}%
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
              className="p-1.5 rounded-md hover:bg-zinc-800"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="p-1.5 rounded-md hover:bg-zinc-800"
              title="Reset zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
              className="p-1.5 rounded-md hover:bg-zinc-800"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto flex items-center justify-center p-4">
          <img
            src={imgSrc}
            alt={item.name}
            onError={() => {
              if (!imgFallback) setImgFallback(true);
            }}
            style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
            className="max-h-full max-w-full object-contain transition-transform duration-150"
          />
        </div>
      </div>
    );
  }

  // 4. PDF VIEWER (Same-Origin Proxy + Google Docs Viewer fallback)
  if (isPdf) {
    const absoluteProxy = origin ? `${origin}${proxyUrl}` : item.url;
    const iframeSrc =
      pdfEngine === "native"
        ? `${proxyUrl}#toolbar=1&navpanes=0`
        : `https://docs.google.com/gview?url=${encodeURIComponent(absoluteProxy)}&embedded=true`;

    return (
      <div className={`w-full ${heightClass} flex flex-col bg-zinc-950`}>
        <div className="px-3 py-2 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
          <div className="inline-flex items-center rounded-lg bg-zinc-900 border border-zinc-800 p-0.5">
            <button
              type="button"
              onClick={() => setPdfEngine("native")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                pdfEngine === "native"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Native PDF
            </button>
            <button
              type="button"
              onClick={() => setPdfEngine("google")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                pdfEngine === "google"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Google Viewer
            </button>
          </div>
          <a
            href={proxyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:underline"
          >
            Open in New Tab
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <iframe
          key={`${item.id}-${pdfEngine}`}
          src={iframeSrc}
          title={item.name}
          className="w-full flex-1 bg-white"
        />
      </div>
    );
  }

  // 5. CSV / TSV INTERACTIVE SPREADSHEET TABLE
  if (isCsv) {
    return (
      <div className={`w-full ${heightClass} flex flex-col bg-zinc-950 text-zinc-100`}>
        <div className="px-3 py-2 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-[11px] text-zinc-400">
            {ext.toUpperCase()} · {Math.max(0, parsedCsv.length - 1)} rows
          </span>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={tableFilter}
              onChange={(e) => setTableFilter(e.target.value)}
              placeholder="Filter rows..."
              className="pl-8 pr-3 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
        <div className="flex-1 overflow-auto">
          {textLoading ? (
            <div className="h-full flex items-center justify-center gap-2 text-xs text-zinc-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading spreadsheet...
            </div>
          ) : textError ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-xs text-zinc-400 p-6">
              <p>{textError}</p>
              <a
                href={downloadUrl}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white"
              >
                <Download className="w-3.5 h-3.5" />
                Download File
              </a>
            </div>
          ) : parsedCsv.length > 0 ? (
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead className="sticky top-0 bg-zinc-900 border-b border-zinc-800">
                <tr>
                  <th className="px-3 py-2 text-zinc-500 border-r border-zinc-800 w-10">
                    #
                  </th>
                  {parsedCsv[0].map((col, idx) => (
                    <th
                      key={idx}
                      className="px-3 py-2 font-semibold text-zinc-200 border-r border-zinc-800 whitespace-nowrap"
                    >
                      {col || `Col ${idx + 1}`}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {filteredCsvRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-zinc-900/60">
                    <td className="px-3 py-1.5 text-zinc-500 border-r border-zinc-800/70">
                      {rIdx + 1}
                    </td>
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-1.5 text-zinc-300 border-r border-zinc-800/70 whitespace-nowrap"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-8 text-center text-xs text-zinc-500">
              Empty spreadsheet.
            </div>
          )}
        </div>
      </div>
    );
  }

  // 6. EXCEL, WORD, POWERPOINT (Microsoft Office Online + Google Docs Viewer)
  if (isOffice) {
    const publicFileUrl = origin ? `${origin}${proxyUrl}` : item.url;
    const iframeSrc =
      officeEngine === "office"
        ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(publicFileUrl)}`
        : `https://docs.google.com/gview?url=${encodeURIComponent(publicFileUrl)}&embedded=true`;

    return (
      <div className={`w-full ${heightClass} flex flex-col bg-zinc-950`}>
        <div className="px-3 py-2 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
          <div className="inline-flex items-center rounded-lg bg-zinc-900 border border-zinc-800 p-0.5">
            <button
              type="button"
              onClick={() => setOfficeEngine("office")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                officeEngine === "office"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Office Online
            </button>
            <button
              type="button"
              onClick={() => setOfficeEngine("google")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                officeEngine === "google"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Google Viewer
            </button>
          </div>
          <a
            href={downloadUrl}
            className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:underline"
          >
            <Download className="w-3 h-3" />
            Download {ext.toUpperCase()}
          </a>
        </div>
        <iframe
          key={`${item.id}-${officeEngine}`}
          src={iframeSrc}
          title={item.name}
          className="w-full flex-1 bg-white"
        />
      </div>
    );
  }

  // 7. TEXT, MARKDOWN, JSON, XML, YAML, CODE, LOGS
  if (isText) {
    const lines = (textContent ?? "").split("\n");
    return (
      <div className={`w-full ${heightClass} flex flex-col bg-zinc-950 text-zinc-100`}>
        <div className="px-3 py-2 border-b border-zinc-800 flex items-center justify-between text-xs text-zinc-300">
          <span className="font-mono text-[11px] text-zinc-400 uppercase">
            {ext || "text"} · {lines.length} lines
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setWrapLines((w) => !w)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] ${
                wrapLines ? "bg-indigo-600 text-white" : "bg-zinc-900 text-zinc-400"
              }`}
            >
              <WrapText className="w-3 h-3" />
              Wrap
            </button>
            {textContent !== null && (
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(textContent);
                  setCopiedText(true);
                  setTimeout(() => setCopiedText(false), 1800);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 text-[11px]"
              >
                {copiedText ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                {copiedText ? "Copied" : "Copy"}
              </button>
            )}
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed">
          {textLoading ? (
            <div className="h-full flex items-center justify-center gap-2 text-zinc-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading file content...
            </div>
          ) : textError ? (
            <div className="h-full flex items-center justify-center text-zinc-400">
              {textError}
            </div>
          ) : (
            <pre
              className={
                wrapLines ? "whitespace-pre-wrap break-words" : "whitespace-pre"
              }
            >
              {textContent}
            </pre>
          )}
        </div>
      </div>
    );
  }

  // 8. ARCHIVES & OTHER BINARY FILES
  return (
    <div className="p-12 text-center space-y-4 text-zinc-300">
      <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto">
        {item.category === "archive" ? (
          <Archive className="w-7 h-7 text-amber-400" />
        ) : item.category === "document" ? (
          <FileText className="w-7 h-7 text-indigo-400" />
        ) : (
          <FileIcon className="w-7 h-7 text-zinc-400" />
        )}
      </div>
      <div>
        <p className="text-sm font-medium text-zinc-100">{item.name}</p>
        <p className="text-xs font-mono text-zinc-500 mt-1">
          {item.mimeType || "Binary file"}
        </p>
      </div>
      <a
        href={downloadUrl}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
      >
        <Download className="w-3.5 h-3.5" />
        Download File
      </a>
    </div>
  );
}
