"use client";

import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { CldImage } from "next-cloudinary";
import {
  UploadCloud,
  Download,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  Sparkles,
  Image as ImageIcon,
  RotateCcw,
} from "lucide-react";
import { CloudinarySignResponse } from "@/types";

const socialFormats = {
  "Instagram Square (1:1)": { width: 1080, height: 1080, aspectRatio: "1:1", tag: "IG Feed" },
  "Instagram Portrait (4:5)": { width: 1080, height: 1350, aspectRatio: "4:5", tag: "IG Portrait" },
  "Instagram Story / Reel (9:16)": { width: 1080, height: 1920, aspectRatio: "9:16", tag: "Story" },
  "X / Twitter Post (16:9)": { width: 1200, height: 675, aspectRatio: "16:9", tag: "X Post" },
  "X / Twitter Header (3:1)": { width: 1500, height: 500, aspectRatio: "3:1", tag: "X Banner" },
  "LinkedIn Banner (4:1)": { width: 1584, height: 396, aspectRatio: "4:1", tag: "LinkedIn" },
  "YouTube Thumbnail (16:9)": { width: 1280, height: 720, aspectRatio: "16:9", tag: "YouTube" },
  "Facebook Cover (205:78)": { width: 820, height: 312, aspectRatio: "205:78", tag: "Facebook" },
} as const;

type SocialFormat = keyof typeof socialFormats;
type OutputFormat = "png" | "webp" | "jpg";

export default function SocialSharePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const [uploadedPublicId, setUploadedPublicId] = useState<string | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<SocialFormat>(
    "Instagram Square (1:1)"
  );
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("png");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isTransforming, setIsTransforming] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (uploadedPublicId) {
      setIsTransforming(true);
    }
  }, [selectedFormat, outputFormat, uploadedPublicId]);

  const handleUploadFile = async (file: File | null) => {
    setError(null);
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WebP, AVIF).");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Direct-to-Cloudinary signed upload (bypasses Vercel 4.5 MB payload cap)
      const signRes = await axios.post<CloudinarySignResponse>(
        "/api/cloudinary-sign",
        { resourceType: "image" }
      );
      const { timestamp, signature, folder, apiKey, cloudName } = signRes.data;

      const cldForm = new FormData();
      cldForm.append("file", file);
      cldForm.append("api_key", apiKey);
      cldForm.append("timestamp", String(timestamp));
      cldForm.append("signature", signature);
      cldForm.append("folder", folder);

      const uploadRes = await axios.post<{ public_id: string }>(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        cldForm,
        {
          onUploadProgress: (evt) => {
            if (evt.total) {
              setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
            }
          },
        }
      );

      setUploadedPublicId(uploadRes.data.public_id);
    } catch (err) {
      console.error("Image upload error:", err);
      setError("Failed to upload image. Verify your Cloudinary credentials.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async () => {
    if (!imageRef.current?.src) return;
    try {
      const response = await fetch(imageRef.current.src);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const slug = selectedFormat
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");
      link.download = `${slug}.${outputFormat}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download failed:", err);
      setError("Could not download the transformed image.");
    }
  };

  const handleCopyCdnUrl = async () => {
    if (!imageRef.current?.src) return;
    try {
      await navigator.clipboard.writeText(imageRef.current.src);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  const activePreset = socialFormats[selectedFormat];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Social Share Studio
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Upload a high-resolution image once and generate AI-centered crops
            for every social platform.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 self-start sm:self-auto">
          <Sparkles className="w-3.5 h-3.5" />
          Auto-Gravity Smart Crop
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!uploadedPublicId ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleUploadFile(e.dataTransfer.files?.[0] ?? null);
          }}
          onClick={() => !isUploading && fileInputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-14 text-center transition-colors ${
            dragActive
              ? "border-indigo-500 bg-indigo-500/5"
              : "border-zinc-300 dark:border-zinc-800 hover:border-indigo-500/70 bg-white dark:bg-[#111114]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleUploadFile(e.target.files?.[0] ?? null)}
            className="hidden"
          />

          {isUploading ? (
            <div className="max-w-xs mx-auto space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mx-auto" />
              <p className="text-sm font-medium">
                Uploading to Cloudinary... {uploadProgress}%
              </p>
              <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 transition-all duration-200"
                  style={{ width: `${Math.max(10, uploadProgress)}%` }}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto">
                <UploadCloud className="w-6 h-6" />
              </div>
              <p className="mt-4 text-sm font-medium">
                Drop an image here, or{" "}
                <span className="text-indigo-600 dark:text-indigo-400">
                  browse files
                </span>
              </p>
              <p className="mt-1 text-xs text-zinc-500 font-mono">
                PNG, JPG, WebP, AVIF · Subject-aware smart framing
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls Column */}
          <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-5 self-start">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Platform Presets</h3>
              <button
                onClick={() => {
                  setUploadedPublicId(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                New Image
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {(Object.keys(socialFormats) as SocialFormat[]).map((format) => {
                const preset = socialFormats[format];
                const active = format === selectedFormat;
                return (
                  <button
                    key={format}
                    onClick={() => setSelectedFormat(format)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
                      active
                        ? "border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                        : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-700 dark:text-zinc-300"
                    }`}
                  >
                    <span className="text-xs font-medium">{format}</span>
                    <span className="font-mono text-[11px] opacity-75">
                      {preset.width}×{preset.height}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <label className="block text-xs font-medium text-zinc-500 mb-2">
                Export Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["png", "webp", "jpg"] as OutputFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => setOutputFormat(fmt)}
                    className={`py-2 rounded-lg border text-xs font-mono uppercase transition-colors ${
                      outputFormat === fmt
                        ? "border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-semibold"
                        : "border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Preview Column */}
          <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-indigo-500" />
                <span className="text-sm font-semibold">{selectedFormat}</span>
              </div>
              <span className="font-mono text-xs text-zinc-500">
                {activePreset.width} × {activePreset.height} px ·{" "}
                {outputFormat.toUpperCase()}
              </span>
            </div>

            <div className="relative flex-1 min-h-[320px] my-5 rounded-xl bg-zinc-100 dark:bg-[#09090B] border border-zinc-200/70 dark:border-zinc-800 flex items-center justify-center p-4 overflow-hidden">
              {isTransforming && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 backdrop-blur-xs">
                  <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-900 text-white text-xs font-medium shadow-lg">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                    Generating smart crop...
                  </div>
                </div>
              )}

              <CldImage
                width={activePreset.width}
                height={activePreset.height}
                src={uploadedPublicId}
                sizes="(max-width: 1024px) 100vw, 60vw"
                alt={`Transformed for ${selectedFormat}`}
                crop="fill"
                aspectRatio={activePreset.aspectRatio}
                gravity="auto"
                format={outputFormat}
                ref={imageRef}
                onLoad={() => setIsTransforming(false)}
                className="max-h-[460px] w-auto h-auto rounded-lg object-contain shadow-md"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <button
                onClick={handleCopyCdnUrl}
                disabled={isTransforming}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    CDN URL Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy CDN URL
                  </>
                )}
              </button>
              <button
                onClick={handleDownload}
                disabled={isTransforming}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {isTransforming
                  ? "Processing..."
                  : `Download ${outputFormat.toUpperCase()}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
