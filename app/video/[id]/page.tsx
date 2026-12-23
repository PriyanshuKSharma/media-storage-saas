import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Film, Clock, HardDrive } from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  calcSavingsPercent,
  formatBytes,
  formatDuration,
  getOptimizedVideoUrl,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PublicVideoPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const video = await prisma.video.findUnique({ where: { id } });

  if (!video) {
    notFound();
  }

  const streamUrl = getOptimizedVideoUrl(video.publicId, video.url);
  const savings = calcSavingsPercent(video.originalSize, video.compressedSize);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-[#111114]/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Film className="w-3.5 h-3.5" />
            </span>
            <span className="font-semibold text-sm tracking-tight">
              Nebula Vault
            </span>
          </Link>

          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Library
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        <div className="rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-black shadow-lg aspect-video">
          <video
            src={streamUrl}
            controls
            playsInline
            className="w-full h-full object-contain"
          />
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-xl font-semibold tracking-tight">
              {video.title}
            </h1>
            {video.description && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
                {video.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-mono text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {formatDuration(video.duration)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5" />
                {formatBytes(video.originalSize)} →{" "}
                {formatBytes(video.compressedSize)}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold">
                -{savings}% smaller
              </span>
            </div>
          </div>

          <a
            href={streamUrl}
            download={`${video.title}.mp4`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium shrink-0 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download MP4
          </a>
        </div>
      </main>
    </div>
  );
}
