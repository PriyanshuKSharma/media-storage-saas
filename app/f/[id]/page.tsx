import Link from "next/link";
import NebulaLogo from "@/components/NebulaLogo";
import UniversalFileViewer from "@/components/UniversalFileViewer";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Clock,
  HardDrive,
  Globe,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  calcSavingsPercent,
  formatBytes,
  formatDuration,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PublicFilePage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const item = await prisma.vaultItem.findUnique({ where: { id } });

  if (!item || item.isTrashed || !item.isPublic) {
    notFound();
  }

  const savings = calcSavingsPercent(item.originalSize, item.compressedSize);
  const downloadHref = `/api/drive/${item.id}/content?download=1`;

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-[#111114]/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <NebulaLogo size={30} className="shrink-0" />
            <span className="font-semibold text-sm tracking-tight">
              Nebula Vault
            </span>
          </Link>

          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Open Global Drive
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-950 shadow-sm min-h-[340px] flex items-center justify-center">
          <UniversalFileViewer
            item={{
              id: item.id,
              name: item.name,
              mimeType: item.mimeType,
              category: item.category,
              resourceType: item.resourceType,
              publicId: item.publicId,
              url: item.url,
            }}
            heightClass="h-[74vh]"
          />
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              <Globe className="w-3.5 h-3.5" />
              Global Drive Shared Asset
            </div>
            <h1 className="text-xl font-semibold tracking-tight break-words">
              {item.name}
            </h1>
            {item.description && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
                {item.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-mono text-zinc-500 tabular-nums">
              {item.duration > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDuration(item.duration)}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5" />
                {formatBytes(item.compressedSize)}
              </span>
              {savings > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold">
                  -{savings}% compressed
                </span>
              )}
            </div>
          </div>

          <a
            href={downloadHref}
            download={item.name}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium shrink-0 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download
          </a>
        </div>
      </main>
    </div>
  );
}
