"use client";

import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import {
  UploadCloud,
  Film,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
} from "lucide-react";
import { CloudinarySignResponse } from "@/types";
import { formatBytes } from "@/lib/format";

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB (direct-to-Cloudinary bypasses Vercel's 4.5 MB limit)

type UploadStage = "idle" | "signing" | "uploading" | "saving" | "done";

export default function VideoUploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [stage, setStage] = useState<UploadStage>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = (selected: File | null) => {
    setError(null);
    if (!selected) return;

    if (!selected.type.startsWith("video/")) {
      setError("Please select a valid video file (MP4, MOV, WebM, etc.).");
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      setError(
        `File exceeds the ${formatBytes(MAX_FILE_SIZE)} limit (${formatBytes(
          selected.size
        )} selected).`
      );
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));

    if (!title) {
      const cleanName = selected.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");
      setTitle(cleanName);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    handleSelectFile(dropped);
  };

  const handleClearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title.trim()) return;

    setError(null);
    setProgress(0);
    setStage("signing");

    try {
      // Step 1: Request a signed upload token from our Vercel API route
      const signRes = await axios.post<CloudinarySignResponse>(
        "/api/cloudinary-sign",
        { resourceType: "video" }
      );
      const { timestamp, signature, folder, apiKey, cloudName } = signRes.data;

      // Step 2: Upload directly from browser -> Cloudinary (bypasses Vercel 4.5 MB limit)
      setStage("uploading");
      const cldForm = new FormData();
      cldForm.append("file", file);
      cldForm.append("api_key", apiKey);
      cldForm.append("timestamp", String(timestamp));
      cldForm.append("signature", signature);
      cldForm.append("folder", folder);

      const uploadRes = await axios.post<{
        public_id: string;
        secure_url: string;
        bytes: number;
        duration?: number;
      }>(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, cldForm, {
        onUploadProgress: (evt) => {
          if (evt.total) {
            setProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        },
      });

      // Step 3: Persist video metadata in PostgreSQL via Prisma
      setStage("saving");
      await axios.post("/api/videos", {
        title: title.trim(),
        description: description.trim(),
        publicId: uploadRes.data.public_id,
        url: uploadRes.data.secure_url,
        originalSize: String(file.size),
        compressedSize: String(uploadRes.data.bytes ?? file.size),
        duration: uploadRes.data.duration ?? 0,
      });

      setStage("done");
      setTimeout(() => {
        router.push("/home");
        router.refresh();
      }, 600);
    } catch (err: unknown) {
      console.error("Video upload error:", err);
      const message =
        axios.isAxiosError(err) && err.response?.data?.error
          ? String(err.response.data.error)
          : "Upload failed. Check your Cloudinary and database environment variables.";
      setError(message);
      setStage("idle");
    }
  };

  const isBusy = stage !== "idle" && stage !== "done";

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Upload & Compress Video
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Streams directly to Cloudinary via signed upload (up to 100 MB) with
            automatic adaptive MP4 delivery.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 self-start sm:self-auto">
          <Sparkles className="w-3.5 h-3.5" />
          Vercel-Safe Direct Upload
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-6"
      >
        {/* Dropzone or Preview */}
        {!file ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
              dragActive
                ? "border-indigo-500 bg-indigo-500/5"
                : "border-zinc-300 dark:border-zinc-700 hover:border-indigo-500/70 bg-zinc-50/70 dark:bg-[#18181B]/60"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto">
              <UploadCloud className="w-6 h-6" />
            </div>
            <p className="mt-4 text-sm font-medium">
              Drop a video file here, or{" "}
              <span className="text-indigo-600 dark:text-indigo-400">browse</span>
            </p>
            <p className="mt-1 text-xs text-zinc-500 font-mono">
              MP4, MOV, WebM, MKV · Max 100 MB
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] overflow-hidden">
            {previewUrl && (
              <div className="bg-black aspect-video max-h-72 w-full flex items-center justify-center">
                <video
                  src={previewUrl}
                  controls
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Film className="w-4 h-4 text-indigo-500 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">{file.name}</p>
                  <p className="text-[11px] font-mono text-zinc-500">
                    {formatBytes(file.size)} · {file.type || "video"}
                  </p>
                </div>
              </div>
              {!isBusy && (
                <button
                  type="button"
                  onClick={handleClearFile}
                  className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                  aria-label="Remove file"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Metadata Inputs */}
        <div className="space-y-4">
          <div>
            <label
              htmlFor="video-title"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id="video-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isBusy}
              required
              placeholder="e.g., Q4 Product Walkthrough"
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="video-description"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Description
            </label>
            <textarea
              id="video-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isBusy}
              placeholder="Optional context, version notes, or target channel..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 disabled:opacity-60 resize-none"
            />
          </div>
        </div>

        {/* Upload Progress Bar */}
        {stage !== "idle" && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-medium">
                {stage === "done" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                )}
                {stage === "signing" && "1/3 Authorizing signed upload..."}
                {stage === "uploading" && "2/3 Uploading directly to Cloudinary..."}
                {stage === "saving" && "3/3 Saving metadata to PostgreSQL..."}
                {stage === "done" && "Upload complete! Redirecting to library..."}
              </span>
              <span className="font-mono text-zinc-500">
                {stage === "uploading" ? `${progress}%` : stage === "done" ? "100%" : ""}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  stage === "done" ? "bg-emerald-500" : "bg-indigo-600"
                }`}
                style={{
                  width:
                    stage === "signing"
                      ? "12%"
                      : stage === "uploading"
                      ? `${Math.max(15, progress)}%`
                      : "100%",
                }}
              />
            </div>
          </div>
        )}

        {/* Error Banner */}
        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Submit */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.push("/home")}
            disabled={isBusy}
            className="px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!file || !title.trim() || isBusy}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isBusy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <UploadCloud className="w-4 h-4" />
                Upload Video
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
